import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum CommandAction {
  on('Encender'),
  off('Apagar');

  const CommandAction(this.label);
  final String label;

  static CommandAction fromWire(String raw) {
    return CommandAction.values.firstWhere(
      (a) => a.name == raw,
      orElse: () =>
          throw DataValidationException('Acción de comando inválida: $raw'),
    );
  }
}

enum CommandStatus {
  pending('Pendiente'),
  executed('Ejecutado'),
  rejected('Rechazado'),
  expired('Expirado');

  const CommandStatus(this.label);
  final String label;

  static CommandStatus fromWire(String raw) {
    return CommandStatus.values.firstWhere(
      (s) => s.name == raw,
      orElse: () =>
          throw DataValidationException('Estado de comando inválido: $raw'),
    );
  }
}

class DeviceCommand {
  const DeviceCommand({
    required this.id,
    required this.equipmentId,
    required this.action,
    required this.requestedBy,
    required this.createdAtUtc,
    required this.expiresAtUtc,
    required this.status,
    this.executedAtUtc,
    this.reason,
  });

  final String id;
  final String equipmentId;
  final CommandAction action;
  final String requestedBy;
  final DateTime createdAtUtc;
  final DateTime expiresAtUtc;
  final CommandStatus status;
  final DateTime? executedAtUtc;
  final String? reason;

  factory DeviceCommand.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'DeviceCommand($id)');
    return DeviceCommand(
      id: ModelParsers.optionalString(map, 'id', fallback: id),
      equipmentId: ModelParsers.requireString(
        map,
        'equipmentId',
        'DeviceCommand($id)',
      ),
      action: CommandAction.fromWire(
        ModelParsers.requireString(map, 'action', 'DeviceCommand($id)'),
      ),
      requestedBy: ModelParsers.requireString(
        map,
        'requestedBy',
        'DeviceCommand($id)',
      ),
      createdAtUtc: ModelParsers.requireUtcDateTime(
        map,
        'createdAt',
        'DeviceCommand($id)',
      ),
      expiresAtUtc: ModelParsers.requireUtcDateTime(
        map,
        'expiresAt',
        'DeviceCommand($id)',
      ),
      status: CommandStatus.fromWire(
        ModelParsers.requireString(map, 'status', 'DeviceCommand($id)'),
      ),
      executedAtUtc: ModelParsers.optionalUtcDateTime(map, 'executedAt'),
      reason: map['reason'] is String ? map['reason'] as String : null,
    );
  }

  Map<String, dynamic> toMap() => {
    'id': id,
    'equipmentId': equipmentId,
    'action': action.name,
    'requestedBy': requestedBy,
    'createdAt': createdAtUtc.millisecondsSinceEpoch,
    'expiresAt': expiresAtUtc.millisecondsSinceEpoch,
    'status': status.name,
    if (executedAtUtc != null)
      'executedAt': executedAtUtc!.millisecondsSinceEpoch,
    if (reason != null) 'reason': reason,
  };
}
