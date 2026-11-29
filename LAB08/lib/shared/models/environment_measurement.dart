import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum EnvironmentStatus {
  normal('Normal'),
  abnormal('Anormal');

  const EnvironmentStatus(this.label);
  final String label;

  static EnvironmentStatus fromWire(String raw) {
    return EnvironmentStatus.values.firstWhere(
      (s) => s.name == raw,
      orElse: () =>
          throw DataValidationException('Estado ambiental inválido: $raw'),
    );
  }
}

class EnvironmentMeasurement {
  const EnvironmentMeasurement({
    required this.temperatureC,
    required this.humidityPct,
    required this.status,
    required this.simulated,
    required this.timestampUtc,
  });

  final double temperatureC;
  final double humidityPct;
  final EnvironmentStatus status;
  final bool simulated;
  final DateTime timestampUtc;

  factory EnvironmentMeasurement.fromMap(Object? raw) {
    final map = ModelParsers.asMap(raw, 'EnvironmentMeasurement');
    final hum = ModelParsers.requireDouble(
      map,
      'humidityPct',
      'EnvironmentMeasurement',
    );
    if (hum < 0 || hum > 100) {
      throw const DataValidationException('Humedad fuera de rango (0-100%).');
    }
    return EnvironmentMeasurement(
      temperatureC: ModelParsers.requireDouble(
        map,
        'temperatureC',
        'EnvironmentMeasurement',
      ),
      humidityPct: hum,
      status: EnvironmentStatus.fromWire(
        ModelParsers.requireString(map, 'status', 'EnvironmentMeasurement'),
      ),
      simulated: map['simulated'] is bool ? map['simulated'] as bool : true,
      timestampUtc: ModelParsers.requireUtcDateTime(
        map,
        'timestamp',
        'EnvironmentMeasurement',
      ),
    );
  }
}
