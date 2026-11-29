import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/constants/app_constants.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/core/widgets/status_indicator.dart';
import 'package:care/shared/models/home_configuration.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _latencyCtrl = TextEditingController();
  final _lossCtrl = TextEditingController();
  final _powerCtrl = TextEditingController();
  final _tempMaxCtrl = TextEditingController();
  final _humMaxCtrl = TextEditingController();
  bool _hydrated = false;
  bool _saving = false;

  @override
  void dispose() {
    _latencyCtrl.dispose();
    _lossCtrl.dispose();
    _powerCtrl.dispose();
    _tempMaxCtrl.dispose();
    _humMaxCtrl.dispose();
    super.dispose();
  }

  void _hydrate(HomeConfiguration cfg) {
    if (_hydrated) return;
    _latencyCtrl.text = cfg.latencyWarningMs.toStringAsFixed(0);
    _lossCtrl.text = cfg.packetLossCriticalPct.toStringAsFixed(1);
    _powerCtrl.text = cfg.powerWarningW.toStringAsFixed(0);
    _tempMaxCtrl.text = cfg.tempMaxC.toStringAsFixed(1);
    _humMaxCtrl.text = cfg.humidityMaxPct.toStringAsFixed(0);
    _hydrated = true;
  }

  Future<void> _saveThresholds(HomeConfiguration current) async {
    if (!_formKey.currentState!.validate()) return;
    final repo = ref.read(homeItRepositoryProvider);
    if (repo == null) return;

    setState(() => _saving = true);
    try {
      final updated = HomeConfiguration(
        homeName: current.homeName,
        telemetryIntervalMs: current.telemetryIntervalMs,
        commandPollIntervalMs: current.commandPollIntervalMs,
        historyIntervalMs: current.historyIntervalMs,
        nodeOfflineTimeoutMs: current.nodeOfflineTimeoutMs,
        latencyWarningMs: double.parse(_latencyCtrl.text.trim()),
        packetLossCriticalPct: double.parse(_lossCtrl.text.trim()),
        powerWarningW: double.parse(_powerCtrl.text.trim()),
        dailyKwhWarning: current.dailyKwhWarning,
        tempMinC: current.tempMinC,
        tempMaxC: double.parse(_tempMaxCtrl.text.trim()),
        humidityMinPct: current.humidityMinPct,
        humidityMaxPct: double.parse(_humMaxCtrl.text.trim()),
      );
      await repo.updateConfiguration(updated);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Umbrales actualizados en Firebase.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error al guardar umbrales (requiere rol admin): $e'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(firebaseBootstrapProvider);
    final nodesAsync = ref.watch(nodesProvider);
    final configAsync = ref.watch(configurationProvider);
    final isDark = ref.watch(darkModeProvider);
    final nowUtc = DateTime.now().toUtc();

    return Scaffold(
      appBar: const HomeITAppBar(
        title: 'Configuración',
        subtitle: 'Conexión, umbrales y preferencias',
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.pageMargin),
        children: [
          const FirebaseConfigBanner(),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(AppTheme.cardPadding),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Estado de Firebase',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 8),
                  StatusIndicator(
                    label: bootstrap.statusLabel,
                    level: bootstrap.isConfigured
                        ? SemanticStatusLevel.ok
                        : SemanticStatusLevel.warning,
                  ),
                  if (bootstrap.uid != null) ...[
                    const SizedBox(height: 8),
                    SelectableText(
                      'UID de sesión: ${bootstrap.uid}',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: SwitchListTile(
              title: const Text('Modo oscuro'),
              subtitle: const Text('Preferencia visual local de la aplicación'),
              value: isDark,
              onChanged: (v) => ref.read(darkModeProvider.notifier).setDark(v),
            ),
          ),
          const SizedBox(height: 20),
          const SectionHeader(title: 'Nodos ESP32 virtuales'),
          const SizedBox(height: 10),
          nodesAsync.when(
            loading: () => const LoadingState(message: 'Verificando nodos...'),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (nodes) {
              if (nodes.isEmpty) {
                return const EmptyState(
                  title: 'Sin nodos reportando',
                  message: 'Los nodos energy_node y gateway_node aparecerán al conectarse.',
                );
              }
              return Column(
                children: nodes.map((node) {
                  final online = node.isEffectivelyOnline(nowUtc);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Card(
                      child: ListTile(
                        title: Text(node.nodeId),
                        subtitle: Text(
                          'Versión ${node.version} • ${DateFormatters.syncStatusLabel(node.lastHeartbeatAtUtc)}',
                        ),
                        trailing: StatusIndicator(
                          label: online ? 'En línea' : 'Desconectado',
                          level: online
                              ? SemanticStatusLevel.ok
                              : SemanticStatusLevel.offline,
                          compact: true,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
          const SizedBox(height: 20),
          const SectionHeader(title: 'Umbrales de alerta'),
          const SizedBox(height: 10),
          configAsync.when(
            loading: () =>
                const LoadingState(message: 'Cargando configuración...'),
            error: (err, _) => ErrorState(message: err.toString()),
            data: (cfg) {
              if (cfg == null) {
                return const EmptyState(
                  title: 'Configuración no disponible',
                  message: 'Conecta Firebase y carga el seed inicial para editar umbrales.',
                );
              }
              _hydrate(cfg);
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(AppTheme.cardPadding),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        TextFormField(
                          controller: _latencyCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Latencia advertencia (ms)',
                          ),
                          validator: _positiveNumValidator,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _lossCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Pérdida crítica (%)',
                          ),
                          validator: _positiveNumValidator,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _powerCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Potencia advertencia (W)',
                          ),
                          validator: _positiveNumValidator,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _tempMaxCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Temperatura máxima (°C)',
                          ),
                          validator: _positiveNumValidator,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _humMaxCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Humedad máxima (%)',
                          ),
                          validator: _positiveNumValidator,
                        ),
                        const SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: _saving
                                ? null
                                : () => _saveThresholds(cfg),
                            child: Text(
                              _saving ? 'Guardando...' : 'Guardar umbrales',
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 20),
          const SimulationNoticeBanner(),
          const SizedBox(height: 8),
          Text(
            'HomeIT Care • Prototipo académico (${AppConstants.homeId})',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.labelMedium,
          ),
        ],
      ),
    );
  }

  String? _positiveNumValidator(String? value) {
    if (value == null || value.trim().isEmpty) return 'Campo obligatorio';
    final parsed = double.tryParse(value.trim());
    if (parsed == null || parsed <= 0) return 'Ingresa un número mayor a 0';
    return null;
  }
}
