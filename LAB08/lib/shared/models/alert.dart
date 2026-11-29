import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/errors/app_exception.dart';
import 'package:care/shared/models/model_parsers.dart';

enum AlertPriority {
  info('Informativa'),
  warning('Advertencia'),
  critical('Crítica');

  const AlertPriority(this.label);
  final String label;

  static AlertPriority fromWire(String raw) {
    return AlertPriority.values.firstWhere(
      (p) => p.name == raw,
      orElse: () =>
          throw DataValidationException('Prioridad de alerta inválida: $raw'),
    );
  }
}

enum AlertStatus {
  newAlert('Nueva', 'new'),
  reviewed('Revisada', 'reviewed'),
  resolved('Resuelta', 'resolved');

  const AlertStatus(this.label, this.wireValue);
  final String label;
  final String wireValue;

  static AlertStatus fromWire(String raw) {
    return AlertStatus.values.firstWhere(
      (s) => s.wireValue == raw,
      orElse: () =>
          throw DataValidationException('Estado de alerta inválido: $raw'),
    );
  }
}

class Alert {
  const Alert({
    required this.id,
    required this.type,
    required this.priority,
    required this.source,
    required this.equipmentId,
    required this.title,
    required this.description,
    required this.recommendation,
    required this.status,
    required this.createdAtUtc,
    required this.updatedAtUtc,
  });

  final String id;
  final String type;
  final AlertPriority priority;
  final String source;
  final String equipmentId;
  final String title;
  final String description;
  final String recommendation;
  final AlertStatus status;
  final DateTime createdAtUtc;
  final DateTime updatedAtUtc;

  bool get isPending => status == AlertStatus.newAlert;

  factory Alert.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'Alert($id)');
    final type = ModelParsers.requireString(map, 'type', 'Alert($id)');
    final rawRecommendation = ModelParsers.optionalString(
      map,
      'recommendation',
    );
    return Alert(
      id: ModelParsers.optionalString(map, 'id', fallback: id),
      type: type,
      priority: AlertPriority.fromWire(
        ModelParsers.requireString(map, 'priority', 'Alert($id)'),
      ),
      source: ModelParsers.requireString(map, 'source', 'Alert($id)'),
      equipmentId: ModelParsers.optionalString(
        map,
        'equipmentId',
        fallback: 'home',
      ),
      title: ModelParsers.optionalString(
        map,
        'title',
        fallback: 'Alerta del sistema',
      ),
      description: ModelParsers.requireString(map, 'description', 'Alert($id)'),
      recommendation: rawRecommendation.isNotEmpty
          ? rawRecommendation
          : AppConstants.recommendationForAlertType(type),
      status: AlertStatus.fromWire(
        ModelParsers.requireString(map, 'status', 'Alert($id)'),
      ),
      createdAtUtc: ModelParsers.requireUtcDateTime(
        map,
        'createdAt',
        'Alert($id)',
      ),
      updatedAtUtc:
          ModelParsers.optionalUtcDateTime(map, 'updatedAt') ??
          ModelParsers.requireUtcDateTime(map, 'createdAt', 'Alert($id)'),
    );
  }
}
