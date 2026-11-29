import 'package:care/shared/models/home_device.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';

class RegisterDeviceDialog extends ConsumerStatefulWidget {
  const RegisterDeviceDialog({super.key});

  static Future<bool> show(BuildContext context) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (_) => const RegisterDeviceDialog(),
    );
    return result ?? false;
  }

  @override
  ConsumerState<RegisterDeviceDialog> createState() =>
      _RegisterDeviceDialogState();
}

class _RegisterDeviceDialogState extends ConsumerState<RegisterDeviceDialog> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _ipCtrl = TextEditingController(text: '192.168.1.');
  final _macCtrl = TextEditingController(text: 'AA:BB:CC:DD:EE:');
  DeviceCategory _category = DeviceCategory.celular;
  DeviceRecognitionStatus _status = DeviceRecognitionStatus.known;
  bool _saving = false;
  String? _error;

  static final RegExp _ipv4Regex = RegExp(
    r'^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$',
  );
  static final RegExp _macRegex = RegExp(
    r'^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$',
  );

  @override
  void dispose() {
    _nameCtrl.dispose();
    _ipCtrl.dispose();
    _macCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final repo = ref.read(homeItRepositoryProvider);
    if (repo == null) {
      setState(() => _error = 'Firebase no está configurado.');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });

    try {
      final nowUtc = DateTime.now().toUtc();
      final shortId = const Uuid().v4().substring(0, 8);
      final device = HomeDevice(
        id: 'dev_$shortId',
        internalId: 'manual_$shortId',
        name: _nameCtrl.text.trim(),
        ip: _ipCtrl.text.trim(),
        mac: _macCtrl.text.trim().toUpperCase(),
        category: _category,
        recognitionStatus: _status,
        isOnline: true,
        isNew: false,
        firstSeenAtUtc: nowUtc,
        lastSeenAtUtc: nowUtc,
      );
      await repo.registerDevice(device);
      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _saving = false;
          _error = 'No se pudo registrar el dispositivo: $e';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Registrar dispositivo'),
      content: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Nombre del dispositivo',
                  hintText: 'Ej. Laptop de estudio',
                ),
                validator: (v) {
                  if (v == null || v.trim().isEmpty) {
                    return 'Ingresa un nombre';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _ipCtrl,
                decoration: const InputDecoration(
                  labelText: 'Dirección IP (simulada)',
                  hintText: '192.168.1.45',
                ),
                validator: (v) {
                  if (v == null || !_ipv4Regex.hasMatch(v.trim())) {
                    return 'Ingresa una IP válida (ej. 192.168.1.45)';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _macCtrl,
                decoration: const InputDecoration(
                  labelText: 'Dirección MAC (simulada)',
                  hintText: 'AA:BB:CC:DD:EE:12',
                ),
                validator: (v) {
                  if (v == null || !_macRegex.hasMatch(v.trim())) {
                    return 'Formato MAC inválido (AA:BB:CC:DD:EE:FF)';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<DeviceCategory>(
                initialValue: _category,
                decoration: const InputDecoration(labelText: 'Categoría'),
                items: DeviceCategory.values
                    .map(
                      (c) => DropdownMenuItem(value: c, child: Text(c.label)),
                    )
                    .toList(),
                onChanged: (v) {
                  if (v != null) setState(() => _category = v);
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<DeviceRecognitionStatus>(
                initialValue: _status,
                decoration: const InputDecoration(labelText: 'Clasificación'),
                items: DeviceRecognitionStatus.values
                    .map(
                      (s) => DropdownMenuItem(value: s, child: Text(s.label)),
                    )
                    .toList(),
                onChanged: (v) {
                  if (v != null) setState(() => _status = v);
                },
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(
                  _error!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ],
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancelar'),
        ),
        ElevatedButton(
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : const Text('Guardar'),
        ),
      ],
    );
  }
}
