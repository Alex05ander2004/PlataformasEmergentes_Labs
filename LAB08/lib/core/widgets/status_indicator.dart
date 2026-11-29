import 'package:care/app/theme/app_theme.dart';
import 'package:flutter/material.dart';

enum SemanticStatusLevel { ok, warning, critical, info, offline }

/// Accessible status pill: always pairs color with an icon and text label.
class StatusIndicator extends StatelessWidget {
  const StatusIndicator({
    super.key,
    required this.label,
    required this.level,
    this.compact = false,
  });

  final String label;
  final SemanticStatusLevel level;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final (Color fg, Color bg, IconData icon) = switch (level) {
      SemanticStatusLevel.ok => (
        AppTheme.success,
        AppTheme.successSoft,
        Icons.check_circle_outline,
      ),
      SemanticStatusLevel.warning => (
        AppTheme.warning,
        AppTheme.warningSoft,
        Icons.warning_amber_rounded,
      ),
      SemanticStatusLevel.critical => (
        AppTheme.critical,
        AppTheme.criticalSoft,
        Icons.error_outline,
      ),
      SemanticStatusLevel.info => (
        AppTheme.primary,
        AppTheme.infoSoft,
        Icons.info_outline,
      ),
      SemanticStatusLevel.offline => (
        AppTheme.textSecondary,
        AppTheme.neutralSoft,
        Icons.cloud_off_outlined,
      ),
    };

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 8 : 10,
        vertical: compact ? 4 : 6,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: fg.withValues(alpha: 0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: compact ? 14 : 16, color: fg),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: fg,
                fontSize: compact ? 12 : 13,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
