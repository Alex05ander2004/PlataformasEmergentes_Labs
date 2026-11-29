import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/energy_chart.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/metric_card.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/energy_measurement.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

final _energyHistoryProvider = FutureProvider<List<EnergyMeasurement>>((
  ref,
) async {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return const <EnergyMeasurement>[];
  final now = DateTime.now().toUtc();
  return repo.fetchEnergyHistory(
    startUtc: now.subtract(const Duration(hours: 24)),
    endUtc: now,
  );
});

class EnergyScreen extends ConsumerWidget {
  const EnergyScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final energyAsync = ref.watch(currentEnergyProvider);
    final equipmentAsync = ref.watch(equipmentProvider);
    final historyAsync = ref.watch(_energyHistoryProvider);
    final config = ref.watch(configurationProvider).value;
    final powerWarningW = config?.powerWarningW ?? 1500.0;
    final timeoutMs =
        config?.nodeOfflineTimeoutMs ??
        AppConstants.defaultNodeOfflineTimeoutMs;

    return Scaffold(
      appBar: HomeITAppBar(
        title: 'Energía',
        subtitle: 'Mediciones eléctricas simuladas por equipo',
        actions: [
          TextButton.icon(
            onPressed: () => context.push('/more/control'),
            icon: const Icon(Icons.power_settings_new),
            label: const Text('Control'),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(_energyHistoryProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(AppTheme.pageMargin),
          children: [
            const FirebaseConfigBanner(),
            const SimulationNoticeBanner(),
            const SizedBox(height: 16),
            energyAsync.when(
              loading: () => const LoadingState(
                message: 'Leyendo telemetría energética...',
              ),
              error: (err, _) => ErrorState(
                message: err.toString(),
                onRetry: () => ref.invalidate(currentEnergyProvider),
              ),
              data: (energy) {
                if (energy == null) {
                  return const EmptyState(
                    title: 'Sin lecturas energéticas',
                    message: 'Inicia el Nodo Energético en Wokwi para visualizar voltaje y consumo.',
                    icon: Icons.bolt_outlined,
                  );
                }

                final isStale = DateFormatters.isStale(
                  energy.timestampUtc,
                  timeoutMs: timeoutMs,
                );
                final isOverThreshold = energy.totalPowerW >= powerWarningW;

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (energy.powerOutage)
                      Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(bottom: 14),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppTheme.criticalSoft,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppTheme.critical),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.flash_off,
                              color: AppTheme.critical,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Interrupción eléctrica simulada detectada. ${AppConstants.recommendationForAlertType('power_outage')}',
                                style: Theme.of(context).textTheme.bodyLarge
                                    ?.copyWith(
                                      color: AppTheme.critical,
                                      fontWeight: FontWeight.w600,
                                    ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    Row(
                      children: [
                        Expanded(
                          child: MetricCard(
                            title: 'Voltaje',
                            value: '${energy.voltageV.toStringAsFixed(1)} V',
                            icon: Icons.electric_meter_outlined,
                            accentColor: AppTheme.primary,
                            trailing: isStale
                                ? const StatusIndicator(
                                    label: 'Sin actualizar',
                                    level: SemanticStatusLevel.offline,
                                    compact: true,
                                  )
                                : null,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: MetricCard(
                            title: 'Corriente total',
                            value:
                                '${energy.totalCurrentA.toStringAsFixed(2)} A',
                            icon: Icons.electrical_services,
                            accentColor: AppTheme.secondary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: MetricCard(
                            title: 'Potencia total',
                            value: '${energy.totalPowerW.toStringAsFixed(0)} W',
                            icon: Icons.bolt,
                            accentColor: isOverThreshold
                                ? AppTheme.warning
                                : AppTheme.success,
                            subtitle: isOverThreshold
                                ? 'Supera umbral (${powerWarningW.toInt()} W)'
                                : 'Dentro del umbral normal',
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: MetricCard(
                            title: 'Consumo acumulado',
                            value:
                                '${energy.totalEnergyKwh.toStringAsFixed(3)} kWh',
                            icon: Icons.energy_savings_leaf_outlined,
                            accentColor: AppTheme.primary,
                            subtitle: DateFormatters.syncStatusLabel(
                              energy.timestampUtc,
                              timeoutMs: timeoutMs,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 24),
            SectionHeader(
              title: 'Consumo por equipo',
              actionLabel: 'Ir a Control',
              onAction: () => context.push('/more/control'),
            ),
            const SizedBox(height: 10),
            equipmentAsync.when(
              loading: () => const LoadingState(message: 'Cargando equipos...'),
              error: (err, _) => ErrorState(message: err.toString()),
              data: (items) {
                if (items.isEmpty) {
                  return const EmptyState(
                    title: 'Sin equipos registrados',
                    message: 'Los equipos virtuales aparecerán cuando el nodo envíe datos.',
                  );
                }
                return Column(
                  children: items.map((eq) {
                    final highPower = eq.powerW >= (powerWarningW / 2);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Card(
                        child: Padding(
                          padding: const EdgeInsets.all(AppTheme.cardPadding),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      eq.name,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium,
                                    ),
                                  ),
                                  StatusIndicator(
                                    label: eq.confirmedState.label,
                                    level: eq.confirmedState.name == 'on'
                                        ? SemanticStatusLevel.ok
                                        : SemanticStatusLevel.offline,
                                    compact: true,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 16,
                                runSpacing: 6,
                                children: [
                                  Text('${eq.voltageV.toStringAsFixed(1)} V'),
                                  Text('${eq.currentA.toStringAsFixed(2)} A'),
                                  Text(
                                    '${eq.powerW.toStringAsFixed(0)} W',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      color: highPower
                                          ? AppTheme.warning
                                          : AppTheme.textPrimary,
                                    ),
                                  ),
                                  Text(
                                    '${eq.energyKwh.toStringAsFixed(3)} kWh',
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
            const SizedBox(height: 24),
            const SectionHeader(title: 'Evolución de potencia (24 h)'),
            const SizedBox(height: 10),
            historyAsync.when(
              loading: () => const LoadingState(
                message: 'Cargando historial energético...',
              ),
              error: (err, _) => ErrorState(message: err.toString()),
              data: (items) {
                final points = items
                    .map(
                      (m) => EnergyChartPoint(
                        label: DateFormatters.toLocalTime(m.timestampUtc)
                            .substring(0, 5),
                        value: m.totalPowerW,
                      ),
                    )
                    .toList();
                return EnergyChart(
                  points: points,
                  unit: 'W',
                  color: AppTheme.secondary,
                  emptyMessage: 'Aún no hay historial de potencia registrado.',
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
