import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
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

  @override
  void initState() {
    super.initState();
    Future.microtask(_loadReport);
  }

  String _formatDisplayDate(DateTime dt) {
    final d = dt.day.toString().padLeft(2, '0');
    final m = dt.month.toString().padLeft(2, '0');
    return '$d/$m/${dt.year}';
  }

  String _formatApiDate(DateTime dt) {
    final d = dt.day.toString().padLeft(2, '0');
    final m = dt.month.toString().padLeft(2, '0');
    return '${dt.year}-$m-$d';
  }

  Future<void> _loadReport() {
    return ref
        .read(sellerProvider.notifier)
        .loadDailyReport(_formatApiDate(_selectedDate));
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(sellerProvider);
    final report = state.dailyReport;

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
              child: RefreshIndicator(
                color: WarungColors.primary,
                onRefresh: _loadReport,
                child: ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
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
                                  await _loadReport();
                                }
                              },
                              icon: const Icon(Icons.calendar_today_outlined),
                              label: Text(
                                _formatDisplayDate(_selectedDate),
                                style: WarungTextStyles.titleLg,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (state.dailyReportLoading && report == null)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 40),
                        child: Center(
                          child: CircularProgressIndicator(
                            color: WarungColors.primary,
                          ),
                        ),
                      )
                    else if (state.dailyReportError != null && report == null)
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: WarungColors.surfaceCard,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: WarungColors.outlineVariant,
                          ),
                        ),
                        child: Column(
                          children: [
                            Text(
                              state.dailyReportError!,
                              style: WarungTextStyles.bodyLg,
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 12),
                            SizedBox(
                              width: double.infinity,
                              height: 56,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: WarungColors.primary,
                                  foregroundColor: WarungColors.onPrimary,
                                ),
                                onPressed: _loadReport,
                                child: const Text('Coba Lagi'),
                              ),
                            ),
                          ],
                        ),
                      )
                    else if (report != null) ...[
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: WarungColors.surfaceCard,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: WarungColors.outlineVariant,
                          ),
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
                              formatRupiah(report.totalAmount),
                              style: WarungTextStyles.displayTable.copyWith(
                                color: WarungColors.primary,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${report.paymentCount} pembayaran tercatat',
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
                              amount: report.cashSummary.totalAmount,
                              count: report.cashSummary.count,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MethodSummaryCard(
                              title: 'QRIS',
                              amount: report.qrisSummary.totalAmount,
                              count: report.qrisSummary.count,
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
                          border: Border.all(
                            color: WarungColors.outlineVariant,
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Daftar Pembayaran',
                              style: WarungTextStyles.titleLg,
                            ),
                            const SizedBox(height: 8),
                            if (report.payments.isEmpty)
                              Text(
                                'Belum ada pembayaran pada tanggal ini.',
                                style: WarungTextStyles.bodyLg.copyWith(
                                  color: WarungColors.onSurfaceMuted,
                                ),
                              )
                            else
                              for (
                                int i = 0;
                                i < report.payments.length;
                                i++
                              ) ...[
                                if (i > 0) const Divider(height: 20),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'MEJA ${report.payments[i].tableNumber} · ${report.payments[i].customerName}',
                                            style: WarungTextStyles.titleLg,
                                          ),
                                          Text(
                                            '${report.payments[i].method.label} · ${report.payments[i].paidAtLabel}',
                                            style: WarungTextStyles.bodyLg
                                                .copyWith(
                                                  color: WarungColors
                                                      .onSurfaceMuted,
                                                ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Text(
                                      formatRupiah(report.payments[i].amount),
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
                  ],
                ),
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
            '$count transaksi',
            style: WarungTextStyles.bodyMd.copyWith(
              color: WarungColors.onSurfaceMuted,
            ),
          ),
        ],
      ),
    );
  }
}
