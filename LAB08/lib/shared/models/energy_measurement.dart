import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

class EquipmentEnergySnapshot {
  const EquipmentEnergySnapshot({
    required this.equipmentId,
    required this.currentA,
    required this.powerW,
    required this.energyKwh,
    required this.relayOn,
  });

  final String equipmentId;
  final double currentA;
  final double powerW;
  final double energyKwh;
  final bool relayOn;

  factory EquipmentEnergySnapshot.fromMap(String equipmentId, Object? raw) {
    final map = ModelParsers.asMap(
      raw,
      'EquipmentEnergySnapshot($equipmentId)',
    );
    return EquipmentEnergySnapshot(
      equipmentId: equipmentId,
      currentA: ModelParsers.requireDouble(
        map,
        'currentA',
        'EquipmentEnergySnapshot($equipmentId)',
      ),
      powerW: ModelParsers.requireDouble(
        map,
        'powerW',
        'EquipmentEnergySnapshot($equipmentId)',
      ),
      energyKwh: ModelParsers.requireDouble(
        map,
        'energyKwh',
        'EquipmentEnergySnapshot($equipmentId)',
      ),
      relayOn: ModelParsers.requireBool(
        map,
        'relayOn',
        'EquipmentEnergySnapshot($equipmentId)',
      ),
    );
  }
}

class EnergyMeasurement {
  const EnergyMeasurement({
    required this.voltageV,
    required this.totalCurrentA,
    required this.totalPowerW,
    required this.totalEnergyKwh,
    required this.powerOutage,
    required this.simulated,
    required this.timestampUtc,
    required this.perEquipment,
  });

  final double voltageV;
  final double totalCurrentA;
  final double totalPowerW;
  final double totalEnergyKwh;
  final bool powerOutage;
  final bool simulated;
  final DateTime timestampUtc;
  final Map<String, EquipmentEnergySnapshot> perEquipment;

  factory EnergyMeasurement.fromMap(Object? raw) {
    final map = ModelParsers.asMap(raw, 'EnergyMeasurement');
    final voltage = ModelParsers.requireDouble(
      map,
      'voltageV',
      'EnergyMeasurement',
    );
    final totalPower = ModelParsers.requireDouble(
      map,
      'totalPowerW',
      'EnergyMeasurement',
    );
    if (voltage < 0 || voltage > 300 || totalPower < 0) {
      throw const DataValidationException(
        'Medición energética fuera de rango.',
      );
    }

    final parsedEq = <String, EquipmentEnergySnapshot>{};
    final rawEq = map['perEquipment'];
    if (rawEq is Map) {
      for (final entry in rawEq.entries) {
        final key = entry.key.toString();
        parsedEq[key] = EquipmentEnergySnapshot.fromMap(key, entry.value);
      }
    }

    return EnergyMeasurement(
      voltageV: voltage,
      totalCurrentA: ModelParsers.requireDouble(
        map,
        'totalCurrentA',
        'EnergyMeasurement',
      ),
      totalPowerW: totalPower,
      totalEnergyKwh: ModelParsers.requireDouble(
        map,
        'totalEnergyKwh',
        'EnergyMeasurement',
      ),
      powerOutage: ModelParsers.requireBool(
        map,
        'powerOutage',
        'EnergyMeasurement',
      ),
      simulated: map['simulated'] is bool ? map['simulated'] as bool : true,
      timestampUtc: ModelParsers.requireUtcDateTime(
        map,
        'timestamp',
        'EnergyMeasurement',
      ),
      perEquipment: parsedEq,
    );
  }
}
