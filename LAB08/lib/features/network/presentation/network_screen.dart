import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/energy_chart.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/network_status_card.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final _networkHistoryProvider = FutureProvider<List<NetworkMetrics>>((
  ref,
) async {
  final repo = ref.watch(homeItRepositoryProvider);
  if (repo == null) return const <NetworkMetrics>[];
  final now = DateTime.now().toUtc();
  return repo.fetchNetworkHistory(
    startUtc: now.subtract(const Duration(hours: 24)),
    endUtc: now,
  );
});

class NetworkScreen extends ConsumerWidget {
  const NetworkScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final networkAsync = ref.watch(currentNetworkProvider);
    final historyAsync = ref.watch(_networkHistoryProvider);
    final config = ref.watch(configurationProvider).value;
    final timeoutMs =
        config?.nodeOfflineTimeoutMs ??
        AppConstants.defaultNodeOfflineTimeoutMs;

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Monitoreo de red',
        subtitle: 'Latencia, pérdida de paquetes y calidad simulada',
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(_networkHistoryProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(AppTheme.pageMargin),
          children: [
            const FirebaseConfigBanner(),
            const SimulationNoticeBanner(),
            const SizedBox(height: 16),
            networkAsync.when(
              loading: () =>
                  const LoadingState(message: 'Leyendo métricas de red...'),
              error: (err, _) => ErrorState(
                message: err.toString(),
                onRetry: () => ref.invalidate(currentNetworkProvider),
              ),
              data: (metrics) {
                if (metrics == null) {
                  return const EmptyState(
                    title: 'Sin métricas de red',
                    message: 'Inicia el Gateway virtual en Wokwi para recibir lecturas simuladas.',
                    icon: Icons.wifi_off,
                  );
                }
                final isStale = DateFormatters.isStale(
                  metrics.timestampUtc,
                  timeoutMs: timeoutMs,
                );
                final showRecommendation =
                    isStale || metrics.quality != NetworkQuality.good;
                final recommendation = metrics.packetLossPct >= 5
                    ? AppConstants.recommendationForAlertType('network_loss')
                    : AppConstants.recommendationForAlertType('network_slow');

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    NetworkStatusCard(metrics: metrics, isStale: isStale),
                    if (showRecommendation) ...[
                      const SizedBox(height: 14),
                      Card(
                        color: AppTheme.warningSoft,
                        child: Padding(
                          padding: const EdgeInsets.all(AppTheme.cardPadding),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(
                                Icons.tips_and_updates_outlined,
                                color: AppTheme.warning,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Recomendación de conectividad',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium
                                          ?.copyWith(color: AppTheme.warning),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      recommendation,
                                      style: Theme.of(context)
                                          .textTheme
                                          .bodyLarge,
                                    ),
                                  ],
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
            const SectionHeader(title: 'Historial de latencia (24 h)'),
            const SizedBox(height: 10),
            historyAsync.when(
              loading: () =>
                  const LoadingState(message: 'Cargando historial de red...'),
              error: (err, _) => ErrorState(message: err.toString()),
              data: (items) {
                final points = items
                    .map(
                      (m) => EnergyChartPoint(
                        label: DateFormatters.toLocalTime(m.timestampUtc)
                            .substring(0, 5),
                        value: m.latencyMs,
                      ),
                    )
                    .toList();
                return EnergyChart(
                  points: points,
                  unit: 'ms',
                  color: AppTheme.primary,
                  emptyMessage: 'Aún no hay historial de latencia registrado.',
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
