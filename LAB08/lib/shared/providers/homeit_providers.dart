import 'package:care/core/services/firebase_bootstrap_service.dart';
import 'package:care/core/services/local_notification_service.dart';
import 'package:care/shared/models/alert.dart';
import 'package:care/shared/models/device_command.dart';
import 'package:care/shared/models/energy_measurement.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:care/shared/models/equipment.dart';
import 'package:care/shared/models/home_configuration.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:care/shared/models/node_status.dart';
import 'package:care/shared/repositories/api_homeit_repository.dart';
import 'package:care/shared/repositories/homeit_repository.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Holds the result of backend initialization at startup.
final firebaseBootstrapProvider = Provider<FirebaseBootstrapState>((ref) {
  return const FirebaseBootstrapState(
    isConfigured: false,
    statusLabel: 'Backend sin configurar',
  );
});

/// Provides the local notification service for active-app alerts.
final localNotificationServiceProvider = Provider<LocalNotificationService>((
  ref,
) {
  return LocalNotificationService();
});

/// Provides [HomeItRepository] when the backend is configured, or `null` otherwise.
final homeItRepositoryProvider = Provider<HomeItRepository?>((ref) {
  final bootstrap = ref.watch(firebaseBootstrapProvider);
  if (!bootstrap.isConfigured ||
      bootstrap.apiBaseUrl == null ||
      bootstrap.accessToken == null) {
    return null;
  }
  final repo = ApiHomeItRepository(
    apiBaseUrl: bootstrap.apiBaseUrl!,
    accessToken: bootstrap.accessToken!,
    homeId: bootstrap.homeId,
  );
  ref.onDispose(repo.dispose);
  return repo;
});

/// Visual preference for theme mode (RFF-032).
class DarkModeNotifier extends Notifier<bool> {
  @override
  bool build() => false;

  void toggle() => state = !state;
  void setDark(bool value) => state = value;
}

final darkModeProvider = NotifierProvider<DarkModeNotifier, bool>(
  DarkModeNotifier.new,
);

/// Stream of home configuration and thresholds.
final configurationProvider = StreamProvider<HomeConfiguration?>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(null);
  return repo.watchConfiguration();
});

/// Stream of ESP32 node health statuses.
final nodesProvider = StreamProvider<List<NodeStatus>>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(const <NodeStatus>[]);
  return repo.watchNodes();
});

/// Stream of simulated network devices.
final devicesProvider = StreamProvider<List<HomeDevice>>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(const <HomeDevice>[]);
  return repo.watchDevices();
});

/// Stream of controllable electrical equipment.
final equipmentProvider = StreamProvider<List<Equipment>>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(const <Equipment>[]);
  return repo.watchEquipment();
});

/// Stream of current simulated network metrics.
final currentNetworkProvider = StreamProvider<NetworkMetrics?>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(null);
  return repo.watchCurrentNetwork();
});

/// Stream of current simulated energy measurements.
final currentEnergyProvider = StreamProvider<EnergyMeasurement?>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(null);
  return repo.watchCurrentEnergy();
});

/// Stream of current simulated environment measurements.
final currentEnvironmentProvider = StreamProvider<EnvironmentMeasurement?>((
  ref,
) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(null);
  return repo.watchCurrentEnvironment();
});

/// Stream of alerts, triggering local notifications for new warning/critical alerts.
final alertsProvider = StreamProvider<List<Alert>>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(const <Alert>[]);
  final notifications = ref.watch(localNotificationServiceProvider);
  return repo.watchAlerts().map((alerts) {
    for (final alert in alerts) {
      notifications.notifyIfCriticalOrWarning(alert);
    }
    return alerts;
  });
});

/// Count of unreviewed (`new`) alerts for the navigation badge (RFF-027).
final pendingAlertsCountProvider = Provider<int>((ref) {
  final alertsAsync = ref.watch(alertsProvider);
  return alertsAsync.maybeWhen(
    data: (alerts) => alerts.where((a) => a.isPending).length,
    orElse: () => 0,
  );
});

/// Stream of recent equipment control commands.
final commandsProvider = StreamProvider<List<DeviceCommand>>((ref) {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return Stream.value(const <DeviceCommand>[]);
  return repo.watchCommands();
});
