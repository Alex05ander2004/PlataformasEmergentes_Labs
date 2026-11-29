#pragma once

#include <Arduino.h>
#include <ArduinoJson.h>

namespace homeit {

class FirebaseRestClient {
public:
  FirebaseRestClient(const char* host, const char* apiKey, const char* homeId);

  bool ensureWifiConnected(const char* ssid, const char* password);
  bool ensureAuthenticated(const char* email, const char* password);

  bool putJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut);
  bool patchJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut);
  bool postJson(const String& relativePath, const JsonDocument& doc, int& httpCodeOut, String& responseOut);
  bool getJson(const String& relativePath, JsonDocument& outDoc, int& httpCodeOut);
  bool deletePath(const String& relativePath, int& httpCodeOut);

  String uid() const { return _uid; }
  bool isAuthenticated() const { return !_idToken.isEmpty(); }
  uint32_t lastLatencyMs() const { return _lastLatencyMs; }

private:
  String buildDbUrl(const String& relativePath) const;
  bool sendRequest(const char* method, const String& url, const String& payload, int& httpCodeOut, String& responseOut);

  const char* _host;
  const char* _apiKey;
  const char* _homeId;
  String _idToken;
  String _uid;
  uint32_t _tokenObtainedMs = 0;
  uint32_t _tokenExpiresInMs = 3300000; // Renovar a los ~55 min
  uint32_t _lastLatencyMs = 0;
  uint8_t _authFailCount = 0;
  uint32_t _nextAuthRetryMs = 0;
};

} // namespace homeit
