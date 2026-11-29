import 'dart:async';
import 'dart:convert';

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
import 'package:http/http.dart' as http;
import 'package:web_socket_channel/web_socket_channel.dart';

/// REST + WebSocket implementation of [HomeItRepository] backed by the
/// self-hosted HomeIT Care Fastify + PostgreSQL service.
class ApiHomeItRepository implements HomeItRepository {
  ApiHomeItRepository({
    required this.apiBaseUrl,
    required this.accessToken,
    this.homeId = AppConstants.homeId,
    http.Client? httpClient,
  }) : _http = httpClient ?? http.Client(),
       _ownsHttpClient = httpClient == null {
    _connectWebSocket();
  }

  final String apiBaseUrl;
  final String accessToken;
  final String homeId;
  final http.Client _http;
  final bool _ownsHttpClient;

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _wsSub;
  Timer? _reconnectTimer;
  Timer? _pingTimer;
  int _reconnectAttempt = 0;
  bool _disposed = false;

  // Latest cached values (BehaviorSubject-like semantics for new subscribers)
  HomeConfiguration? _lastConfig;
  List<NodeStatus>? _lastNodes;
  List<HomeDevice>? _lastDevices;
  List<Equipment>? _lastEquipment;
  NetworkMetrics? _lastNetwork;
  EnergyMeasurement? _lastEnergy;
  EnvironmentMeasurement? _lastEnvironment;
  List<Alert>? _lastAlerts;
  List<DeviceCommand>? _lastCommands;
  bool _hasSnapshot = false;

  final _configCtrl = StreamController<HomeConfiguration>.broadcast();
  final _nodesCtrl = StreamController<List<NodeStatus>>.broadcast();
  final _devicesCtrl = StreamController<List<HomeDevice>>.broadcast();
  final _equipmentCtrl = StreamController<List<Equipment>>.broadcast();
  final _networkCtrl = StreamController<NetworkMetrics?>.broadcast();
  final _energyCtrl = StreamController<EnergyMeasurement?>.broadcast();
  final _environmentCtrl = StreamController<EnvironmentMeasurement?>.broadcast();
  final _alertsCtrl = StreamController<List<Alert>>.broadcast();
  final _commandsCtrl = StreamController<List<DeviceCommand>>.broadcast();

  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $accessToken',
  };

  Uri _homeUri(String subPath, [Map<String, String>? query]) {
    final base = apiBaseUrl.replaceAll(RegExp(r'/+$'), '');
    final uri = Uri.parse('$base/api/v1/homes/$homeId/$subPath');
    return query == null ? uri : uri.replace(queryParameters: query);
  }

  Uri _wsUri() {
    final httpUri = Uri.parse(apiBaseUrl.replaceAll(RegExp(r'/+$'), ''));
    final wsScheme = httpUri.scheme == 'https' ? 'wss' : 'ws';
    return httpUri.replace(
      scheme: wsScheme,
      path: '${httpUri.path}/ws',
      queryParameters: {'homeId': homeId, 'token': accessToken},
    );
  }

  void _connectWebSocket() {
    if (_disposed) return;
    _wsSub?.cancel();
    _pingTimer?.cancel();

    try {
      final channel = WebSocketChannel.connect(_wsUri());
      _channel = channel;

      _wsSub = channel.stream.listen(
        (raw) {
          _reconnectAttempt = 0;
          _handleWsMessage(raw);
        },
        onError: (_) => _scheduleReconnect(),
        onDone: _scheduleReconnect,
        cancelOnError: false,
      );

      _pingTimer = Timer.periodic(const Duration(seconds: 25), (_) {
        if (_disposed) return;
        try {
          _channel?.sink.add('ping');
        } catch (_) {}
      });
    } catch (_) {
      _scheduleReconnect();
    }
  }

  void _scheduleReconnect() {
    if (_disposed) return;
    _pingTimer?.cancel();
    _reconnectTimer?.cancel();
    final delaySec = (1 << _reconnectAttempt).clamp(1, 15);
    _reconnectAttempt++;
    _reconnectTimer = Timer(Duration(seconds: delaySec), _connectWebSocket);
  }

  void _handleWsMessage(dynamic raw) {
    if (raw is! String) return;
    try {
      final msg = jsonDecode(raw);
      if (msg is! Map<String, dynamic>) return;
      final type = msg['type'] as String?;
      final data = msg['data'];
      switch (type) {
        case 'snapshot':
          _applySnapshot(data);
        case 'configuration':
          if (data != null) {
            final cfg = HomeConfiguration.fromMap(data);
            _lastConfig = cfg;
            _configCtrl.add(cfg);
          }
        case 'nodes':
          final list = _parseNodes(data);
          _lastNodes = list;
          _nodesCtrl.add(list);
        case 'devices':
          final list = _parseDevices(data);
          _lastDevices = list;
          _devicesCtrl.add(list);
        case 'equipment':
          final list = _parseEquipment(data);
          _lastEquipment = list;
          _equipmentCtrl.add(list);
        case 'telemetry.network':
          final metric = data == null ? null : NetworkMetrics.fromMap(data);
          _lastNetwork = metric;
          _networkCtrl.add(metric);
        case 'telemetry.energy':
          final metric = data == null ? null : EnergyMeasurement.fromMap(data);
          _lastEnergy = metric;
          _energyCtrl.add(metric);
        case 'telemetry.environment':
          final metric = data == null
              ? null
              : EnvironmentMeasurement.fromMap(data);
          _lastEnvironment = metric;
          _environmentCtrl.add(metric);
        case 'alerts':
          final list = _parseAlerts(data);
          _lastAlerts = list;
          _alertsCtrl.add(list);
        case 'commands':
          final list = _parseCommands(data);
          _lastCommands = list;
          _commandsCtrl.add(list);
      }
    } catch (_) {
      // Ignore malformed frames without tearing down the socket
    }
  }

  void _applySnapshot(dynamic data) {
    if (data is! Map<String, dynamic>) return;
    _hasSnapshot = true;

    if (data['configuration'] != null) {
      _lastConfig = HomeConfiguration.fromMap(data['configuration']);
      _configCtrl.add(_lastConfig!);
    }

    _lastNodes = _parseNodes(data['nodes']);
    _nodesCtrl.add(_lastNodes!);

    _lastDevices = _parseDevices(data['devices']);
    _devicesCtrl.add(_lastDevices!);

    _lastEquipment = _parseEquipment(data['equipment']);
    _equipmentCtrl.add(_lastEquipment!);

    final telemetry = data['telemetry'];
    if (telemetry is Map<String, dynamic>) {
      _lastNetwork = telemetry['network'] == null
          ? null
          : NetworkMetrics.fromMap(telemetry['network']);
      _networkCtrl.add(_lastNetwork);

      _lastEnergy = telemetry['energy'] == null
          ? null
          : EnergyMeasurement.fromMap(telemetry['energy']);
      _energyCtrl.add(_lastEnergy);

      _lastEnvironment = telemetry['environment'] == null
          ? null
          : EnvironmentMeasurement.fromMap(telemetry['environment']);
      _environmentCtrl.add(_lastEnvironment);
    }

    _lastAlerts = _parseAlerts(data['alerts']);
    _alertsCtrl.add(_lastAlerts!);

    _lastCommands = _parseCommands(data['commands']);
    _commandsCtrl.add(_lastCommands!);
  }

  List<NodeStatus> _parseNodes(dynamic raw) {
    if (raw is! List) return const <NodeStatus>[];
    return raw
        .whereType<Map>()
        .map((m) => NodeStatus.fromMap((m['nodeId'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => a.nodeId.compareTo(b.nodeId));
  }

  List<HomeDevice> _parseDevices(dynamic raw) {
    if (raw is! List) return const <HomeDevice>[];
    return raw
        .whereType<Map>()
        .map((m) => HomeDevice.fromMap((m['id'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => b.lastSeenAtUtc.compareTo(a.lastSeenAtUtc));
  }

  List<Equipment> _parseEquipment(dynamic raw) {
    if (raw is! List) return const <Equipment>[];
    return raw
        .whereType<Map>()
        .map((m) => Equipment.fromMap((m['id'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => a.name.compareTo(b.name));
  }

  List<Alert> _parseAlerts(dynamic raw) {
    if (raw is! List) return const <Alert>[];
    return raw
        .whereType<Map>()
        .map((m) => Alert.fromMap((m['id'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => b.createdAtUtc.compareTo(a.createdAtUtc));
  }

  List<DeviceCommand> _parseCommands(dynamic raw) {
    if (raw is! List) return const <DeviceCommand>[];
    return raw
        .whereType<Map>()
        .map((m) => DeviceCommand.fromMap((m['id'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => b.createdAtUtc.compareTo(a.createdAtUtc));
  }

  Stream<T> _streamWithInitial<T>(
    T? Function() getInitial,
    bool hasValue,
    Stream<T> broadcast,
  ) {
    return Stream<T>.multi((controller) {
      if (hasValue) {
        final current = getInitial();
        if (current != null || null is T) {
          controller.add(current as T);
        }
      }
      final sub = broadcast.listen(
        controller.add,
        onError: controller.addError,
        onDone: controller.close,
      );
      controller.onCancel = sub.cancel;
    });
  }

  void _ensureOk(http.Response res, String context) {
    if (res.statusCode == 409) {
      throw const DuplicateCommandException(
        'Ya existe una operación pendiente para este equipo. Espera la confirmación.',
      );
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw FirebaseUnavailableException(
        'Error al $context (HTTP ${res.statusCode}).',
      );
    }
  }

  @override
  Stream<HomeConfiguration> watchConfiguration() => _streamWithInitial(
    () => _lastConfig,
    _lastConfig != null,
    _configCtrl.stream,
  );

  @override
  Future<void> updateConfiguration(HomeConfiguration config) async {
    final res = await _http.put(
      _homeUri('configuration'),
      headers: _headers,
      body: jsonEncode(config.toMap()),
    );
    _ensureOk(res, 'actualizar la configuración');
  }

  @override
  Stream<List<NodeStatus>> watchNodes() =>
      _streamWithInitial(() => _lastNodes, _lastNodes != null, _nodesCtrl.stream);

  @override
  Stream<List<HomeDevice>> watchDevices() => _streamWithInitial(
    () => _lastDevices,
    _lastDevices != null,
    _devicesCtrl.stream,
  );

  @override
  Future<void> registerDevice(HomeDevice device) async {
    final res = await _http.put(
      _homeUri('devices/${device.id}'),
      headers: _headers,
      body: jsonEncode(device.toMap()),
    );
    _ensureOk(res, 'registrar el dispositivo');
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
    final res = await _http.patch(
      _homeUri('devices/$deviceId'),
      headers: _headers,
      body: jsonEncode(updates),
    );
    _ensureOk(res, 'clasificar el dispositivo');
  }

  @override
  Stream<List<Equipment>> watchEquipment() => _streamWithInitial(
    () => _lastEquipment,
    _lastEquipment != null,
    _equipmentCtrl.stream,
  );

  @override
  Stream<NetworkMetrics?> watchCurrentNetwork() =>
      _streamWithInitial(() => _lastNetwork, _hasSnapshot, _networkCtrl.stream);

  @override
  Stream<EnergyMeasurement?> watchCurrentEnergy() =>
      _streamWithInitial(() => _lastEnergy, _hasSnapshot, _energyCtrl.stream);

  @override
  Stream<EnvironmentMeasurement?> watchCurrentEnvironment() =>
      _streamWithInitial(
        () => _lastEnvironment,
        _hasSnapshot,
        _environmentCtrl.stream,
      );

  @override
  Stream<List<Alert>> watchAlerts() => _streamWithInitial(
    () => _lastAlerts,
    _lastAlerts != null,
    _alertsCtrl.stream,
  );

  @override
  Future<void> updateAlertStatus(String alertId, AlertStatus status) async {
    final res = await _http.patch(
      _homeUri('alerts/$alertId'),
      headers: _headers,
      body: jsonEncode({'status': status.wireValue}),
    );
    _ensureOk(res, 'actualizar el estado de la alerta');
  }

  @override
  Stream<List<DeviceCommand>> watchCommands() => _streamWithInitial(
    () => _lastCommands,
    _lastCommands != null,
    _commandsCtrl.stream,
  );

  @override
  Future<DeviceCommand> sendEquipmentCommand({
    required String equipmentId,
    required CommandAction action,
    required String requestedByUid,
  }) async {
    final res = await _http.post(
      _homeUri('commands'),
      headers: _headers,
      body: jsonEncode({
        'equipmentId': equipmentId,
        'action': action.name,
        'requestedBy': requestedByUid,
        'ttlMs': AppConstants.defaultCommandTtlMs,
      }),
    );
    _ensureOk(res, 'enviar el comando al equipo');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    return DeviceCommand.fromMap((body['id'] ?? '').toString(), body);
  }

  @override
  Future<List<NetworkMetrics>> fetchNetworkHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final res = await _http.get(
      _homeUri('telemetry/history/network', {
        'startMs': startUtc.millisecondsSinceEpoch.toString(),
        'endMs': endUtc.millisecondsSinceEpoch.toString(),
        'limit': AppConstants.historyPageLimit.toString(),
      }),
      headers: _headers,
    );
    _ensureOk(res, 'consultar historial de red');
    final raw = jsonDecode(res.body);
    if (raw is! List) return const <NetworkMetrics>[];
    return raw.map(NetworkMetrics.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<EnergyMeasurement>> fetchEnergyHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final res = await _http.get(
      _homeUri('telemetry/history/energy', {
        'startMs': startUtc.millisecondsSinceEpoch.toString(),
        'endMs': endUtc.millisecondsSinceEpoch.toString(),
        'limit': AppConstants.historyPageLimit.toString(),
      }),
      headers: _headers,
    );
    _ensureOk(res, 'consultar historial energético');
    final raw = jsonDecode(res.body);
    if (raw is! List) return const <EnergyMeasurement>[];
    return raw.map(EnergyMeasurement.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<EnvironmentMeasurement>> fetchEnvironmentHistory({
    required DateTime startUtc,
    required DateTime endUtc,
  }) async {
    final res = await _http.get(
      _homeUri('telemetry/history/environment', {
        'startMs': startUtc.millisecondsSinceEpoch.toString(),
        'endMs': endUtc.millisecondsSinceEpoch.toString(),
        'limit': AppConstants.historyPageLimit.toString(),
      }),
      headers: _headers,
    );
    _ensureOk(res, 'consultar historial ambiental');
    final raw = jsonDecode(res.body);
    if (raw is! List) return const <EnvironmentMeasurement>[];
    return raw.map(EnvironmentMeasurement.fromMap).toList()
      ..sort((a, b) => a.timestampUtc.compareTo(b.timestampUtc));
  }

  @override
  Future<List<SystemEvent>> fetchEvents({
    required DateTime startUtc,
    required DateTime endUtc,
    String? category,
  }) async {
    final query = <String, String>{
      'startMs': startUtc.millisecondsSinceEpoch.toString(),
      'endMs': endUtc.millisecondsSinceEpoch.toString(),
      'limit': AppConstants.historyPageLimit.toString(),
    };
    if (category != null && category.isNotEmpty) {
      query['category'] = category;
    }
    final res = await _http.get(
      _homeUri('events', query),
      headers: _headers,
    );
    _ensureOk(res, 'consultar historial de eventos');
    final raw = jsonDecode(res.body);
    if (raw is! List) return const <SystemEvent>[];
    return raw
        .whereType<Map>()
        .map((m) => SystemEvent.fromMap((m['id'] ?? '').toString(), m))
        .toList()
      ..sort((a, b) => b.timestampUtc.compareTo(a.timestampUtc));
  }

  void dispose() {
    _disposed = true;
    _reconnectTimer?.cancel();
    _pingTimer?.cancel();
    _wsSub?.cancel();
    _channel?.sink.close();
    _configCtrl.close();
    _nodesCtrl.close();
    _devicesCtrl.close();
    _equipmentCtrl.close();
    _networkCtrl.close();
    _energyCtrl.close();
    _environmentCtrl.close();
    _alertsCtrl.close();
    _commandsCtrl.close();
    if (_ownsHttpClient) {
      _http.close();
    }
  }
}
