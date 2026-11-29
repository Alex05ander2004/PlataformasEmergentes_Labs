import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum DeviceCategory {
  celular('Celular'),
  computadora('Computadora'),
  laptop('Laptop'),
  televisor('Televisor'),
  consola('Consola'),
  router('Router'),
  otros('Otros');

  const DeviceCategory(this.label);
  final String label;

  static DeviceCategory fromWire(String raw) {
    return DeviceCategory.values.firstWhere(
      (c) => c.name == raw,
      orElse: () => throw DataValidationException(
        'Categoría de dispositivo desconocida: $raw',
      ),
    );
  }
}

enum DeviceRecognitionStatus {
  known('Conocido'),
  unknown('Desconocido');

  const DeviceRecognitionStatus(this.label);
  final String label;

  static DeviceRecognitionStatus fromWire(String raw) {
    return DeviceRecognitionStatus.values.firstWhere(
      (s) => s.name == raw,
      orElse: () => throw DataValidationException(
        'Estado de reconocimiento inválido: $raw',
      ),
    );
  }
}

class HomeDevice {
  const HomeDevice({
    required this.id,
    required this.internalId,
    required this.name,
    required this.ip,
    required this.mac,
    required this.category,
    required this.recognitionStatus,
    required this.isOnline,
    required this.isNew,
    required this.firstSeenAtUtc,
    required this.lastSeenAtUtc,
  });

  final String id;
  final String internalId;
  final String name;
  final String ip;
  final String mac;
  final DeviceCategory category;
  final DeviceRecognitionStatus recognitionStatus;
  final bool isOnline;
  final bool isNew;
  final DateTime firstSeenAtUtc;
  final DateTime lastSeenAtUtc;

  bool get isKnown => recognitionStatus == DeviceRecognitionStatus.known;

  factory HomeDevice.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'HomeDevice($id)');
    return HomeDevice(
      id: ModelParsers.optionalString(map, 'id', fallback: id),
      internalId: ModelParsers.requireString(
        map,
        'internalId',
        'HomeDevice($id)',
      ),
      name: ModelParsers.requireString(map, 'name', 'HomeDevice($id)'),
      ip: ModelParsers.requireString(map, 'ip', 'HomeDevice($id)'),
      mac: ModelParsers.requireString(map, 'mac', 'HomeDevice($id)'),
      category: DeviceCategory.fromWire(
        ModelParsers.requireString(map, 'category', 'HomeDevice($id)'),
      ),
      recognitionStatus: DeviceRecognitionStatus.fromWire(
        ModelParsers.requireString(map, 'recognitionStatus', 'HomeDevice($id)'),
      ),
      isOnline: ModelParsers.requireBool(map, 'isOnline', 'HomeDevice($id)'),
      isNew: map['isNew'] is bool ? map['isNew'] as bool : false,
      firstSeenAtUtc:
          ModelParsers.optionalUtcDateTime(map, 'firstSeenAt') ??
          DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
      lastSeenAtUtc:
          ModelParsers.optionalUtcDateTime(map, 'lastSeenAt') ??
          DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
    );
  }

  Map<String, dynamic> toMap() => {
    'id': id,
    'internalId': internalId,
    'name': name,
    'ip': ip,
    'mac': mac,
    'category': category.name,
    'recognitionStatus': recognitionStatus.name,
    'isOnline': isOnline,
    'isNew': isNew,
    'firstSeenAt': firstSeenAtUtc.millisecondsSinceEpoch,
    'lastSeenAt': lastSeenAtUtc.millisecondsSinceEpoch,
  };

  HomeDevice copyWith({
    String? name,
    DeviceCategory? category,
    DeviceRecognitionStatus? recognitionStatus,
    bool? isOnline,
    bool? isNew,
    DateTime? lastSeenAtUtc,
  }) {
    return HomeDevice(
      id: id,
      internalId: internalId,
      name: name ?? this.name,
      ip: ip,
      mac: mac,
      category: category ?? this.category,
      recognitionStatus: recognitionStatus ?? this.recognitionStatus,
      isOnline: isOnline ?? this.isOnline,
      isNew: isNew ?? this.isNew,
      firstSeenAtUtc: firstSeenAtUtc,
      lastSeenAtUtc: lastSeenAtUtc ?? this.lastSeenAtUtc,
    );
  }
}
