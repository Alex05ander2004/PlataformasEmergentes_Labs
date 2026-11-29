import 'package:care/app/router/app_router.dart';
import 'package:care/app/theme/app_theme.dart';
import 'package:care/core/services/firebase_bootstrap_service.dart';
import 'package:care/core/services/local_notification_service.dart';
import 'package:care/shared/providers/homeit_providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final bootstrapState = await FirebaseBootstrapService.initialize();
  final notificationService = LocalNotificationService();
  await notificationService.initialize();

  runApp(
    ProviderScope(
      overrides: [
        firebaseBootstrapProvider.overrideWithValue(bootstrapState),
        localNotificationServiceProvider.overrideWithValue(notificationService),
      ],
      child: const HomeItApp(),
    ),
  );
}

class HomeItApp extends ConsumerWidget {
  const HomeItApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    final isDark = ref.watch(darkModeProvider);

    return MaterialApp.router(
      title: 'HomeIT Care',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: isDark ? ThemeMode.dark : ThemeMode.light,
      routerConfig: router,
    );
  }
}
