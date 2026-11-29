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

/// Contract for HomeIT Care data operations.
/// Real implementation uses Firebase RTDB; fake implementations live only in `test/`.
abstract class HomeItRepository {
  Stream<HomeConfiguration> watchConfiguration();
  Future<void> updateConfiguration(HomeConfiguration config);

  Stream<List<NodeStatus>> watchNodes();
  Stream<List<HomeDevice>> watchDevices();
  Future<void> registerDevice(HomeDevice device);
  Future<void> updateDeviceClassification(
    String deviceId,
    DeviceRecognitionStatus status, {
    String? name,
    DeviceCategory? category,
  });

  Stream<List<Equipment>> watchEquipment();
  Stream<NetworkMetrics?> watchCurrentNetwork();
  Stream<EnergyMeasurement?> watchCurrentEnergy();
  Stream<EnvironmentMeasurement?> watchCurrentEnvironment();

  Stream<List<Alert>> watchAlerts();
  Future<void> updateAlertStatus(String alertId, AlertStatus status);

  Stream<List<DeviceCommand>> watchCommands();
  Future<DeviceCommand> sendEquipmentCommand({
    required String equipmentId,
    required CommandAction action,
    required String requestedByUid,
  });

  Future<List<NetworkMetrics>> fetchNetworkHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  });

  Future<List<EnergyMeasurement>> fetchEnergyHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  });

  Future<List<EnvironmentMeasurement>> fetchEnvironmentHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  });

  Future<List<SystemEvent>> fetchEvents({
    required DateTime startUtc,
    required DateTime endUtc,
    String? category,
  });
}
