import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/energy_chart.dart';
import 'package:care/core/widgets/environment_card.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final _environmentHistoryProvider =
    FutureProvider<List<EnvironmentMeasurement>>((ref) async {
      final repo = ref.watch(homeItRepositoryProvider);
      if (repo == null) return const <EnvironmentMeasurement>[];
      final now = DateTime.now().toUtc();
      return repo.fetchEnvironmentHistory(
        startUtc: now.subtract(const Duration(hours: 24)),
        endUtc: now,
      );
    });

class EnvironmentScreen extends ConsumerWidget {
  const EnvironmentScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final envAsync = ref.watch(currentEnvironmentProvider);
    final historyAsync = ref.watch(_environmentHistoryProvider);
    final config = ref.watch(configurationProvider).value;
    final timeoutMs =
        config?.nodeOfflineTimeoutMs ??
        AppConstants.defaultNodeOfflineTimeoutMs;

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Monitoreo ambiental',
        subtitle: 'Temperatura y humedad relativa (sensor virtual DHT22)',
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(_environmentHistoryProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(AppTheme.pageMargin),
          children: [
            const FirebaseConfigBanner(),
            const SimulationNoticeBanner(),
            const SizedBox(height: 16),
            envAsync.when(
              loading: () =>
                  const LoadingState(message: 'Leyendo sensor DHT22...'),
              error: (err, _) => ErrorState(
                message: err.toString(),
                onRetry: () => ref.invalidate(currentEnvironmentProvider),
              ),
              data: (measurement) {
                if (measurement == null) {
                  return const EmptyState(
                    title: 'Sin lecturas ambientales',
                    message: 'Inicia el Nodo Ambiental en Wokwi para recibir temperatura y humedad.',
                    icon: Icons.thermostat_outlined,
                  );
                }
                final isStale = DateFormatters.isStale(
                  measurement.timestampUtc,
                  timeoutMs: timeoutMs,
                );
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    EnvironmentCard(measurement: measurement, isStale: isStale),
                    if (config != null) ...[
                      const SizedBox(height: 12),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(AppTheme.cardPadding),
                          child: Text(
                            'Rangos configurados: ${config.tempMinC.toStringAsFixed(0)}–${config.tempMaxC.toStringAsFixed(0)} °C • '
                            '${config.humidityMinPct.toStringAsFixed(0)}–${config.humidityMaxPct.toStringAsFixed(0)} % HR',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        ),
                      ),
                    ],
                    if (measurement.status == EnvironmentStatus.abnormal) ...[
                      const SizedBox(height: 12),
                      Card(
                        color: AppTheme.warningSoft,
                        child: Padding(
                          padding: const EdgeInsets.all(AppTheme.cardPadding),
                          child: Row(
                            children: [
                              const Icon(
                                Icons.warning_amber_rounded,
                                color: AppTheme.warning,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  AppConstants.recommendationForAlertType(
                                    'environment_abnormal',
                                  ),
                                  style: Theme.of(context).textTheme.bodyLarge,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                );
              },
            ),
            const SizedBox(height: 24),
            const SectionHeader(title: 'Historial de temperatura (24 h)'),
            const SizedBox(height: 10),
            historyAsync.when(
              loading: () => const LoadingState(
                message: 'Cargando historial ambiental...',
              ),
              error: (err, _) => ErrorState(message: err.toString()),
              data: (items) {
                final points = items
                    .map(
                      (m) => EnergyChartPoint(
                        label: DateFormatters.toLocalTime(m.timestampUtc)
                            .substring(0, 5),
                        value: m.temperatureC,
                      ),
                    )
                    .toList();
                return EnergyChart(
                  points: points,
                  unit: '°C',
                  color: AppTheme.warning,
                  emptyMessage:
                      'Aún no hay historial de temperatura registrado.',
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
