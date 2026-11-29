import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class DeviceDetailScreen extends ConsumerStatefulWidget {
  const DeviceDetailScreen({super.key, required this.deviceId});

  final String deviceId;

  @override
  ConsumerState<DeviceDetailScreen> createState() => _DeviceDetailScreenState();
}

class _DeviceDetailScreenState extends ConsumerState<DeviceDetailScreen> {
  bool _updating = false;

  Future<void> _classify(
    HomeDevice device,
    DeviceRecognitionStatus status,
  ) async {
    final repo = ref.read(homeItRepositoryProvider);
    if (repo == null) return;
    setState(() => _updating = true);
    try {
      await repo.updateDeviceClassification(device.id, status);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Dispositivo marcado como ${status.label.toLowerCase()}.',
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Error al actualizar: $e')));
      }
    } finally {
      if (mounted) setState(() => _updating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final devicesAsync = ref.watch(devicesProvider);

    return Scaffold(
      appBar: const HomeITAppBar(title: 'Detalle del dispositivo'),
      body: devicesAsync.when(
        loading: () => const LoadingState(),
        error: (err, _) => ErrorState(message: err.toString()),
        data: (devices) {
          final device = devices
              .where((d) => d.id == widget.deviceId)
              .firstOrNull;
          if (device == null) {
            return const EmptyState(
              title: 'Dispositivo no encontrado',
              message: 'Es posible que haya sido eliminado del inventario.',
            );
          }

          return ListView(
            padding: const EdgeInsets.all(AppTheme.pageMargin),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(AppTheme.cardPadding),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        device.name,
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          StatusIndicator(
                            label: device.recognitionStatus.label,
                            level: device.isKnown
                                ? SemanticStatusLevel.ok
                                : SemanticStatusLevel.warning,
                          ),
                          StatusIndicator(
                            label: device.isOnline
                                ? 'En línea'
                                : 'Desconectado',
                            level: device.isOnline
                                ? SemanticStatusLevel.info
                                : SemanticStatusLevel.offline,
                          ),
                        ],
                      ),
                      const Divider(height: 28),
                      _DetailRow(
                        label: 'Categoría',
                        value: device.category.label,
                      ),
                      _DetailRow(
                        label: 'Dirección IP (simulada)',
                        value: device.ip,
                      ),
                      _DetailRow(
                        label: 'Dirección MAC (simulada)',
                        value: device.mac,
                      ),
                      _DetailRow(
                        label: 'Identificador interno',
                        value: device.internalId,
                      ),
                      _DetailRow(
                        label: 'Primera detección',
                        value: DateFormatters.toLocalDateTime(
                          device.firstSeenAtUtc,
                        ),
                      ),
                      _DetailRow(
                        label: 'Última actividad',
                        value: DateFormatters.toLocalDateTime(
                          device.lastSeenAtUtc,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Text(
                'Clasificación manual',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'Si reconoces este equipo en tu hogar, márcalo como conocido para evitar futuras alertas.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _updating || device.isKnown
                          ? null
                          : () => _classify(
                              device,
                              DeviceRecognitionStatus.known,
                            ),
                      icon: const Icon(Icons.verified_user_outlined),
                      label: const Text('Marcar conocido'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _updating || !device.isKnown
                          ? null
                          : () => _classify(
                              device,
                              DeviceRecognitionStatus.unknown,
                            ),
                      icon: const Icon(Icons.help_outline),
                      label: const Text('Marcar desconocido'),
                    ),
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 150,
            child: Text(label, style: Theme.of(context).textTheme.bodyMedium),
          ),
          Expanded(
            child: Text(
              value,
              style: Theme.of(context).textTheme.bodyLarge
                  ?.copyWith(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}
