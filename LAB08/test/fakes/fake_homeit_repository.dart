import 'package:care/shared/models/alert.dart';
import 'package:care/shared/models/device_command.dart';
import 'package:care/shared/models/energy_measurement.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:care/shared/models/equipment.dart';
import 'package:care/shared/models/home_configuration.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:care/shared/models/node_status.dart';
import 'package:care/shared/models/system_event.dart';
import 'package:care/shared/repositories/homeit_repository.dart';

/// Fake repository used exclusively in automated tests.
class FakeHomeItRepository implements HomeItRepository {
  FakeHomeItRepository({
    this.devices = const [],
    this.equipment = const [],
    this.alerts = const [],
    this.commands = const [],
    this.nodes = const [],
    this.network,
    this.energy,
    this.environment,
    this.configuration,
    this.events = const [],
  });

  List<HomeDevice> devices;
  List<Equipment> equipment;
  List<Alert> alerts;
  List<DeviceCommand> commands;
  List<NodeStatus> nodes;
  NetworkMetrics? network;
  EnergyMeasurement? energy;
  EnvironmentMeasurement? environment;
  HomeConfiguration? configuration;
  List<SystemEvent> events;

  int commandsSent = 0;

  @override
  Stream<HomeConfiguration> watchConfiguration() {
    if (configuration == null) return const Stream.empty();
    return Stream.value(configuration!);
  }

  @override
  Future<void> updateConfiguration(HomeConfiguration config) async {
    configuration = config;
  }

  @override
  Stream<List<NodeStatus>> watchNodes() => Stream.value(nodes);

  @override
  Stream<List<HomeDevice>> watchDevices() => Stream.value(devices);

  @override
  Future<void> registerDevice(HomeDevice device) async {
    devices = [...devices, device];
  }

  @override
  Future<void> updateDeviceClassification(
    String deviceId,
    DeviceRecognitionStatus status, {
    String? name,
    DeviceCategory? category,
  }) async {
    devices = devices
        .map(
          (d) => d.id == deviceId
              ? d.copyWith(
                  recognitionStatus: status,
                  name: name,
                  category: category,
                  isNew: false,
                )
              : d,
        )
        .toList();
  }

  @override
  Stream<List<Equipment>> watchEquipment() => Stream.value(equipment);

  @override
  Stream<NetworkMetrics?> watchCurrentNetwork() => Stream.value(network);

  @override
  Stream<EnergyMeasurement?> watchCurrentEnergy() => Stream.value(energy);

  @override
  Stream<EnvironmentMeasurement?> watchCurrentEnvironment() =>
      Stream.value(environment);

  @override
  Stream<List<Alert>> watchAlerts() => Stream.value(alerts);

  @override
  Future<void> updateAlertStatus(String alertId, AlertStatus status) async {
    alerts = alerts
        .map(
          (a) => a.id == alertId
              ? Alert(
                  id: a.id,
                  type: a.type,
                  priority: a.priority,
                  source: a.source,
                  equipmentId: a.equipmentId,
                  title: a.title,
                  description: a.description,
                  recommendation: a.recommendation,
                  status: status,
                  createdAtUtc: a.createdAtUtc,
                  updatedAtUtc: DateTime.now().toUtc(),
                )
              : a,
        )
        .toList();
  }

  @override
  Stream<List<DeviceCommand>> watchCommands() => Stream.value(commands);

  @override
  Future<DeviceCommand> sendEquipmentCommand({
    required String equipmentId,
    required CommandAction action,
    required String requestedByUid,
  }) async {
    commandsSent++;
    final now = DateTime.now().toUtc();
    final cmd = DeviceCommand(
      id: 'cmd_$commandsSent',
      equipmentId: equipmentId,
      action: action,
      requestedBy: requestedByUid,
      createdAtUtc: now,
      expiresAtUtc: now.add(const Duration(seconds: 30)),
      status: CommandStatus.pending,
    );
    commands = [cmd, ...commands];
    return cmd;
  }

  @override
  Future<List<NetworkMetrics>> fetchNetworkHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async => network == null ? const [] : [network!];

  @override
  Future<List<EnergyMeasurement>> fetchEnergyHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async => energy == null ? const [] : [energy!];

  @override
  Future<List<EnvironmentMeasurement>> fetchEnvironmentHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async => environment == null ? const [] : [environment!];

  @override
  Future<List<SystemEvent>> fetchEvents({
    required DateTime startUtc,
    required DateTime endUtc,
    String? category,
  }) async {
    return events
        .where(
          (e) => category == null || category.isEmpty || e.category == category,
        )
        .toList();
  }
}
