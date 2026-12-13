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
    final isAuthenticated = ref.watch(
      sellerProvider.select((s) => s.isAuthenticated),
    );

    return MaterialApp(
      title: 'Warung Mak Dewa - Penjual',
      debugShowCheckedModeBanner: false,
      theme: buildWarungTheme(),
      home: isAuthenticated
          ? const OwnerShellScreen()
          : const PinLoginScreen(),
    );
  }
}
