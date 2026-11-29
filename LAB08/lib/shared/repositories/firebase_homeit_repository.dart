import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/errors/app_exception.dart';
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
import 'package:firebase_database/firebase_database.dart';
import 'package:uuid/uuid.dart';

/// Firebase Realtime Database implementation of [HomeItRepository].
class FirebaseHomeItRepository implements HomeItRepository {
  FirebaseHomeItRepository(this._db);

  final FirebaseDatabase _db;
  final Uuid _uuid = const Uuid();

  DatabaseReference _ref(String path) => _db.ref(path);

  @override
  Stream<HomeConfiguration> watchConfiguration() {
    return _ref(AppConstants.configurationPath).onValue.map((event) {
      final value = event.snapshot.value;
      if (value == null) {
        throw const FirebaseUnavailableException(
          'Configuración del hogar no encontrada en Firebase.',
        );
      }
      return HomeConfiguration.fromMap(value);
    });
  }

  @override
  Future<void> updateConfiguration(HomeConfiguration config) async {
    await _ref(AppConstants.configurationPath).set(config.toMap());
  }

  @override
  Stream<List<NodeStatus>> watchNodes() {
    return _ref(AppConstants.nodesPath).onValue.map((event) {
      final raw = event.snapshot.value;
      if (raw == null) return const <NodeStatus>[];
      if (raw is! Map) {
        throw const DataValidationException('Formato inválido en nodos.');
      }
      return raw.entries
          .map((e) => NodeStatus.fromMap(e.key.toString(), e.value))
          .toList()
        ..sort((a, b) => a.nodeId.compareTo(b.nodeId));
    });
  }

  @override
  Stream<List<HomeDevice>> watchDevices() {
    return _ref(AppConstants.devicesPath).onValue.map((event) {
      final raw = event.snapshot.value;
      if (raw == null) return const <HomeDevice>[];
      if (raw is! Map) {
        throw const DataValidationException(
          'Formato inválido en inventario de dispositivos.',
        );
      }
      final list =
          raw.entries
              .map((e) => HomeDevice.fromMap(e.key.toString(), e.value))
              .toList()
            ..sort((a, b) => b.lastSeenAtUtc.compareTo(a.lastSeenAtUtc));
      return list;
    });
  }

  @override
  Future<void> registerDevice(HomeDevice device) async {
    await _ref('${AppConstants.devicesPath}/${device.id}').set(device.toMap());
  }

  @override
  Future<void> updateDeviceClassification(
    String deviceId,
    DeviceRecognitionStatus status, {
    String? name,
    DeviceCategory? category,
  }) async {
    final updates = <String, dynamic>{
      'recognitionStatus': status.name,
      'isNew': false,
    };
    if (name != null && name.trim().isNotEmpty) {
      updates['name'] = name.trim();
    }
    if (category != null) {
      updates['category'] = category.name;
    }
    await _ref('${AppConstants.devicesPath}/$deviceId').update(updates);
  }

  @override
  Stream<List<Equipment>> watchEquipment() {
    return _ref(AppConstants.equipmentPath).onValue.map((event) {
      final raw = event.snapshot.value;
      if (raw == null) return const <Equipment>[];
      if (raw is! Map) {
        throw const DataValidationException('Formato inválido en equipos.');
      }
      return raw.entries
          .map((e) => Equipment.fromMap(e.key.toString(), e.value))
          .toList()
        ..sort((a, b) => a.name.compareTo(b.name));
    });
  }

  @override
  Stream<NetworkMetrics?> watchCurrentNetwork() {
    return _ref('${AppConstants.currentTelemetryPath}/network').onValue
        .map((event) {
          final raw = event.snapshot.value;
          if (raw == null) return null;
          return NetworkMetrics.fromMap(raw);
        });
  }

  @override
  Stream<EnergyMeasurement?> watchCurrentEnergy() {
    return _ref('${AppConstants.currentTelemetryPath}/energy').onValue
        .map((event) {
          final raw = event.snapshot.value;
          if (raw == null) return null;
          return EnergyMeasurement.fromMap(raw);
        });
  }

  @override
  Stream<EnvironmentMeasurement?> watchCurrentEnvironment() {
    return _ref('${AppConstants.currentTelemetryPath}/environment').onValue
        .map((event) {
          final raw = event.snapshot.value;
          if (raw == null) return null;
          return EnvironmentMeasurement.fromMap(raw);
        });
  }

  @override
  Stream<List<Alert>> watchAlerts() {
    return _ref(AppConstants.alertsPath).onValue.map((event) {
      final raw = event.snapshot.value;
      if (raw == null) return const <Alert>[];
      if (raw is! Map) {
        throw const DataValidationException('Formato inválido en alertas.');
      }
      return raw.entries
          .map((e) => Alert.fromMap(e.key.toString(), e.value))
          .toList()
        ..sort((a, b) => b.createdAtUtc.compareTo(a.createdAtUtc));
    });
  }

  @override
  Future<void> updateAlertStatus(String alertId, AlertStatus status) async {
    await _ref(
      '${AppConstants.alertsPath}/$alertId',
    ).update({'status': status.wireValue, 'updatedAt': ServerValue.timestamp});
  }

  @override
  Stream<List<DeviceCommand>> watchCommands() {
    return _ref(AppConstants.commandsPath)
        .orderByChild('createdAt')
        .limitToLast(AppConstants.historyPageLimit)
        .onValue
        .map((event) {
          final raw = event.snapshot.value;
          if (raw == null) return const <DeviceCommand>[];
          if (raw is! Map) {
            throw const DataValidationException(
              'Formato inválido en comandos.',
            );
          }
          return raw.entries
              .map((e) => DeviceCommand.fromMap(e.key.toString(), e.value))
              .toList()
            ..sort((a, b) => b.createdAtUtc.compareTo(a.createdAtUtc));
        });
  }

  @override
  Future<DeviceCommand> sendEquipmentCommand({
    required String equipmentId,
    required CommandAction action,
    required String requestedByUid,
  }) async {
    final nowUtc = DateTime.now().toUtc();
    final expiresUtc = nowUtc.add(
      const Duration(milliseconds: AppConstants.defaultCommandTtlMs),
    );
    final commandId =
        'cmd_${nowUtc.millisecondsSinceEpoch}_${_uuid.v4().substring(0, 6)}';

    final pendingRef = _ref('${AppConstants.pendingCommandsPath}/$equipmentId');
    final txResult = await pendingRef.runTransaction((current) {
      if (current != null) {
        return Transaction.abort();
      }
      return Transaction.success({
        'commandId': commandId,
        'action': action.name,
        'createdAt': nowUtc.millisecondsSinceEpoch,
        'expiresAt': expiresUtc.millisecondsSinceEpoch,
      });
    });

    if (!txResult.committed) {
      throw const DuplicateCommandException(
        'Ya existe una operación pendiente para este equipo. Espera la confirmación.',
      );
    }

    final command = DeviceCommand(
      id: commandId,
      equipmentId: equipmentId,
      action: action,
      requestedBy: requestedByUid,
      createdAtUtc: nowUtc,
      expiresAtUtc: expiresUtc,
      status: CommandStatus.pending,
    );

    await _ref('${AppConstants.commandsPath}/$commandId').set(command.toMap());
    await _ref('${AppConstants.equipmentPath}/$equipmentId')
        .update({'requestedState': action.name});

    return command;
  }

  @override
  Future<List<NetworkMetrics>> fetchNetworkHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final snap = await _ref('${AppConstants.historyTelemetryPath}/network')
        .orderByChild('timestamp')
        .startAt(startUtc.millisecondsSinceEpoch)
        .endAt(endUtc.millisecondsSinceEpoch)
        .limitToLast(AppConstants.historyPageLimit)
        .get();
    final raw = snap.value;
    if (raw == null || raw is! Map) return const <NetworkMetrics>[];
    return raw.values.map(NetworkMetrics.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<EnergyMeasurement>> fetchEnergyHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final snap = await _ref('${AppConstants.historyTelemetryPath}/energy')
        .orderByChild('timestamp')
        .startAt(startUtc.millisecondsSinceEpoch)
        .endAt(endUtc.millisecondsSinceEpoch)
        .limitToLast(AppConstants.historyPageLimit)
        .get();
    final raw = snap.value;
    if (raw == null || raw is! Map) return const <EnergyMeasurement>[];
    return raw.values.map(EnergyMeasurement.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<EnvironmentMeasurement>> fetchEnvironmentHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final snap = await _ref('${AppConstants.historyTelemetryPath}/environment')
        .orderByChild('timestamp')
        .startAt(startUtc.millisecondsSinceEpoch)
        .endAt(endUtc.millisecondsSinceEpoch)
        .limitToLast(AppConstants.historyPageLimit)
        .get();
    final raw = snap.value;
    if (raw == null || raw is! Map) return const <EnvironmentMeasurement>[];
    return raw.values.map(EnvironmentMeasurement.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<SystemEvent>> fetchEvents({
    required DateTime startUtc,
    required DateTime endUtc,
    String? category,
  }) async {
    final snap = await _ref(AppConstants.eventsPath)
        .orderByChild('timestamp')
        .startAt(startUtc.millisecondsSinceEpoch)
        .endAt(endUtc.millisecondsSinceEpoch)
        .limitToLast(AppConstants.historyPageLimit)
        .get();
    final raw = snap.value;
    if (raw == null || raw is! Map) return const <SystemEvent>[];
    final items =
        raw.entries
            .map((e) => SystemEvent.fromMap(e.key.toString(), e.value))
            .where(
              (ev) =>
                  category == null ||
                  category.isEmpty ||
                  ev.category == category,
            )
            .toList()
          ..sort((a, b) => b.timestampUtc.compareTo(a.timestampUtc));
    return items;
  }
}
