#ifdef ARDUINO

#include "firebase_rest_client.h"
#include "firebase_root_ca.h"
#include "homeit_logic.h"

#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>

namespace homeit {

FirebaseRestClient::FirebaseRestClient(const char* host, const char* apiKey, const char* homeId)
    : _host(host), _apiKey(apiKey), _homeId(homeId) {}

static String normalizeBaseUrl(const char* host) {
  String base(host);
  base.trim();
  while (base.endsWith("/")) {
    base.remove(base.length() - 1);
  }
  if (!base.startsWith("http://") && !base.startsWith("https://")) {
    base = String("https://") + base;
  }
  return base;
}

bool FirebaseRestClient::ensureWifiConnected(const char* ssid, const char* password) {
  if (WiFi.status() == WL_CONNECTED) return true;
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - start) < 5000) {
    delay(50);
  }
  return WiFi.status() == WL_CONNECTED;
}

bool FirebaseRestClient::ensureAuthenticated(const char* email, const char* password) {
  if (WiFi.status() != WL_CONNECTED) return false;
  uint32_t now = millis();
  if (!_idToken.isEmpty() && (now - _tokenObtainedMs) < _tokenExpiresInMs) {
    return true;
  }
  if (now < _nextAuthRetryMs) {
    return false;
  }

  String url = normalizeBaseUrl(_host) + "/api/v1/auth/login";
  bool isHttps = url.startsWith("https://");

  JsonDocument req;
  req["email"] = email;
  req["password"] = password;
  String body;
  serializeJson(req, body);

  HTTPClient http;
  WiFiClient plainClient;
  WiFiClientSecure secureClient;
  bool begun = false;

  if (isHttps) {
#ifdef BACKEND_ALLOW_INSECURE_TLS
    secureClient.setInsecure();
#else
    secureClient.setCACert(BACKEND_ROOT_CA);
#endif
    begun = http.begin(secureClient, url);
  } else {
    begun = http.begin(plainClient, url);
  }

  if (!begun) return false;

  http.setTimeout(6000);
  http.addHeader("Content-Type", "application/json");

  uint32_t t0 = millis();
  int code = http.POST(body);
  _lastLatencyMs = millis() - t0;
  Serial.printf("[AUTH] %d en %lu ms\n", code, static_cast<unsigned long>(_lastLatencyMs));

  if (code == 200) {
    String resp = http.getString();
    http.end();
    JsonDocument doc;
    if (deserializeJson(doc, resp) == DeserializationError::Ok) {
      _idToken = doc["token"].as<String>();
      _uid = doc["uid"].as<String>();
      long expiresSec = doc["expiresIn"] | 3600;
      _tokenExpiresInMs = static_cast<uint32_t>(expiresSec > 300 ? (expiresSec - 300) * 1000UL : 300000UL);
      _tokenObtainedMs = millis();
      _authFailCount = 0;
      _nextAuthRetryMs = 0;
      return !_idToken.isEmpty();
    }
  } else {
    http.end();
  }

  _authFailCount++;
  _nextAuthRetryMs = millis() + computeBackoffMs(_authFailCount);
  return false;
}

String FirebaseRestClient::buildDbUrl(const String& relativePath) const {
  return normalizeBaseUrl(_host) + "/api/v1/homes/" + _homeId + "/" + relativePath;
}

bool FirebaseRestClient::sendRequest(const char* method, const String& url, const String& payload,
                                     int& httpCodeOut, String& responseOut) {
  if (WiFi.status() != WL_CONNECTED || _idToken.isEmpty()) {
    httpCodeOut = -1;
    return false;
  }

  bool isHttps = url.startsWith("https://");

  // Se conservan entre llamadas para reutilizar la conexion (keep-alive)
  // y no repetir la negociacion TLS en cada peticion.
  static WiFiClient plainClient;
  static WiFiClientSecure secureClient;
  static HTTPClient http;
  bool begun = false;

  if (isHttps) {
#ifdef BACKEND_ALLOW_INSECURE_TLS
    secureClient.setInsecure();
#else
    secureClient.setCACert(BACKEND_ROOT_CA);
#endif
    begun = http.begin(secureClient, url);
  } else {
    begun = http.begin(plainClient, url);
  }

  if (!begun) {
    httpCodeOut = -2;
    return false;
  }

  http.setReuse(true);
  http.setTimeout(6000);
  http.addHeader("Authorization", String("Bearer ") + _idToken);
  if (payload.length() > 0) {
    http.addHeader("Content-Type", "application/json");
  }

  uint32_t t0 = millis();
  httpCodeOut = http.sendRequest(method, payload);
  _lastLatencyMs = millis() - t0;
  if (httpCodeOut > 0) {
    responseOut = http.getString();
  }
  http.end();

  // Ante un fallo de conexion, se descarta para abrir una nueva
  if (httpCodeOut < 0) {
    secureClient.stop();
    plainClient.stop();
  }

  Serial.printf("[HTTP] %s %d en %lu ms\n", method, httpCodeOut,
                static_cast<unsigned long>(_lastLatencyMs));

  if (httpCodeOut == 401) {
    _idToken = ""; // Forzar renovación en el siguiente ciclo
  }
  return httpCodeOut >= 200 && httpCodeOut < 300;
}

bool FirebaseRestClient::putJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut) {
  String body;
  serializeJson(doc, body);
  return sendRequest("PUT", buildDbUrl(relativePath), body, httpCodeOut, responseOut);
}

bool FirebaseRestClient::patchJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut) {
  String body;
  serializeJson(doc, body);
  return sendRequest("PATCH", buildDbUrl(relativePath), body, httpCodeOut, responseOut);
}

bool FirebaseRestClient::postJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut) {
  String body;
  serializeJson(doc, body);
  return sendRequest("POST", buildDbUrl(relativePath), body, httpCodeOut, responseOut);
}

bool FirebaseRestClient::getJson(const String& relativePath, JsonDocument& outDoc, int& httpCodeOut) {
  String resp;
  if (!sendRequest("GET", buildDbUrl(relativePath), "", httpCodeOut, resp)) {
    return false;
  }
  return deserializeJson(outDoc, resp) == DeserializationError::Ok;
}

bool FirebaseRestClient::deletePath(const String& relativePath, int& httpCodeOut) {
  String resp;
  return sendRequest("DELETE", buildDbUrl(relativePath), "", httpCodeOut, resp);
}

} // namespace homeit

#endif