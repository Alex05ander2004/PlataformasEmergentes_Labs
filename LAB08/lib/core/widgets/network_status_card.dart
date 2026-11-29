import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/network_metrics.dart';
import 'package:flutter/material.dart';

class NetworkStatusCard extends StatelessWidget {
  const NetworkStatusCard({
    super.key,
    required this.metrics,
    this.isStale = false,
    this.onTap,
  });

  final NetworkMetrics metrics;
  final bool isStale;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final level = isStale
        ? SemanticStatusLevel.offline
        : switch (metrics.quality) {
            NetworkQuality.good => SemanticStatusLevel.ok,
            NetworkQuality.fair => SemanticStatusLevel.warning,
            NetworkQuality.poor => SemanticStatusLevel.critical,
            NetworkQuality.disconnected => SemanticStatusLevel.offline,
          };

    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.cardRadius),
        child: Padding(
          padding: const EdgeInsets.all(AppTheme.cardPadding),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.wifi, color: AppTheme.primary),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Red doméstica simulada',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  StatusIndicator(
                    label: isStale ? 'Sin actualizar' : metrics.quality.label,
                    level: level,
                    compact: true,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _StatItem(
                      label: 'Latencia',
                      value: '${metrics.latencyMs.toStringAsFixed(0)} ms',
                    ),
                  ),
                  Expanded(
                    child: _StatItem(
                      label: 'Pérdida',
                      value: '${metrics.packetLossPct.toStringAsFixed(1)} %',
                    ),
                  ),
                  Expanded(
                    child: _StatItem(
                      label: 'Desconocidos',
                      value: '${metrics.unknownDevicesCount}',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                DateFormatters.syncStatusLabel(metrics.timestampUtc),
                style: Theme.of(context).textTheme.labelMedium,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatItem extends StatelessWidget {
  const _StatItem({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: Theme.of(context).textTheme.labelMedium),
        const SizedBox(height: 2),
        Text(value, style: Theme.of(context).textTheme.titleMedium),
      ],
    );
  }
}
