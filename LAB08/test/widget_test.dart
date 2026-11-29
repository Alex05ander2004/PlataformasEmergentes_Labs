import 'package:care/core/services/firebase_bootstrap_service.dart';
import 'package:care/main.dart';
import 'package:care/shared/models/alert.dart';
import 'package:care/shared/models/energy_measurement.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:care/shared/models/equipment.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fakes/fake_homeit_repository.dart';

void main() {
  testWidgets('Muestra estado claro cuando Firebase está sin configurar', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          firebaseBootstrapProvider.overrideWithValue(
            const FirebaseBootstrapState(
              isConfigured: false,
              statusLabel: 'Firebase sin configurar',
            ),
          ),
        ],
        child: const HomeItApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Firebase sin configurar'), findsWidgets);
    expect(find.text('Inicio'), findsOneWidget);
    expect(find.text('Dispositivos'), findsWidgets);
    expect(find.text('Energía'), findsOneWidget);
    expect(find.text('Alertas'), findsOneWidget);
    expect(find.text('Más'), findsOneWidget);
  });

  testWidgets(
    'Navega entre módulos con datos simulados y muestra badge de alertas',
    (tester) async {
      final nowUtc = DateTime.now().toUtc();
      final fakeRepo = FakeHomeItRepository(
        devices: [
          HomeDevice(
            id: 'dev_router',
            internalId: 'int_1',
            name: 'Router Principal',
            ip: '192.168.1.1',
            mac: 'AA:BB:CC:DD:EE:01',
            category: DeviceCategory.router,
            recognitionStatus: DeviceRecognitionStatus.known,
            isOnline: true,
            isNew: false,
            firstSeenAtUtc: nowUtc,
            lastSeenAtUtc: nowUtc,
          ),
          HomeDevice(
            id: 'dev_unk',
            internalId: 'int_2',
            name: 'Equipo Desconocido',
            ip: '192.168.1.88',
            mac: 'DE:AD:BE:EF:00:01',
            category: DeviceCategory.otros,
            recognitionStatus: DeviceRecognitionStatus.unknown,
            isOnline: true,
            isNew: true,
            firstSeenAtUtc: nowUtc,
            lastSeenAtUtc: nowUtc,
          ),
        ],
        equipment: [
          Equipment(
            id: 'eq_tv',
            name: 'Televisor Sala',
            category: 'televisor',
            confirmedState: EquipmentPowerState.on,
            requestedState: EquipmentPowerState.on,
            critical: false,
            voltageV: 220.0,
            currentA: 0.55,
            powerW: 121.0,
            energyKwh: 0.45,
            lastCommandId: '',
            updatedAtUtc: nowUtc,
          ),
        ],
        network: NetworkMetrics(
          latencyMs: 32,
          packetLossPct: 0.0,
          quality: NetworkQuality.good,
          knownDevicesCount: 1,
          unknownDevicesCount: 1,
          simulated: true,
          timestampUtc: nowUtc,
        ),
        energy: EnergyMeasurement(
          voltageV: 220.0,
          totalCurrentA: 0.55,
          totalPowerW: 121.0,
          totalEnergyKwh: 0.45,
          powerOutage: false,
          simulated: true,
          timestampUtc: nowUtc,
          perEquipment: const {},
        ),
        environment: EnvironmentMeasurement(
          temperatureC: 23.5,
          humidityPct: 55.0,
          status: EnvironmentStatus.normal,
          simulated: true,
          timestampUtc: nowUtc,
        ),
        alerts: [
          Alert(
            id: 'al_1',
            type: 'unknown_device',
            priority: AlertPriority.warning,
            source: 'gateway_node',
            equipmentId: 'dev_unk',
            title: 'Dispositivo desconocido detectado',
            description: 'Se detectó un equipo nuevo en la red simulada.',
            recommendation: 'Revisa el dispositivo en Dispositivos.',
            status: AlertStatus.newAlert,
            createdAtUtc: nowUtc,
            updatedAtUtc: nowUtc,
          ),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            firebaseBootstrapProvider.overrideWithValue(
              const FirebaseBootstrapState(
                isConfigured: true,
                statusLabel: 'Conectado a Firebase',
                uid: 'test_uid',
              ),
            ),
            homeItRepositoryProvider.overrideWithValue(fakeRepo),
          ],
          child: const HomeItApp(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('121 W • 220 V'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('23.5 °C'), 200);
      expect(find.text('23.5 °C'), findsOneWidget);

      await tester.tap(find.text('Dispositivos').last);
      await tester.pumpAndSettle();
      expect(find.text('Router Principal'), findsOneWidget);
      expect(find.text('Equipo Desconocido'), findsOneWidget);

      await tester.tap(find.text('Energía').last);
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(find.text('Televisor Sala'), 200);
      expect(find.text('Televisor Sala'), findsOneWidget);

      await tester.tap(find.text('Alertas').last);
      await tester.pumpAndSettle();
      expect(find.text('Dispositivo desconocido detectado'), findsOneWidget);

      await tester.tap(find.text('Más').last);
      await tester.pumpAndSettle();
      expect(find.text('Control de equipos'), findsOneWidget);
      expect(find.text('Monitoreo de red'), findsOneWidget);
      expect(find.text('Ambiente del hogar'), findsOneWidget);
      expect(find.text('Historial de actividad'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('Configuración'), 200);
      expect(find.text('Configuración'), findsOneWidget);
    },
  );
}
