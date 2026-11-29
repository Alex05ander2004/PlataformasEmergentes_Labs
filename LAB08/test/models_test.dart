import 'package:care/core/errors/app_exception.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/shared/models/alert.dart';
import 'package:care/shared/models/energy_measurement.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:care/shared/models/node_status.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Modelos y validación de datos', () {
    test('HomeDevice parsea correctamente y detecta estado conocido', () {
      final device = HomeDevice.fromMap('dev_01', {
        'internalId': 'int_01',
        'name': 'Router Sala',
        'ip': '192.168.1.1',
        'mac': 'AA:BB:CC:DD:EE:01',
        'category': 'router',
        'recognitionStatus': 'known',
        'isOnline': true,
        'isNew': false,
        'firstSeenAt': 1700000000000,
        'lastSeenAt': 1700000060000,
      });

      expect(device.id, 'dev_01');
      expect(device.isKnown, isTrue);
      expect(device.category, DeviceCategory.router);
    });

    test('NetworkMetrics rechaza pérdida de paquetes fuera de rango', () {
      expect(
        () => NetworkMetrics.fromMap({
          'latencyMs': 25,
          'packetLossPct': 150,
          'quality': 'poor',
          'timestamp': 1700000000000,
        }),
        throwsA(isA<DataValidationException>()),
      );
    });

    test('EnergyMeasurement rechaza voltaje fuera de rango', () {
      expect(
        () => EnergyMeasurement.fromMap({
          'voltageV': 450,
          'totalCurrentA': 2.0,
          'totalPowerW': 440,
          'totalEnergyKwh': 1.2,
          'powerOutage': false,
          'timestamp': 1700000000000,
        }),
        throwsA(isA<DataValidationException>()),
      );
    });

    test('EnvironmentMeasurement rechaza humedad mayor a 100%', () {
      expect(
        () => EnvironmentMeasurement.fromMap({
          'temperatureC': 24.5,
          'humidityPct': 110,
          'status': 'abnormal',
          'timestamp': 1700000000000,
        }),
        throwsA(isA<DataValidationException>()),
      );
    });

    test('Alert asigna recomendación automática si no viene en el payload', () {
      final alert = Alert.fromMap('al_01', {
        'type': 'network_slow',
        'priority': 'warning',
        'source': 'gateway_node',
        'description': 'Latencia superior a 150 ms',
        'status': 'new',
        'createdAt': 1700000000000,
      });

      expect(alert.isPending, isTrue);
      expect(alert.recommendation, contains('router'));
    });

    test('NodeStatus detecta nodo sin señal cuando supera timeout', () {
      final now = DateTime.utc(2026, 11, 28, 12, 0, 20);
      final staleNode = NodeStatus(
        nodeId: 'energy_node',
        online: true,
        version: '1.0.0',
        lastHeartbeatAtUtc: DateTime.utc(2026, 11, 28, 12, 0, 0),
        lastError: '',
      );

      expect(staleNode.isStale(now, timeoutMs: 15000), isTrue);
      expect(staleNode.isEffectivelyOnline(now, timeoutMs: 15000), isFalse);
      expect(
        DateFormatters.syncStatusLabel(
          staleNode.lastHeartbeatAtUtc,
          nowUtc: now,
        ),
        startsWith('Sin actualizar'),
      );
    });
  });
}
