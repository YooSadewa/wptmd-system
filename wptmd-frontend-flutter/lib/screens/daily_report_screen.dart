import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../utils/rupiah_formatter.dart';

class DailyReportScreen extends ConsumerStatefulWidget {
  const DailyReportScreen({super.key});

  @override
  ConsumerState<DailyReportScreen> createState() => _DailyReportScreenState();
}

class _DailyReportScreenState extends ConsumerState<DailyReportScreen> {
  DateTime _selectedDate = DateTime.now();

  String _formatDate(DateTime dt) {
    final d = dt.day.toString().padLeft(2, '0');
    final m = dt.month.toString().padLeft(2, '0');
    return '$d/$m/${dt.year}';
  }

  @override
  Widget build(BuildContext context) {
    final closed = ref.watch(sellerProvider).closedToday;

    final cashItems =
        closed.where((c) => c.method == PaymentMethod.cash).toList();
    final qrisItems =
        closed.where((c) => c.method == PaymentMethod.qrisStatic).toList();
    final cashTotal = cashItems.fold<int>(0, (s, c) => s + c.amount);
    final qrisTotal = qrisItems.fold<int>(0, (s, c) => s + c.amount);
    final grandTotal = cashTotal + qrisTotal;

    return Scaffold(
      backgroundColor: WarungColors.surface,
      body: SafeArea(
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: const BoxDecoration(
                color: WarungColors.surface,
                border: Border(
                  bottom: BorderSide(color: WarungColors.outlineVariant),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  SizedBox(
                    height: 56,
                    child: OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        backgroundColor: WarungColors.surfaceCard,
                        foregroundColor: WarungColors.onSurface,
                        side: const BorderSide(color: WarungColors.outline),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.arrow_back),
                      label: const Text(
                        'Kembali',
                        style: WarungTextStyles.titleLg,
                      ),
                    ),
                  ),
                  const Text('Rekap Harian', style: WarungTextStyles.headlineMd),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: WarungColors.surfaceCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: WarungColors.outlineVariant),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Pilih Tanggal',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          width: double.infinity,
                          height: 56,
                          child: OutlinedButton.icon(
                            style: OutlinedButton.styleFrom(
                              backgroundColor: WarungColors.surface,
                              foregroundColor: WarungColors.onSurface,
                              side: const BorderSide(
                                color: WarungColors.outline,
                                width: 2,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                              alignment: Alignment.centerLeft,
                            ),
                            onPressed: () async {
                              final picked = await showDatePicker(
                                context: context,
                                initialDate: _selectedDate,
                                firstDate: DateTime(2024),
                                lastDate: DateTime(2030),
                              );
                              if (picked != null) {
                                setState(() => _selectedDate = picked);
                              }
                            },
                            icon: const Icon(Icons.calendar_today_outlined),
                            label: Text(
                              _formatDate(_selectedDate),
                              style: WarungTextStyles.titleLg,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: WarungColors.surfaceCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: WarungColors.outlineVariant),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Total Pemasukan',
                          style: WarungTextStyles.bodyLg.copyWith(
                            color: WarungColors.onSurfaceMuted,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          formatRupiah(grandTotal),
                          style: WarungTextStyles.displayTable.copyWith(
                            color: WarungColors.primary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${closed.length} tagihan lunas hari ini',
                          style: WarungTextStyles.bodyLg.copyWith(
                            color: WarungColors.onSurfaceMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _MethodSummaryCard(
                          title: 'Tunai',
                          amount: cashTotal,
                          count: cashItems.length,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _MethodSummaryCard(
                          title: 'QRIS',
                          amount: qrisTotal,
                          count: qrisItems.length,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: WarungColors.surfaceCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: WarungColors.outlineVariant),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Daftar Tagihan Lunas',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 8),
                        for (int i = 0; i < closed.length; i++) ...[
                          if (i > 0) const Divider(height: 20),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'MEJA ${closed[i].tableNumber} · ${closed[i].customerName}',
                                      style: WarungTextStyles.titleLg,
                                    ),
                                    Text(
                                      '${closed[i].method == PaymentMethod.cash ? 'Tunai' : 'QRIS'} · ${closed[i].paidAtLabel}',
                                      style: WarungTextStyles.bodyLg.copyWith(
                                        color: WarungColors.onSurfaceMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                formatRupiah(closed[i].amount),
                                style: WarungTextStyles.titleLg.copyWith(
                                  color: WarungColors.success,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MethodSummaryCard extends StatelessWidget {
  const _MethodSummaryCard({
    required this.title,
    required this.amount,
    required this.count,
  });

  final String title;
  final int amount;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: WarungColors.surfaceCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: WarungColors.outlineVariant),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: WarungTextStyles.titleLg.copyWith(
              color: WarungColors.onSurfaceMuted,
            ),
          ),
          const SizedBox(height: 4),
          Text(formatRupiah(amount), style: WarungTextStyles.headlineMd),
          const SizedBox(height: 2),
          Text(
            '$count meja',
            style: WarungTextStyles.bodyMd.copyWith(
              color: WarungColors.onSurfaceMuted,
            ),
          ),
        ],
      ),
    );
  }
}
