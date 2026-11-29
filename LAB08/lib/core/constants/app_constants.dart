/// Centralized Firebase paths, defaults, and Spanish recommendations.
class AppConstants {
  AppConstants._();

  static const String homeId = 'home_demo';
  static const String basePath = 'homeit/homes/$homeId';

  static const String membersPath = '$basePath/members';
  static const String configurationPath = '$basePath/configuration';
  static const String nodesPath = '$basePath/nodes';
  static const String devicesPath = '$basePath/devices';
  static const String equipmentPath = '$basePath/equipment';
  static const String currentTelemetryPath = '$basePath/telemetry/current';
  static const String historyTelemetryPath = '$basePath/telemetry/history';
  static const String alertsPath = '$basePath/alerts';
  static const String commandsPath = '$basePath/commands';
  static const String pendingCommandsPath = '$basePath/pendingCommands';
  static const String eventsPath = '$basePath/events';

  static const int defaultCommandTtlMs = 30000;
  static const int defaultNodeOfflineTimeoutMs = 15000;
  static const int historyPageLimit = 100;

  static const String simulationDisclaimer =
      'Prototipo simulado: los dispositivos, métricas de red, valores eléctricos y lecturas ambientales provienen de nodos virtuales en Wokwi.';

  static String recommendationForAlertType(String type) {
    switch (type) {
      case 'unknown_device':
        return 'Revisa el dispositivo en la pestaña Dispositivos. Si no pertenece a tu hogar, cambia la contraseña del Wi-Fi.';
      case 'network_slow':
        return 'Reinicia el router durante 30 segundos y verifica si hay descargas pesadas activas.';
      case 'network_loss':
        return 'Acerca los equipos al router o revisa que el cable de red esté bien conectado.';
      case 'environment_abnormal':
        return 'Ventila la habitación y evita exponer el router o computadora a calor o humedad excesiva.';
      case 'high_consumption':
        return 'Apaga los equipos que no estés utilizando desde el módulo de Control.';
      case 'power_outage':
        return 'Verifica el interruptor general del hogar y protege los equipos sensibles mientras vuelve el servicio.';
      case 'power_restored':
        return 'Suministro restablecido. Confirma que el router y la refrigeradora estén operando con normalidad.';
      case 'node_offline':
        return 'Verifica la simulación en Wokwi y la conexión a Internet del nodo correspondiente.';
      default:
        return 'Revisa el estado del equipo y consulta el historial para más detalles.';
    }
  }
}
