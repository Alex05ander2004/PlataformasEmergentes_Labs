import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:flutter/material.dart';

class DeviceCard extends StatelessWidget {
  const DeviceCard({super.key, required this.device, required this.onTap});

  final HomeDevice device;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final icon = switch (device.category) {
      DeviceCategory.celular => Icons.smartphone,
      DeviceCategory.computadora => Icons.desktop_windows_outlined,
      DeviceCategory.laptop => Icons.laptop_mac,
      DeviceCategory.televisor => Icons.tv,
      DeviceCategory.consola => Icons.sports_esports_outlined,
      DeviceCategory.router => Icons.router,
      DeviceCategory.otros => Icons.devices_other,
    };

    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.cardRadius),
        child: Padding(
          padding: const EdgeInsets.all(AppTheme.cardPadding),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: device.isKnown
                      ? AppTheme.infoSoft
                      : AppTheme.warningSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  icon,
                  color: device.isKnown ? AppTheme.primary : AppTheme.warning,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            device.name,
                            style: Theme.of(context).textTheme.titleMedium,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (device.isNew) ...[
                          const SizedBox(width: 8),
                          const StatusIndicator(
                            label: 'Nuevo',
                            level: SemanticStatusLevel.info,
                            compact: true,
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${device.category.label} • IP ${device.ip} • MAC ${device.mac}',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        StatusIndicator(
                          label: device.recognitionStatus.label,
                          level: device.isKnown
                              ? SemanticStatusLevel.ok
                              : SemanticStatusLevel.warning,
                          compact: true,
                        ),
                        StatusIndicator(
                          label: device.isOnline ? 'En línea' : 'Desconectado',
                          level: device.isOnline
                              ? SemanticStatusLevel.info
                              : SemanticStatusLevel.offline,
                          compact: true,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, color: AppTheme.textSecondary),
            ],
          ),
        ),
      ),
    );
  }
}
