import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class MoreMenuScreen extends StatelessWidget {
  const MoreMenuScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final items =
        <({String title, String subtitle, IconData icon, String route})>[
          (
            title: 'Control de equipos',
            subtitle: 'Encender o apagar relés virtuales con confirmación',
            icon: Icons.power_settings_new,
            route: '/more/control',
          ),
          (
            title: 'Monitoreo de red',
            subtitle: 'Latencia, pérdida de paquetes y recomendaciones',
            icon: Icons.wifi,
            route: '/more/network',
          ),
          (
            title: 'Ambiente del hogar',
            subtitle: 'Temperatura y humedad del sensor virtual DHT22',
            icon: Icons.thermostat_outlined,
            route: '/more/environment',
          ),
          (
            title: 'Historial de actividad',
            subtitle: 'Eventos, alertas y comandos filtrables por fecha',
            icon: Icons.history,
            route: '/more/history',
          ),
          (
            title: 'Configuración',
            subtitle: 'Estado de Firebase, nodos, umbrales y tema',
            icon: Icons.settings_outlined,
            route: '/more/settings',
          ),
        ];

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Más módulos',
        subtitle: 'Herramientas adicionales de HomeIT Care',
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(AppTheme.pageMargin),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(height: AppTheme.cardGap),
        itemBuilder: (context, index) {
          final item = items[index];
          return Card(
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 8,
              ),
              leading: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppTheme.infoSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(item.icon, color: AppTheme.primary),
              ),
              title: Text(
                item.title,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              subtitle: Text(item.subtitle),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.go(item.route),
            ),
          );
        },
      ),
    );
  }
}
