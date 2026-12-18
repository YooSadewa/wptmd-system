import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'screens/owner_shell_screen.dart';
import 'screens/pin_login_screen.dart';
import 'state/seller_provider.dart';
import 'theme/warung_theme.dart';

void main() {
  runApp(const ProviderScope(child: WarungSellerApp()));
}

class WarungSellerApp extends ConsumerWidget {
  const WarungSellerApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isInitializing = ref.watch(
      sellerProvider.select((s) => s.isInitializing),
    );
    final isAuthenticated = ref.watch(
      sellerProvider.select((s) => s.isAuthenticated),
    );

    return MaterialApp(
      title: 'Warung Mak Dewa - Penjual',
      debugShowCheckedModeBanner: false,
      theme: buildWarungTheme(),
      home: isInitializing
          ? const _BootstrapLoadingScreen()
          : isAuthenticated
              ? const OwnerShellScreen()
              : const PinLoginScreen(),
    );
  }
}

class _BootstrapLoadingScreen extends StatelessWidget {
  const _BootstrapLoadingScreen();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: WarungColors.surface,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(color: WarungColors.primary),
            SizedBox(height: 16),
            Text('Memuat sesi penjual...', style: WarungTextStyles.titleLg),
          ],
        ),
      ),
    );
  }
}
