import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/alert.dart';
import 'package:flutter/material.dart';

class AlertCard extends StatelessWidget {
  const AlertCard({
    super.key,
    required this.alert,
    this.onMarkReviewed,
    this.onMarkResolved,
  });

  final Alert alert;
  final VoidCallback? onMarkReviewed;
  final VoidCallback? onMarkResolved;

  @override
  Widget build(BuildContext context) {
    final level = switch (alert.priority) {
      AlertPriority.critical => SemanticStatusLevel.critical,
      AlertPriority.warning => SemanticStatusLevel.warning,
      AlertPriority.info => SemanticStatusLevel.info,
    };

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppTheme.cardPadding),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                StatusIndicator(
                  label: alert.priority.label,
                  level: level,
                  compact: true,
                ),
                const SizedBox(width: 8),
                StatusIndicator(
                  label: alert.status.label,
                  level: alert.isPending
                      ? SemanticStatusLevel.warning
                      : SemanticStatusLevel.ok,
                  compact: true,
                ),
                const Spacer(),
                Text(
                  DateFormatters.toLocalShortDateTime(alert.createdAtUtc),
                  style: Theme.of(context).textTheme.labelMedium,
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(alert.title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(
              alert.description,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppTheme.neutralSoft,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.lightbulb_outline,
                    size: 18,
                    color: AppTheme.secondary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Recomendación: ${alert.recommendation}',
                      style: Theme.of(context).textTheme.bodyMedium
                          ?.copyWith(color: AppTheme.textPrimary),
                    ),
                  ),
                ],
              ),
            ),
            if (onMarkReviewed != null || onMarkResolved != null) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  if (onMarkReviewed != null &&
                      alert.status == AlertStatus.newAlert)
                    OutlinedButton.icon(
                      onPressed: onMarkReviewed,
                      icon: const Icon(Icons.visibility_outlined, size: 18),
                      label: const Text('Marcar revisada'),
                    ),
                  if (onMarkResolved != null &&
                      alert.status != AlertStatus.resolved)
                    ElevatedButton.icon(
                      onPressed: onMarkResolved,
                      icon: const Icon(Icons.check, size: 18),
                      label: const Text('Marcar atendida'),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
