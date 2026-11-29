import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum EquipmentPowerState {
  on('Encendido'),
  off('Apagado'),
  unknown('Desconocido');

  const EquipmentPowerState(this.label);
  final String label;

  static EquipmentPowerState fromWire(String raw) {
    return EquipmentPowerState.values.firstWhere(
      (s) => s.name == raw,
      orElse: () =>
          throw DataValidationException('Estado de equipo inválido: $raw'),
    );
  }
}

class Equipment {
  const Equipment({
    required this.id,
    required this.name,
    required this.category,
    required this.confirmedState,
    required this.requestedState,
    required this.critical,
    required this.voltageV,
    required this.currentA,
    required this.powerW,
    required this.energyKwh,
    required this.lastCommandId,
    required this.updatedAtUtc,
  });

  final String id;
  final String name;
  final String category;
  final EquipmentPowerState confirmedState;
  final EquipmentPowerState requestedState;
  final bool critical;
  final double voltageV;
  final double currentA;
  final double powerW;
  final double energyKwh;
  final String lastCommandId;
  final DateTime updatedAtUtc;

  bool get hasStateMismatch => confirmedState != requestedState;

  factory Equipment.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'Equipment($id)');
    return Equipment(
      id: ModelParsers.optionalString(map, 'id', fallback: id),
      name: ModelParsers.requireString(map, 'name', 'Equipment($id)'),
      category: ModelParsers.optionalString(map, 'category', fallback: 'otros'),
      confirmedState: EquipmentPowerState.fromWire(
        ModelParsers.requireString(map, 'confirmedState', 'Equipment($id)'),
      ),
      requestedState: EquipmentPowerState.fromWire(
        ModelParsers.requireString(map, 'requestedState', 'Equipment($id)'),
      ),
      critical: ModelParsers.requireBool(map, 'critical', 'Equipment($id)'),
      voltageV: ModelParsers.requireDouble(map, 'voltageV', 'Equipment($id)'),
      currentA: ModelParsers.requireDouble(map, 'currentA', 'Equipment($id)'),
      powerW: ModelParsers.requireDouble(map, 'powerW', 'Equipment($id)'),
      energyKwh: ModelParsers.requireDouble(map, 'energyKwh', 'Equipment($id)'),
      lastCommandId: ModelParsers.optionalString(map, 'lastCommandId'),
      updatedAtUtc: ModelParsers.requireUtcDateTime(
        map,
        'updatedAt',
        'Equipment($id)',
      ),
    );
  }
}
