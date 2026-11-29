import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/services/firebase_bootstrap_service.dart';
import 'package:care/features/alerts/presentation/alerts_screen.dart';
import 'package:care/features/control/presentation/control_screen.dart';
import 'package:care/features/devices/presentation/device_detail_screen.dart';
import 'package:care/features/history/presentation/history_screen.dart';
import 'package:care/shared/models/alert.dart';
import 'package:care/shared/models/equipment.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/models/system_event.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fakes/fake_homeit_repository.dart';

Widget _wrapWithProviders(FakeHomeItRepository repo, Widget child) {
  return ProviderScope(
    overrides: [
      firebaseBootstrapProvider.overrideWithValue(
        const FirebaseBootstrapState(
          isConfigured: true,
          statusLabel: 'Conectado a Firebase',
          uid: 'test_uid',
        ),
      ),
      homeItRepositoryProvider.overrideWithValue(repo),
    ],
    child: MaterialApp(theme: AppTheme.lightTheme, home: child),
  );
}

void main() {
  testWidgets(
    'ControlScreen solicita confirmación para equipo crítico y envía comando',
    (tester) async {
      final nowUtc = DateTime.now().toUtc();
      final repo = FakeHomeItRepository(
        equipment: [
          Equipment(
            id: 'eq_router',
            name: 'Router Doméstico',
            category: 'router',
            confirmedState: EquipmentPowerState.on,
            requestedState: EquipmentPowerState.on,
            critical: true,
            voltageV: 220,
            currentA: 0.1,
            powerW: 22,
            energyKwh: 0.2,
            lastCommandId: '',
            updatedAtUtc: nowUtc,
          ),
        ],
      );

      await tester.pumpWidget(_wrapWithProviders(repo, const ControlScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Router Doméstico'), findsOneWidget);
      expect(find.text('Crítico'), findsOneWidget);

      await tester.tap(find.text('Apagar'));
      await tester.pumpAndSettle();

      expect(find.text('¿Apagar Router Doméstico?'), findsOneWidget);
      await tester.tap(find.text('Sí, apagar'));
      await tester.pumpAndSettle();

      expect(repo.commandsSent, 1);
      expect(repo.commands.first.equipmentId, 'eq_router');
    },
  );

  testWidgets('AlertsScreen permite marcar alerta como revisada y atendida', (
    tester,
  ) async {
    final nowUtc = DateTime.now().toUtc();
    final repo = FakeHomeItRepository(
      alerts: [
        Alert(
          id: 'al_env',
          type: 'environment_abnormal',
          priority: AlertPriority.warning,
          source: 'gateway_node',
          equipmentId: 'home',
          title: 'Temperatura elevada',
          description: 'Temperatura superó 30 °C',
          recommendation: 'Ventila la habitación.',
          status: AlertStatus.newAlert,
          createdAtUtc: nowUtc,
          updatedAtUtc: nowUtc,
        ),
      ],
    );

    await tester.pumpWidget(_wrapWithProviders(repo, const AlertsScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Temperatura elevada'), findsOneWidget);
    await tester.tap(find.text('Marcar revisada'));
    await tester.pumpAndSettle();

    expect(repo.alerts.first.status, AlertStatus.reviewed);
  });

  testWidgets(
    'DeviceDetailScreen permite clasificar dispositivo desconocido como conocido',
    (tester) async {
      final nowUtc = DateTime.now().toUtc();
      final repo = FakeHomeItRepository(
        devices: [
          HomeDevice(
            id: 'dev_x',
            internalId: 'int_x',
            name: 'Dispositivo Nuevo',
            ip: '192.168.1.99',
            mac: 'DE:AD:BE:EF:00:99',
            category: DeviceCategory.otros,
            recognitionStatus: DeviceRecognitionStatus.unknown,
            isOnline: true,
            isNew: true,
            firstSeenAtUtc: nowUtc,
            lastSeenAtUtc: nowUtc,
          ),
        ],
      );

      await tester.pumpWidget(
        _wrapWithProviders(repo, const DeviceDetailScreen(deviceId: 'dev_x')),
      );
      await tester.pumpAndSettle();

      await tester.scrollUntilVisible(find.text('Marcar conocido'), 200);
      await tester.tap(find.text('Marcar conocido'));
      await tester.pumpAndSettle();

      expect(
        repo.devices.first.recognitionStatus,
        DeviceRecognitionStatus.known,
      );
    },
  );

  testWidgets('HistoryScreen filtra eventos por categoría', (tester) async {
    final nowUtc = DateTime.now().toUtc();
    final repo = FakeHomeItRepository(
      events: [
        SystemEvent(
          id: 'ev_1',
          category: 'network',
          title: 'Latencia alta',
          description: 'Latencia de 210 ms',
          source: 'gateway_node',
          timestampUtc: nowUtc,
        ),
        SystemEvent(
          id: 'ev_2',
          category: 'energy',
          title: 'Corte simulado',
          description: 'Voltaje en 0 V',
          source: 'energy_node',
          timestampUtc: nowUtc,
        ),
      ],
    );

    await tester.pumpWidget(_wrapWithProviders(repo, const HistoryScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Latencia alta'), findsOneWidget);
    expect(find.text('Corte simulado'), findsOneWidget);

    await tester.tap(find.widgetWithText(FilterChip, 'Energía'));
    await tester.pumpAndSettle();

    expect(find.text('Corte simulado'), findsOneWidget);
    expect(find.text('Latencia alta'), findsNothing);
  });
}
