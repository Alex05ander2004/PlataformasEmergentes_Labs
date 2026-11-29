import 'package:intl/intl.dart';

/// Date and time helpers: Firebase stores UTC; UI displays local time.
class DateFormatters {
  DateFormatters._();

  static final DateFormat _shortTime = DateFormat('HH:mm:ss');
  static final DateFormat _dateTime = DateFormat('dd/MM/yyyy HH:mm');
  static final DateFormat _dayMonthTime = DateFormat('dd/MM HH:mm');

  static String toLocalTime(DateTime utc) {
    return _shortTime.format(utc.toLocal());
  }

  static String toLocalDateTime(DateTime utc) {
    return _dateTime.format(utc.toLocal());
  }

  static String toLocalShortDateTime(DateTime utc) {
    return _dayMonthTime.format(utc.toLocal());
  }

  static bool isStale(
    DateTime? lastUpdateUtc, {
    int timeoutMs = 15000,
    DateTime? nowUtc,
  }) {
    if (lastUpdateUtc == null) return true;
    final ref = nowUtc ?? DateTime.now().toUtc();
    return ref.difference(lastUpdateUtc).inMilliseconds > timeoutMs;
  }

  static String syncStatusLabel(
    DateTime? lastUpdateUtc, {
    int timeoutMs = 15000,
    DateTime? nowUtc,
  }) {
    if (lastUpdateUtc == null) {
      return 'Sin lecturas registradas';
    }
    final localStr = toLocalTime(lastUpdateUtc);
    if (isStale(lastUpdateUtc, timeoutMs: timeoutMs, nowUtc: nowUtc)) {
      return 'Sin actualizar (última lectura: $localStr)';
    }
    return 'Actualizado a las $localStr';
  }
}
