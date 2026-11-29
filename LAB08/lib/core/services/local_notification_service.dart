import 'package:care/shared/models/alert.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Local notifications shown while the app is active (Plan Spark: no FCM backend).
class LocalNotificationService {
  LocalNotificationService();

  final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();
  bool _initialized = false;
  final Set<String> _notifiedAlertIds = <String>{};

  Future<void> initialize() async {
    if (_initialized) return;
    const androidSettings = AndroidInitializationSettings(
      '@mipmap/ic_launcher',
    );
    const settings = InitializationSettings(android: androidSettings);
    try {
      await _plugin.initialize(settings);
      _initialized = true;
    } catch (_) {
      // Ignored in headless / unit test environments without Android plugin binding.
    }
  }

  Future<void> notifyIfCriticalOrWarning(Alert alert) async {
    if (!alert.isPending) return;
    if (alert.priority == AlertPriority.info) return;
    if (_notifiedAlertIds.contains(
      '${alert.id}_${alert.updatedAtUtc.millisecondsSinceEpoch}',
    )) {
      return;
    }
    _notifiedAlertIds.add(
      '${alert.id}_${alert.updatedAtUtc.millisecondsSinceEpoch}',
    );
    if (!_initialized) return;

    const androidDetails = AndroidNotificationDetails(
      'homeit_alerts_channel',
      'Alertas HomeIT Care',
      channelDescription:
          'Notificaciones locales de prioridad advertencia o crítica.',
      importance: Importance.high,
      priority: Priority.high,
    );
    const details = NotificationDetails(android: androidDetails);

    try {
      await _plugin.show(
        alert.id.hashCode & 0x7fffffff,
        '${alert.priority.label}: ${alert.title}',
        alert.description,
        details,
      );
    } catch (_) {
      // Safe fallback when notification permissions are denied or unavailable.
    }
  }
}
