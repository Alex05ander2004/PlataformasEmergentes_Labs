import 'package:care/core/errors/app_exception.dart';

/// Strict parsing helpers for Firebase RTDB maps.
/// Never silently defaults missing/invalid required fields.
class ModelParsers {
  ModelParsers._();

  static Map<String, dynamic> asMap(Object? raw, String context) {
    if (raw is Map) {
      return raw.map((key, value) => MapEntry(key.toString(), value));
    }
    throw DataValidationException('Estructura inválida en $context.');
  }

  static String requireString(
    Map<String, dynamic> map,
    String key,
    String context,
  ) {
    final value = map[key];
    if (value is String && value.trim().isNotEmpty) {
      return value;
    }
    throw DataValidationException(
      'Campo "$key" ausente o inválido en $context.',
    );
  }

  static String optionalString(
    Map<String, dynamic> map,
    String key, {
    String fallback = '',
  }) {
    final value = map[key];
    if (value == null) return fallback;
    if (value is String) return value;
    throw DataValidationException('Campo "$key" debe ser texto.');
  }

  static bool requireBool(
    Map<String, dynamic> map,
    String key,
    String context,
  ) {
    final value = map[key];
    if (value is bool) return value;
    throw DataValidationException(
      'Campo "$key" booleano ausente o inválido en $context.',
    );
  }

  static double requireDouble(
    Map<String, dynamic> map,
    String key,
    String context,
  ) {
    final value = map[key];
    if (value is num && value.isFinite) {
      return value.toDouble();
    }
    throw DataValidationException(
      'Campo numérico "$key" ausente o inválido en $context.',
    );
  }

  static int requireInt(Map<String, dynamic> map, String key, String context) {
    final value = map[key];
    if (value is int) return value;
    if (value is num && value.isFinite) return value.toInt();
    throw DataValidationException(
      'Campo entero "$key" ausente o inválido en $context.',
    );
  }

  static DateTime requireUtcDateTime(
    Map<String, dynamic> map,
    String key,
    String context,
  ) {
    final ms = requireInt(map, key, context);
    return DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true);
  }

  static DateTime? optionalUtcDateTime(Map<String, dynamic> map, String key) {
    final value = map[key];
    if (value == null) return null;
    if (value is num && value.isFinite) {
      return DateTime.fromMillisecondsSinceEpoch(value.toInt(), isUtc: true);
    }
    throw DataValidationException('Marca de tiempo "$key" inválida.');
  }
}
