#ifdef ARDUINO

#include "firebase_rest_client.h"
#include "firebase_root_ca.h"
#include "homeit_logic.h"

#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

namespace homeit {

FirebaseRestClient::FirebaseRestClient(const char* host, const char* apiKey, const char* homeId)
    : _host(host), _apiKey(apiKey), _homeId(homeId) {}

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

  WiFiClientSecure client;
  client.setCACert(FIREBASE_ROOT_CA);

  HTTPClient http;
  String url = String("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=") + _apiKey;
  if (!http.begin(client, url)) return false;

  http.addHeader("Content-Type", "application/json");
  JsonDocument req;
  req["email"] = email;
  req["password"] = password;
  req["returnSecureToken"] = true;
  String body;
  serializeJson(req, body);

  uint32_t t0 = millis();
  int code = http.POST(body);
  _lastLatencyMs = millis() - t0;

  if (code == 200) {
    String resp = http.getString();
    http.end();
    JsonDocument doc;
    if (deserializeJson(doc, resp) == DeserializationError::Ok) {
      _idToken = doc["idToken"].as<String>();
      _uid = doc["localId"].as<String>();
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
  String url = String("https://") + _host + "/homeit/homes/" + _homeId + "/" + relativePath + ".json";
  if (!_idToken.isEmpty()) {
    url += "?auth=" + _idToken;
  }
  return url;
}

bool FirebaseRestClient::sendRequest(const char* method, const String& url, const String& payload,
                                     int& httpCodeOut, String& responseOut) {
  if (WiFi.status() != WL_CONNECTED || _idToken.isEmpty()) {
    httpCodeOut = -1;
    return false;
  }
  WiFiClientSecure client;
  client.setCACert(FIREBASE_ROOT_CA);

  HTTPClient http;
  if (!http.begin(client, url)) {
    httpCodeOut = -2;
    return false;
  }
  http.setTimeout(6000);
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
