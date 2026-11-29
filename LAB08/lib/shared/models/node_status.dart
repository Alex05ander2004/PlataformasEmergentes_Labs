import 'package:care/shared/models/model_parsers.dart';

class NodeStatus {
  const NodeStatus({
    required this.nodeId,
    required this.online,
    required this.version,
    required this.lastHeartbeatAtUtc,
    required this.lastError,
  });

  final String nodeId;
  final bool online;
  final String version;
  final DateTime lastHeartbeatAtUtc;
  final String lastError;

  bool isStale(DateTime nowUtc, {int timeoutMs = 15000}) {
    return nowUtc.difference(lastHeartbeatAtUtc).inMilliseconds > timeoutMs;
  }

  bool isEffectivelyOnline(DateTime nowUtc, {int timeoutMs = 15000}) {
    return online && !isStale(nowUtc, timeoutMs: timeoutMs);
  }

  factory NodeStatus.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'NodeStatus($id)');
    return NodeStatus(
      nodeId: ModelParsers.optionalString(map, 'nodeId', fallback: id),
      online: ModelParsers.requireBool(map, 'online', 'NodeStatus($id)'),
      version: ModelParsers.requireString(map, 'version', 'NodeStatus($id)'),
      lastHeartbeatAtUtc: ModelParsers.requireUtcDateTime(
        map,
        'lastHeartbeatAt',
        'NodeStatus($id)',
      ),
      lastError: ModelParsers.optionalString(map, 'lastError'),
    );
  }
}
