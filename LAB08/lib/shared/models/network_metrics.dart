import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum NetworkQuality {
  good('Buena'),
  fair('Regular'),
  poor('Deficiente'),
  disconnected('Desconectada');

  const NetworkQuality(this.label);
  final String label;

  static NetworkQuality fromWire(String raw) {
    return NetworkQuality.values.firstWhere(
      (q) => q.name == raw,
      orElse: () =>
          throw DataValidationException('Calidad de red inválida: $raw'),
    );
  }
}

class NetworkMetrics {
  const NetworkMetrics({
    required this.latencyMs,
    required this.packetLossPct,
    required this.quality,
    required this.knownDevicesCount,
    required this.unknownDevicesCount,
    required this.simulated,
    required this.timestampUtc,
  });

  final double latencyMs;
  final double packetLossPct;
  final NetworkQuality quality;
  final int knownDevicesCount;
  final int unknownDevicesCount;
  final bool simulated;
  final DateTime timestampUtc;

  factory NetworkMetrics.fromMap(Object? raw) {
    final map = ModelParsers.asMap(raw, 'NetworkMetrics');
    final latency = ModelParsers.requireDouble(
      map,
      'latencyMs',
      'NetworkMetrics',
    );
    final loss = ModelParsers.requireDouble(
      map,
      'packetLossPct',
      'NetworkMetrics',
    );
    if (latency < 0 || loss < 0 || loss > 100) {
      throw const DataValidationException('Métricas de red fuera de rango.');
    }
    return NetworkMetrics(
      latencyMs: latency,
      packetLossPct: loss,
      quality: NetworkQuality.fromWire(
        ModelParsers.requireString(map, 'quality', 'NetworkMetrics'),
      ),
      knownDevicesCount: map['knownDevicesCount'] is num
          ? (map['knownDevicesCount'] as num).toInt()
          : 0,
      unknownDevicesCount: map['unknownDevicesCount'] is num
          ? (map['unknownDevicesCount'] as num).toInt()
          : 0,
      simulated: map['simulated'] is bool ? map['simulated'] as bool : true,
      timestampUtc: ModelParsers.requireUtcDateTime(
        map,
        'timestamp',
        'NetworkMetrics',
      ),
    );
  }
}
