import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/utils/date_formatters.dart';
import 'package:care/core/widgets/firebase_banner.dart';
import 'package:care/core/widgets/homeit_app_bar.dart';
import 'package:care/core/widgets/state_views.dart';
import 'package:care/shared/models/system_event.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum _HistoryPeriod {
  lastHour('Última hora', Duration(hours: 1)),
  today('Últimas 24 h', Duration(hours: 24)),
  lastWeek('Últimos 7 días', Duration(days: 7));

  const _HistoryPeriod(this.label, this.duration);
  final String label;
  final Duration duration;
}

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});

  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends ConsumerState<HistoryScreen> {
  String _category = '';
  _HistoryPeriod _period = _HistoryPeriod.today;
  Future<List<SystemEvent>>? _future;

  static const _categories = <(String, String)>[
    ('', 'Todos'),
    ('network', 'Red'),
    ('energy', 'Energía'),
    ('environment', 'Ambiente'),
    ('device', 'Dispositivos'),
    ('control', 'Control'),
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    final repo = ref.read(homeItRepositoryProvider);
    if (repo == null) {
      _future = Future.value(const <SystemEvent>[]);
      return;
    }
    final endUtc = DateTime.now().toUtc();
    final startUtc = endUtc.subtract(_period.duration);
    _future = repo.fetchEvents(
      startUtc: startUtc,
      endUtc: endUtc,
      category: _category.isEmpty ? null : _category,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: HomeITAppBar(
        title: 'Historial',
        subtitle: 'Eventos, alertas y operaciones registradas',
        actions: [
          IconButton(
            tooltip: 'Actualizar',
            icon: const Icon(Icons.refresh),
            onPressed: () => setState(_load),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppTheme.pageMargin),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 12),
            const FirebaseConfigBanner(),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(children: _periodOptions()),
            ),
            const SizedBox(height: 8),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: _categories.map((entry) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: FilterChip(
                      label: Text(entry.$2),
                      selected: _category == entry.$1,
                      onSelected: (_) => setState(() {
                        _category = entry.$1;
                        _load();
                      }),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: FutureBuilder<List<SystemEvent>>(
                future: _future,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const LoadingState(
                      message: 'Consultando historial...',
                    );
                  }
                  if (snapshot.hasError) {
                    return ErrorState(
                      message: snapshot.error.toString(),
                      onRetry: () => setState(_load),
                    );
                  }
                  final items = snapshot.data ?? const <SystemEvent>[];
                  if (items.isEmpty) {
                    return const EmptyState(
                      title: 'Sin registros en este periodo',
                      message: 'Prueba ampliar el rango de fechas o cambiar de categoría.',
                      icon: Icons.history,
                    );
                  }
                  return ListView.separated(
                    padding: const EdgeInsets.only(bottom: 24),
                    itemCount: items.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (context, index) {
                      final ev = items[index];
                      return Card(
                        child: ListTile(
                          leading: const Icon(
                            Icons.event_note_outlined,
                            color: AppTheme.primary,
                          ),
                          title: Text(ev.title),
                          subtitle: Text(
                            '${ev.description}\n${DateFormatters.toLocalDateTime(ev.timestampUtc)} • ${ev.source}',
                          ),
                          isThreeLine: true,
                        ),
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

  List<Widget> _periodOptions() {
    return _HistoryPeriod.values.map((p) {
      return Padding(
        padding: const EdgeInsets.only(right: 8),
        child: ChoiceChip(
          label: Text(p.label),
          selected: _period == p,
          onSelected: (_) => setState(() {
            _period = p;
            _load();
          }),
        ),
      );
    }).toList();
  }
}
