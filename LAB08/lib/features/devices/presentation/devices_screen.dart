import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/widgets/device_card.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/features/devices/presentation/register_device_dialog.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

enum _DeviceFilter { all, known, unknown }

class DevicesScreen extends ConsumerStatefulWidget {
  const DevicesScreen({super.key});

  @override
  ConsumerState<DevicesScreen> createState() => _DevicesScreenState();
}

class _DevicesScreenState extends ConsumerState<DevicesScreen> {
  _DeviceFilter _filter = _DeviceFilter.all;
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final devicesAsync = ref.watch(devicesProvider);
    final repo = ref.watch(homeItRepositoryProvider);

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Dispositivos',
        subtitle: 'Inventario simulado de la red doméstica',
      ),
      floatingActionButton: repo == null
          ? null
          : FloatingActionButton.extended(
              onPressed: () async {
                final created = await RegisterDeviceDialog.show(context);
                if (created && context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Dispositivo registrado en el inventario.'),
                    ),
                  );
                }
              },
              icon: const Icon(Icons.add),
              label: const Text('Registrar'),
            ),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppTheme.pageMargin),
        child: Column(
          children: [
            const SizedBox(height: 12),
            const FirebaseConfigBanner(),
            TextField(
              decoration: const InputDecoration(
                hintText: 'Buscar por nombre, IP o MAC...',
                prefixIcon: Icon(Icons.search),
              ),
              onChanged: (value) =>
                  setState(() => _search = value.trim().toLowerCase()),
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  FilterChip(
                    label: const Text('Todos'),
                    selected: _filter == _DeviceFilter.all,
                    onSelected: (_) =>
                        setState(() => _filter = _DeviceFilter.all),
                  ),
                  const SizedBox(width: 8),
                  FilterChip(
                    label: const Text('Conocidos'),
                    selected: _filter == _DeviceFilter.known,
                    onSelected: (_) =>
                        setState(() => _filter = _DeviceFilter.known),
                  ),
                  const SizedBox(width: 8),
                  FilterChip(
                    label: const Text('Desconocidos'),
                    selected: _filter == _DeviceFilter.unknown,
                    onSelected: (_) =>
                        setState(() => _filter = _DeviceFilter.unknown),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: devicesAsync.when(
                loading: () =>
                    const LoadingState(message: 'Cargando inventario...'),
                error: (err, _) => ErrorState(
                  message: err.toString(),
                  onRetry: () => ref.invalidate(devicesProvider),
                ),
                data: (devices) {
                  final filtered = devices.where((d) {
                    final matchesFilter = switch (_filter) {
                      _DeviceFilter.all => true,
                      _DeviceFilter.known => d.isKnown,
                      _DeviceFilter.unknown => !d.isKnown,
                    };
                    if (!matchesFilter) return false;
                    if (_search.isEmpty) return true;
                    return d.name.toLowerCase().contains(_search) ||
                        d.ip.toLowerCase().contains(_search) ||
                        d.mac.toLowerCase().contains(_search);
                  }).toList();

                  if (filtered.isEmpty) {
                    return const EmptyState(
                      title: 'Sin dispositivos para mostrar',
                      message: 'Cuando el Gateway simulado o tú registren dispositivos, aparecerán aquí.',
                      icon: Icons.devices_other,
                    );
                  }

                  return ListView.separated(
                    padding: const EdgeInsets.only(bottom: 88),
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) =>
                        const SizedBox(height: AppTheme.cardGap),
                    itemBuilder: (context, index) {
                      final device = filtered[index];
                      return DeviceCard(
                        device: device,
                        onTap: () => context.go('/devices/${device.id}'),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
