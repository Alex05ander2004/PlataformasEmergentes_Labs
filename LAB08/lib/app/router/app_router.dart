import 'package:care/features/alerts/presentation/alerts_screen.dart';
import 'package:care/features/control/presentation/control_screen.dart';
import 'package:care/features/dashboard/presentation/dashboard_screen.dart';
import 'package:care/features/devices/presentation/device_detail_screen.dart';
import 'package:care/features/devices/presentation/devices_screen.dart';
import 'package:care/features/energy/presentation/energy_screen.dart';
import 'package:care/features/environment/presentation/environment_screen.dart';
import 'package:care/features/history/presentation/history_screen.dart';
import 'package:care/features/network/presentation/network_screen.dart';
import 'package:care/features/settings/presentation/more_menu_screen.dart';
import 'package:care/features/settings/presentation/settings_screen.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/home',
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return _HomeItShell(navigationShell: navigationShell);
        },
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/home',
                builder: (_, _) => const DashboardScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/devices',
                builder: (_, _) => const DevicesScreen(),
                routes: [
                  GoRoute(
                    path: ':deviceId',
                    builder: (_, state) => DeviceDetailScreen(
                      deviceId: state.pathParameters['deviceId'] ?? '',
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/energy', builder: (_, _) => const EnergyScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/alerts', builder: (_, _) => const AlertsScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/more',
                builder: (_, _) => const MoreMenuScreen(),
                routes: [
                  GoRoute(
                    path: 'control',
                    builder: (_, _) => const ControlScreen(),
                  ),
                  GoRoute(
                    path: 'network',
                    builder: (_, _) => const NetworkScreen(),
                  ),
                  GoRoute(
                    path: 'environment',
                    builder: (_, _) => const EnvironmentScreen(),
                  ),
                  GoRoute(
                    path: 'history',
                    builder: (_, _) => const HistoryScreen(),
                  ),
                  GoRoute(
                    path: 'settings',
                    builder: (_, _) => const SettingsScreen(),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
});

class _HomeItShell extends ConsumerWidget {
  const _HomeItShell({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pendingAlerts = ref.watch(pendingAlertsCountProvider);

    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (index) {
          navigationShell.goBranch(
            index,
            initialLocation: index == navigationShell.currentIndex,
          );
        },
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Inicio',
          ),
          const NavigationDestination(
            icon: Icon(Icons.devices_outlined),
            selectedIcon: Icon(Icons.devices),
            label: 'Dispositivos',
          ),
          const NavigationDestination(
            icon: Icon(Icons.bolt_outlined),
            selectedIcon: Icon(Icons.bolt),
            label: 'Energía',
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: pendingAlerts > 0,
              label: Text('$pendingAlerts'),
              child: const Icon(Icons.notifications_outlined),
            ),
            selectedIcon: Badge(
              isLabelVisible: pendingAlerts > 0,
              label: Text('$pendingAlerts'),
              child: const Icon(Icons.notifications),
            ),
            label: 'Alertas',
          ),
          const NavigationDestination(
            icon: Icon(Icons.grid_view_outlined),
            selectedIcon: Icon(Icons.grid_view),
            label: 'Más',
          ),
        ],
      ),
    );
  }
}
