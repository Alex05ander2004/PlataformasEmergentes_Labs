import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/widgets/alert_card.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/shared/models/alert.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum _AlertFilter { all, newOnly, reviewed, resolved }

class AlertsScreen extends ConsumerStatefulWidget {
  const AlertsScreen({super.key});

  @override
  ConsumerState<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends ConsumerState<AlertsScreen> {
  _AlertFilter _filter = _AlertFilter.all;

  Future<void> _updateAlert(String id, AlertStatus status) async {
    final repo = ref.read(homeItRepositoryProvider);
    if (repo == null) return;
    try {
      await repo.updateAlertStatus(id, status);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Alerta marcada como ${status.label.toLowerCase()}.'),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('No se pudo actualizar la alerta: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final alertsAsync = ref.watch(alertsProvider);

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Centro de alertas',
        subtitle: 'Eventos anormales y recomendaciones prácticas',
      ),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppTheme.pageMargin),
        child: Column(
          children: [
            const SizedBox(height: 12),
            const FirebaseConfigBanner(),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  FilterChip(
                    label: const Text('Todas'),
                    selected: _filter == _AlertFilter.all,
                    onSelected: (_) =>
                        setState(() => _filter = _AlertFilter.all),
                  ),
                  const SizedBox(width: 8),
                  FilterChip(
                    label: const Text('Nuevas'),
                    selected: _filter == _AlertFilter.newOnly,
                    onSelected: (_) =>
                        setState(() => _filter = _AlertFilter.newOnly),
                  ),
                  const SizedBox(width: 8),
                  FilterChip(
                    label: const Text('Revisadas'),
                    selected: _filter == _AlertFilter.reviewed,
                    onSelected: (_) =>
                        setState(() => _filter = _AlertFilter.reviewed),
                  ),
                  const SizedBox(width: 8),
                  FilterChip(
                    label: const Text('Resueltas'),
                    selected: _filter == _AlertFilter.resolved,
                    onSelected: (_) =>
                        setState(() => _filter = _AlertFilter.resolved),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: alertsAsync.when(
                loading: () =>
                    const LoadingState(message: 'Cargando alertas...'),
                error: (err, _) => ErrorState(
                  message: err.toString(),
                  onRetry: () => ref.invalidate(alertsProvider),
                ),
                data: (alerts) {
                  final filtered = alerts.where((a) {
                    return switch (_filter) {
                      _AlertFilter.all => true,
                      _AlertFilter.newOnly => a.status == AlertStatus.newAlert,
                      _AlertFilter.reviewed => a.status == AlertStatus.reviewed,
                      _AlertFilter.resolved => a.status == AlertStatus.resolved,
                    };
                  }).toList();

                  if (filtered.isEmpty) {
                    return const EmptyState(
                      title: 'Sin alertas en esta categoría',
                      message:
                          'Tu hogar simulado no presenta novedades pendientes.',
                      icon: Icons.notifications_none,
                    );
                  }

                  return ListView.separated(
                    padding: const EdgeInsets.only(bottom: 24),
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) =>
                        const SizedBox(height: AppTheme.cardGap),
                    itemBuilder: (context, index) {
                      final alert = filtered[index];
                      return AlertCard(
                        alert: alert,
                        onMarkReviewed: () =>
                            _updateAlert(alert.id, AlertStatus.reviewed),
                        onMarkResolved: () =>
                            _updateAlert(alert.id, AlertStatus.resolved),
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
