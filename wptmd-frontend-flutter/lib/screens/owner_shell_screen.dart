import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import 'bills_tab.dart';
import 'menu_tab.dart';
import 'orders_tab.dart';

class OwnerShellScreen extends ConsumerStatefulWidget {
  const OwnerShellScreen({super.key});

  @override
  ConsumerState<OwnerShellScreen> createState() => _OwnerShellScreenState();
}

class _OwnerShellScreenState extends ConsumerState<OwnerShellScreen>
    with WidgetsBindingObserver {
  int _tabIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.read(sellerProvider.notifier).onAppResumed();
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(sellerProvider);
    final notifier = ref.read(sellerProvider.notifier);

    const tabs = [
      OrdersTab(),
      BillsTab(),
      MenuTab(),
    ];

    return Scaffold(
      backgroundColor: WarungColors.surface,
      body: SafeArea(
        child: Column(
          children: [
            if (state.hasNewAppVersion)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                decoration: const BoxDecoration(
                  color: WarungColors.accentContainer,
                  border: Border(
                    bottom: BorderSide(color: WarungColors.accent),
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Versi baru tersedia',
                      style: WarungTextStyles.labelMd.copyWith(
                        color: WarungColors.onAccentContainer,
                      ),
                    ),
                    TextButton(
                      onPressed: () {
                        final url = state.appVersionInfo?.downloadUrl;
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              url != null
                                  ? 'Versi ${state.appVersionInfo?.latestVersion} tersedia di: $url'
                                  : 'Versi ${state.appVersionInfo?.latestVersion ?? ''} tersedia.',
                            ),
                          ),
                        );
                      },
                      child: Text(
                        'Perbarui',
                        style: WarungTextStyles.titleMd.copyWith(
                          color: WarungColors.onAccentContainer,
                          decoration: TextDecoration.underline,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            if (state.isOffline)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 10,
                ),
                color: WarungColors.primary,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          const Icon(
                            Icons.wifi_off,
                            color: WarungColors.onPrimary,
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              'Tidak ada internet',
                              style: WarungTextStyles.titleLg.copyWith(
                                color: WarungColors.onPrimary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    SizedBox(
                      height: 48,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: WarungColors.surfaceCard,
                          foregroundColor: WarungColors.primary,
                        ),
                        onPressed: () => notifier.refreshAll(),
                        child: Text(
                          'Coba Lagi',
                          style: WarungTextStyles.titleMd.copyWith(
                            color: WarungColors.primary,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            Expanded(child: tabs[_tabIndex]),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: WarungColors.surfaceCard,
          border: Border(
            top: BorderSide(color: WarungColors.outlineVariant, width: 2),
          ),
        ),
        child: NavigationBar(
          height: 72,
          backgroundColor: WarungColors.surfaceCard,
          indicatorColor: WarungColors.primaryContainer,
          selectedIndex: _tabIndex,
          onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.receipt_long_outlined),
              selectedIcon: Icon(
                Icons.receipt_long,
                color: WarungColors.onPrimaryContainer,
              ),
              label: 'Pesanan',
            ),
            NavigationDestination(
              icon: Icon(Icons.payments_outlined),
              selectedIcon: Icon(
                Icons.payments,
                color: WarungColors.onPrimaryContainer,
              ),
              label: 'Tagihan',
            ),
            NavigationDestination(
              icon: Icon(Icons.restaurant_menu_outlined),
              selectedIcon: Icon(
                Icons.restaurant_menu,
                color: WarungColors.onPrimaryContainer,
              ),
              label: 'Menu',
            ),
          ],
        ),
      ),
    );
  }
}
