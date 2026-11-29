import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

class HomeConfiguration {
  const HomeConfiguration({
    required this.homeName,
    required this.telemetryIntervalMs,
    required this.commandPollIntervalMs,
    required this.historyIntervalMs,
    required this.nodeOfflineTimeoutMs,
    required this.latencyWarningMs,
    required this.packetLossCriticalPct,
    required this.powerWarningW,
    required this.dailyKwhWarning,
    required this.tempMinC,
    required this.tempMaxC,
    required this.humidityMinPct,
    required this.humidityMaxPct,
  });

  final String homeName;
  final int telemetryIntervalMs;
  final int commandPollIntervalMs;
  final int historyIntervalMs;
  final int nodeOfflineTimeoutMs;
  final double latencyWarningMs;
  final double packetLossCriticalPct;
  final double powerWarningW;
  final double dailyKwhWarning;
  final double tempMinC;
  final double tempMaxC;
  final double humidityMinPct;
  final double humidityMaxPct;

  factory HomeConfiguration.fromMap(Object? raw) {
    final map = ModelParsers.asMap(raw, 'HomeConfiguration');
    final latency = ModelParsers.requireDouble(
      map,
      'latencyWarningMs',
      'HomeConfiguration',
    );
    final loss = ModelParsers.requireDouble(
      map,
      'packetLossCriticalPct',
      'HomeConfiguration',
    );
    final power = ModelParsers.requireDouble(
      map,
      'powerWarningW',
      'HomeConfiguration',
    );
    if (latency <= 0 || loss < 0 || loss > 100 || power <= 0) {
      throw const DataValidationException(
        'Umbrales de configuración fuera de rango.',
      );
    }
    return HomeConfiguration(
      homeName: ModelParsers.requireString(
        map,
        'homeName',
        'HomeConfiguration',
      ),
      telemetryIntervalMs: ModelParsers.requireInt(
        map,
        'telemetryIntervalMs',
        'HomeConfiguration',
      ),
      commandPollIntervalMs: ModelParsers.requireInt(
        map,
        'commandPollIntervalMs',
        'HomeConfiguration',
      ),
      historyIntervalMs: ModelParsers.requireInt(
        map,
        'historyIntervalMs',
        'HomeConfiguration',
      ),
      nodeOfflineTimeoutMs: ModelParsers.requireInt(
        map,
        'nodeOfflineTimeoutMs',
        'HomeConfiguration',
      ),
      latencyWarningMs: latency,
      packetLossCriticalPct: loss,
      powerWarningW: power,
      dailyKwhWarning: ModelParsers.requireDouble(
        map,
        'dailyKwhWarning',
        'HomeConfiguration',
      ),
      tempMinC: ModelParsers.requireDouble(
        map,
        'tempMinC',
        'HomeConfiguration',
      ),
      tempMaxC: ModelParsers.requireDouble(
        map,
        'tempMaxC',
        'HomeConfiguration',
      ),
      humidityMinPct: ModelParsers.requireDouble(
        map,
        'humidityMinPct',
        'HomeConfiguration',
      ),
      humidityMaxPct: ModelParsers.requireDouble(
        map,
        'humidityMaxPct',
        'HomeConfiguration',
      ),
    );
  }

  Map<String, dynamic> toMap() => {
    'homeName': homeName,
    'telemetryIntervalMs': telemetryIntervalMs,
    'commandPollIntervalMs': commandPollIntervalMs,
    'historyIntervalMs': historyIntervalMs,
    'nodeOfflineTimeoutMs': nodeOfflineTimeoutMs,
    'latencyWarningMs': latencyWarningMs,
    'packetLossCriticalPct': packetLossCriticalPct,
    'powerWarningW': powerWarningW,
    'dailyKwhWarning': dailyKwhWarning,
    'tempMinC': tempMinC,
    'tempMaxC': tempMaxC,
    'humidityMinPct': humidityMinPct,
    'humidityMaxPct': humidityMaxPct,
  };
}
