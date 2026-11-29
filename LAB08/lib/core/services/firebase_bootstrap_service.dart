import 'dart:convert';

import 'package:care/core/constants/app_constants.dart';
import 'package:http/http.dart' as http;

/// Holds the backend connection & session state obtained at startup.
/// Class name preserved for backwards compatibility with existing screens and tests.
class FirebaseBootstrapState {
  const FirebaseBootstrapState({
    required this.isConfigured,
    required this.statusLabel,
    this.uid,
    this.errorDetail,
    this.apiBaseUrl,
    this.accessToken,
    this.homeId = AppConstants.homeId,
  });

  final bool isConfigured;
  final String statusLabel;
  final String? uid;
  final String? errorDetail;
  final String? apiBaseUrl;
  final String? accessToken;
  final String homeId;
}

/// Connects to the self-hosted HomeIT Care backend (Fastify + PostgreSQL + WebSockets)
/// using compile-time `--dart-define` parameters:
/// - `API_BASE_URL` (e.g. `https://iot.tudominio.com`)
/// - `APP_CLIENT_KEY` (default: `homeit-demo-client-key`)
/// - `HOME_ID` (default: `home_demo`)
class FirebaseBootstrapService {
  static const String _rawApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );
  static const String _clientKey = String.fromEnvironment(
    'APP_CLIENT_KEY',
    defaultValue: 'homeit-demo-client-key',
  );
  static const String _homeId = String.fromEnvironment(
    'HOME_ID',
    defaultValue: AppConstants.homeId,
  );

  static Future<FirebaseBootstrapState> initialize({http.Client? client}) async {
    final normalizedBase = _rawApiBaseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    if (normalizedBase.isEmpty) {
      return const FirebaseBootstrapState(
        isConfigured: false,
        statusLabel: 'Backend sin configurar',
        errorDetail:
            'Define --dart-define=API_BASE_URL=https://tu-dominio.com al ejecutar la app.',
      );
    }

    final httpClient = client ?? http.Client();
    final ownsClient = client == null;
    try {
      final uri = Uri.parse('$normalizedBase/api/v1/auth/anonymous');
      final response = await httpClient
          .post(
            uri,
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode({'clientKey': _clientKey, 'homeId': _homeId}),
          )
          .timeout(const Duration(seconds: 8));

      if (response.statusCode >= 200 && response.statusCode < 300) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        final token = data['token'] as String?;
        final uid = data['uid'] as String?;
        final homeId = (data['homeId'] as String?) ?? _homeId;
        if (token != null && token.isNotEmpty) {
          return FirebaseBootstrapState(
            isConfigured: true,
            statusLabel: 'Conectado al servidor HomeIT',
            uid: uid,
            apiBaseUrl: normalizedBase,
            accessToken: token,
            homeId: homeId,
          );
        }
      }

      return FirebaseBootstrapState(
        isConfigured: false,
        statusLabel: 'Backend no disponible',
        errorDetail: 'HTTP ${response.statusCode}: ${response.body}',
      );
    } catch (e) {
      return FirebaseBootstrapState(
        isConfigured: false,
        statusLabel: 'Backend no disponible',
        errorDetail: e.toString(),
      );
    } finally {
      if (ownsClient) {
        httpClient.close();
      }
    }
  }
}
