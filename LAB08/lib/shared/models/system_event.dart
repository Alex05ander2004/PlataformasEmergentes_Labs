import 'package:care/shared/models/model_parsers.dart';

class SystemEvent {
  const SystemEvent({
    required this.id,
    required this.category,
    required this.title,
    required this.description,
    required this.source,
    required this.timestampUtc,
  });

  final String id;
  final String category;
  final String title;
  final String description;
  final String source;
  final DateTime timestampUtc;

  factory SystemEvent.fromMap(String id, Object? raw) {
    final map = ModelParsers.asMap(raw, 'SystemEvent($id)');
    return SystemEvent(
      id: ModelParsers.optionalString(map, 'id', fallback: id),
      category: ModelParsers.requireString(map, 'category', 'SystemEvent($id)'),
      title: ModelParsers.requireString(map, 'title', 'SystemEvent($id)'),
      description: ModelParsers.requireString(
        map,
        'description',
        'SystemEvent($id)',
      ),
      source: ModelParsers.requireString(map, 'source', 'SystemEvent($id)'),
      timestampUtc: ModelParsers.requireUtcDateTime(
        map,
        'timestamp',
        'SystemEvent($id)',
      ),
    );
  }
}
