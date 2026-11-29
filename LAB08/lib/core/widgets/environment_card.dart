import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/environment_measurement.dart';
import 'package:flutter/material.dart';

class EnvironmentCard extends StatelessWidget {
  const EnvironmentCard({
    super.key,
    required this.measurement,
    this.isStale = false,
    this.onTap,
  });

  final EnvironmentMeasurement measurement;
  final bool isStale;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final isNormal = measurement.status == EnvironmentStatus.normal;
    final level = isStale
        ? SemanticStatusLevel.offline
        : (isNormal ? SemanticStatusLevel.ok : SemanticStatusLevel.warning);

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
                  const Icon(
                    Icons.thermostat_outlined,
                    color: AppTheme.secondary,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Ambiente del hogar (simulado)',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  StatusIndicator(
                    label: isStale
                        ? 'Sin actualizar'
                        : measurement.status.label,
                    level: level,
                    compact: true,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${measurement.temperatureC.toStringAsFixed(1)} °C',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                  ),
                  Expanded(
                    child: Text(
                      '${measurement.humidityPct.toStringAsFixed(0)} % HR',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                DateFormatters.syncStatusLabel(measurement.timestampUtc),
                style: Theme.of(context).textTheme.labelMedium,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
