import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/errors/app_exception.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/device_command.dart';
import 'package:care/shared/models/equipment.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class ControlScreen extends ConsumerStatefulWidget {
  const ControlScreen({super.key});

  @override
  ConsumerState<ControlScreen> createState() => _ControlScreenState();
}

class _ControlScreenState extends ConsumerState<ControlScreen> {
  final Set<String> _submittingIds = <String>{};

  Future<void> _sendCommand(Equipment eq, CommandAction action) async {
    final repo = ref.read(homeItRepositoryProvider);
    final bootstrap = ref.read(firebaseBootstrapProvider);
    if (repo == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Firebase no está configurado.')),
      );
      return;
    }

    if (eq.critical && action == CommandAction.off) {
      final confirmed = await ConfirmationDialog.show(
        context,
        title: '¿Apagar ${eq.name}?',
        message: 'Este equipo está marcado como crítico. Confirmar enviará la orden al relé virtual en Wokwi.',
        confirmLabel: 'Sí, apagar',
        isDestructive: true,
      );
      if (!confirmed || !mounted) return;
    }

    setState(() => _submittingIds.add(eq.id));
    try {
      await repo.sendEquipmentCommand(
        equipmentId: eq.id,
        action: action,
        requestedByUid: bootstrap.uid ?? 'mobile_user',
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Comando "${action.label}" enviado para ${eq.name}. Esperando confirmación...',
            ),
          ),
        );
      }
    } on DuplicateCommandException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Error al enviar comando: $e')));
      }
    } finally {
      if (mounted) setState(() => _submittingIds.remove(eq.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    final equipmentAsync = ref.watch(equipmentProvider);
    final commandsAsync = ref.watch(commandsProvider);

    final pendingEquipmentIds = commandsAsync.maybeWhen(
      data: (cmds) => cmds
          .where((c) => c.status == CommandStatus.pending)
          .map((c) => c.equipmentId)
          .toSet(),
      orElse: () => <String>{},
    );

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Control de equipos',
        subtitle: 'Relés virtuales con confirmación del nodo ESP32',
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.pageMargin),
        children: [
          const FirebaseConfigBanner(),
          const SimulationNoticeBanner(),
          const SizedBox(height: 16),
          equipmentAsync.when(
            loading: () => const LoadingState(message: 'Cargando equipos...'),
            error: (err, _) => ErrorState(
              message: err.toString(),
              onRetry: () => ref.invalidate(equipmentProvider),
            ),
            data: (items) {
              if (items.isEmpty) {
                return const EmptyState(
                  title: 'Sin equipos controlables',
                  message: 'Agrega datos iniciales o inicia el nodo energético en Wokwi.',
                  icon: Icons.toggle_off_outlined,
                );
              }
              return Column(
                children: items.map((eq) {
                  final hasPending =
                      _submittingIds.contains(eq.id) ||
                      pendingEquipmentIds.contains(eq.id);
                  final confirmedLevel = switch (eq.confirmedState) {
                    EquipmentPowerState.on => SemanticStatusLevel.ok,
                    EquipmentPowerState.off => SemanticStatusLevel.offline,
                    EquipmentPowerState.unknown => SemanticStatusLevel.warning,
                  };

                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.cardGap),
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(AppTheme.cardPadding),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    eq.name,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium,
                                  ),
                                ),
                                if (eq.critical)
                                  const StatusIndicator(
                                    label: 'Crítico',
                                    level: SemanticStatusLevel.warning,
                                    compact: true,
                                  ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              runSpacing: 6,
                              children: [
                                StatusIndicator(
                                  label:
                                      'Confirmado: ${eq.confirmedState.label}',
                                  level: confirmedLevel,
                                  compact: true,
                                ),
                                if (eq.hasStateMismatch || hasPending)
                                  StatusIndicator(
                                    label:
                                        'Solicitado: ${eq.requestedState.label}',
                                    level: SemanticStatusLevel.info,
                                    compact: true,
                                  ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Potencia actual: ${eq.powerW.toStringAsFixed(0)} W • ${DateFormatters.syncStatusLabel(eq.updatedAtUtc)}',
                              style: Theme.of(context).textTheme.labelMedium,
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: ElevatedButton.icon(
                                    onPressed:
                                        hasPending ||
                                            eq.confirmedState ==
                                                EquipmentPowerState.on
                                        ? null
                                        : () => _sendCommand(
                                            eq,
                                            CommandAction.on,
                                          ),
                                    icon: const Icon(Icons.power_settings_new),
                                    label: const Text('Encender'),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: OutlinedButton.icon(
                                    onPressed:
                                        hasPending ||
                                            eq.confirmedState ==
                                                EquipmentPowerState.off
                                        ? null
                                        : () => _sendCommand(
                                            eq,
                                            CommandAction.off,
                                          ),
                                    icon: const Icon(Icons.power_off_outlined),
                                    label: const Text('Apagar'),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
          const SizedBox(height: 20),
          const SectionHeader(title: 'Comandos recientes'),
          const SizedBox(height: 10),
          commandsAsync.when(
            loading: () => const LoadingState(message: 'Cargando comandos...'),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (cmds) {
              if (cmds.isEmpty) {
                return const EmptyState(
                  title: 'Sin comandos enviados',
                  message: 'Las órdenes de encendido y apagado aparecerán aquí con su confirmación.',
                  icon: Icons.history,
                );
              }
              return Column(
                children: cmds.take(15).map((cmd) {
                  final level = switch (cmd.status) {
                    CommandStatus.executed => SemanticStatusLevel.ok,
                    CommandStatus.pending => SemanticStatusLevel.info,
                    CommandStatus.rejected ||
                    CommandStatus.expired => SemanticStatusLevel.critical,
                  };
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Card(
                      child: ListTile(
                        title: Text('${cmd.equipmentId} • ${cmd.action.label}'),
                        subtitle: Text(
                          '${DateFormatters.toLocalDateTime(cmd.createdAtUtc)}${cmd.reason != null ? ' • ${cmd.reason}' : ''}',
                        ),
                        trailing: StatusIndicator(
                          label: cmd.status.label,
                          level: level,
                          compact: true,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
        ],
      ),
    );
  }
}
