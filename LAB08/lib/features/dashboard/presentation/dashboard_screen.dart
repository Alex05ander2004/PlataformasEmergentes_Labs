import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/environment_card.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/metric_card.dart';
import 'package:care/core/widgets/network_status_card.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final nodesAsync = ref.watch(nodesProvider);
    final devicesAsync = ref.watch(devicesProvider);
    final networkAsync = ref.watch(currentNetworkProvider);
    final energyAsync = ref.watch(currentEnergyProvider);
    final envAsync = ref.watch(currentEnvironmentProvider);
    final pendingAlerts = ref.watch(pendingAlertsCountProvider);
    final config = ref.watch(configurationProvider).value;
    final timeoutMs =
        config?.nodeOfflineTimeoutMs ??
        AppConstants.defaultNodeOfflineTimeoutMs;
    final nowUtc = DateTime.now().toUtc();

    return Scaffold(
      appBar: HomeITAppBar(
        title: config?.homeName ?? 'HomeIT Care',
        subtitle: 'Resumen de infraestructura doméstica simulada',
        actions: [
          IconButton(
            tooltip: 'Configuración',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => context.go('/more/settings'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.pageMargin),
        children: [
          const FirebaseConfigBanner(),
          const SimulationNoticeBanner(),
          const SizedBox(height: 16),

          // Nodes status row
          nodesAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (_, _) => const SizedBox.shrink(),
            data: (nodes) {
              if (nodes.isEmpty) return const SizedBox.shrink();
              return Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: nodes.map((node) {
                    final online = node.isEffectivelyOnline(
                      nowUtc,
                      timeoutMs: timeoutMs,
                    );
                    return StatusIndicator(
                      label:
                          '${node.nodeId}: ${online ? "En línea" : "Sin señal"}',
                      level: online
                          ? SemanticStatusLevel.ok
                          : SemanticStatusLevel.offline,
                      compact: true,
                    );
                  }).toList(),
                ),
              );
            },
          ),

          // Summary grid: Devices & Alerts
          Row(
            children: [
              Expanded(
                child: MetricCard(
                  title: 'Dispositivos',
                  value: devicesAsync.maybeWhen(
                    data: (list) => '${list.length}',
                    orElse: () => '--',
                  ),
                  icon: Icons.devices_other,
                  accentColor: AppTheme.primary,
                  subtitle: devicesAsync.maybeWhen(
                    data: (list) {
                      final unknown = list.where((d) => !d.isKnown).length;
                      return unknown > 0
                          ? '$unknown desconocido(s)'
                          : 'Todos conocidos';
                    },
                    orElse: () => 'Sin datos',
                  ),
                  onTap: () => context.go('/devices'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: MetricCard(
                  title: 'Alertas nuevas',
                  value: '$pendingAlerts',
                  icon: Icons.notifications_active_outlined,
                  accentColor: pendingAlerts > 0
                      ? AppTheme.critical
                      : AppTheme.success,
                  subtitle: pendingAlerts > 0
                      ? 'Requieren revisión'
                      : 'Todo en orden',
                  onTap: () => context.go('/alerts'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Energy summary card
          energyAsync.when(
            loading: () => const LoadingState(message: 'Cargando energía...'),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (energy) {
              if (energy == null) {
                return MetricCard(
                  title: 'Consumo energético',
                  value: '-- W',
                  icon: Icons.bolt,
                  subtitle: 'Sin lecturas del nodo energético',
                  onTap: () => context.go('/energy'),
                );
              }
              final isStale = DateFormatters.isStale(
                energy.timestampUtc,
                timeoutMs: timeoutMs,
              );
              return MetricCard(
                title: energy.powerOutage
                    ? 'Interrupción eléctrica'
                    : 'Consumo energético',
                value: energy.powerOutage
                    ? '0 W (Corte)'
                    : '${energy.totalPowerW.toStringAsFixed(0)} W • ${energy.voltageV.toStringAsFixed(0)} V',
                icon: energy.powerOutage ? Icons.flash_off : Icons.bolt,
                accentColor: energy.powerOutage
                    ? AppTheme.critical
                    : AppTheme.secondary,
                trailing: isStale
                    ? const StatusIndicator(
                        label: 'Sin actualizar',
                        level: SemanticStatusLevel.offline,
                        compact: true,
                      )
                    : null,
                subtitle:
                    '${energy.totalEnergyKwh.toStringAsFixed(3)} kWh • ${DateFormatters.syncStatusLabel(energy.timestampUtc, timeoutMs: timeoutMs)}',
                onTap: () => context.go('/energy'),
              );
            },
          ),
          const SizedBox(height: 14),

          // Network summary card
          networkAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (network) {
              if (network == null) {
                return MetricCard(
                  title: 'Red doméstica',
                  value: 'Sin lecturas',
                  icon: Icons.wifi_off,
                  subtitle: 'Toca para abrir monitoreo de red',
                  onTap: () => context.go('/more/network'),
                );
              }
              final isStale = DateFormatters.isStale(
                network.timestampUtc,
                timeoutMs: timeoutMs,
              );
              return NetworkStatusCard(
                metrics: network,
                isStale: isStale,
                onTap: () => context.go('/more/network'),
              );
            },
          ),
          const SizedBox(height: 14),

          // Environment summary card
          envAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (env) {
              if (env == null) {
                return MetricCard(
                  title: 'Ambiente del hogar',
                  value: '-- °C',
                  icon: Icons.thermostat_outlined,
                  subtitle: 'Toca para abrir monitoreo ambiental',
                  onTap: () => context.go('/more/environment'),
                );
              }
              final isStale = DateFormatters.isStale(
                env.timestampUtc,
                timeoutMs: timeoutMs,
              );
              return EnvironmentCard(
                measurement: env,
                isStale: isStale,
                onTap: () => context.go('/more/environment'),
              );
            },
          ),
          const SizedBox(height: 20),

          const SectionHeader(title: 'Accesos rápidos'),
          const SizedBox(height: 10),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              ActionChip(
                avatar: const Icon(Icons.power_settings_new, size: 18),
                label: const Text('Control de equipos'),
                onPressed: () => context.go('/more/control'),
              ),
              ActionChip(
                avatar: const Icon(Icons.wifi, size: 18),
                label: const Text('Red'),
                onPressed: () => context.go('/more/network'),
              ),
              ActionChip(
                avatar: const Icon(Icons.thermostat, size: 18),
                label: const Text('Ambiente'),
                onPressed: () => context.go('/more/environment'),
              ),
              ActionChip(
                avatar: const Icon(Icons.history, size: 18),
                label: const Text('Historial'),
                onPressed: () => context.go('/more/history'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
