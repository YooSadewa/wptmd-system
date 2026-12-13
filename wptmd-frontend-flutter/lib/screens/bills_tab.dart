import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../utils/rupiah_formatter.dart';
import 'bill_detail_screen.dart';
import 'daily_report_screen.dart';

class BillsTab extends ConsumerWidget {
  const BillsTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final openBills = ref.watch(sellerProvider).openBills;

    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: const BoxDecoration(
            color: WarungColors.surface,
            border: Border(
              bottom: BorderSide(color: WarungColors.outlineVariant),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Tagihan', style: WarungTextStyles.headlineLg),
              Text(
                '${openBills.length} meja belum lunas',
                style: WarungTextStyles.bodyLg.copyWith(
                  color: WarungColors.onSurfaceMuted,
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                height: 56,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: WarungColors.accent,
                    foregroundColor: WarungColors.onAccent,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => const DailyReportScreen(),
                      ),
                    );
                  },
                  icon: const Icon(Icons.summarize_outlined),
                  label: Text(
                    'Rekap Hari Ini',
                    style: WarungTextStyles.titleLg.copyWith(
                      color: WarungColors.onAccent,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: openBills.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      'Semua tagihan meja sudah lunas.',
                      style: WarungTextStyles.bodyLg.copyWith(
                        color: WarungColors.onSurfaceMuted,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
                  itemCount: openBills.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 16),
                  itemBuilder: (ctx, idx) {
                    final bill = openBills[idx];
                    return Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: WarungColors.surfaceCard,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: WarungColors.outlineVariant),
                        boxShadow: [
                          BoxShadow(
                            color: WarungColors.darkBrown.withValues(
                              alpha: 0.06,
                            ),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'MEJA ${bill.tableNumber}',
                                    style: WarungTextStyles.displayTable,
                                  ),
                                  Text(
                                    bill.customerName,
                                    style: WarungTextStyles.bodyLg.copyWith(
                                      color: WarungColors.onSurfaceMuted,
                                    ),
                                  ),
                                ],
                              ),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                    'Sisa tagihan',
                                    style: WarungTextStyles.bodyLg.copyWith(
                                      color: WarungColors.onSurfaceMuted,
                                    ),
                                  ),
                                  Text(
                                    formatRupiah(bill.remainingAmount),
                                    style: WarungTextStyles.displayTable
                                        .copyWith(color: WarungColors.primary),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            height: 56,
                            child: ElevatedButton(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: WarungColors.primary,
                                foregroundColor: WarungColors.onPrimary,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              onPressed: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) =>
                                        BillDetailScreen(billId: bill.id),
                                  ),
                                );
                              },
                              child: Text(
                                'Buka Tagihan',
                                style: WarungTextStyles.titleLg.copyWith(
                                  color: WarungColors.onPrimary,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
