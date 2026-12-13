import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../utils/rupiah_formatter.dart';
import '../widgets/confirm_dialog.dart';

class BillDetailScreen extends ConsumerStatefulWidget {
  const BillDetailScreen({super.key, required this.billId});

  final int billId;

  @override
  ConsumerState<BillDetailScreen> createState() => _BillDetailScreenState();
}

class _BillDetailScreenState extends ConsumerState<BillDetailScreen> {
  PaymentMethod _method = PaymentMethod.qrisStatic;
  late TextEditingController _amountController;
  bool _initializedAmount = false;

  @override
  void initState() {
    super.initState();
    _amountController = TextEditingController();
  }

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bills = ref.watch(sellerProvider).bills;
    final bill = bills.firstWhere((b) => b.id == widget.billId);
    final notifier = ref.read(sellerProvider.notifier);

    if (!_initializedAmount) {
      _amountController.text =
          bill.remainingAmount > 0 ? bill.remainingAmount.toString() : '0';
      _initializedAmount = true;
    }

    final remaining = bill.remainingAmount;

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
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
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
                          'Daftar Pesanan',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 8),
                        for (int i = 0; i < bill.lines.length; i++) ...[
                          if (i > 0) const Divider(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  bill.lines[i].label,
                                  style: WarungTextStyles.bodyLg,
                                ),
                              ),
                              Text(
                                formatRupiah(bill.lines[i].subtotal),
                                style: WarungTextStyles.titleLg.copyWith(
                                  fontFeatures: const [
                                    FontFeature.tabularFigures(),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ],
                        const Divider(height: 24, color: WarungColors.outline),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total',
                              style: WarungTextStyles.bodyLg.copyWith(
                                color: WarungColors.onSurfaceMuted,
                              ),
                            ),
                            Text(
                              formatRupiah(bill.totalAmount),
                              style: WarungTextStyles.titleLg,
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Sudah dibayar',
                              style: WarungTextStyles.bodyLg.copyWith(
                                color: WarungColors.onSurfaceMuted,
                              ),
                            ),
                            Text(
                              formatRupiah(-bill.paidAmount),
                              style: WarungTextStyles.titleLg.copyWith(
                                color: WarungColors.success,
                              ),
                            ),
                          ],
                        ),
                        const Divider(height: 20),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              remaining < 0 ? 'Kembalian' : 'Sisa tagihan',
                              style: WarungTextStyles.titleLg,
                            ),
                            Text(
                              formatRupiah(remaining.abs()),
                              style: WarungTextStyles.displayTable.copyWith(
                                color: remaining <= 0
                                    ? WarungColors.success
                                    : WarungColors.primary,
                              ),
                            ),
                          ],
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
                        const Text(
                          'Cara Pembayaran',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _MethodButton(
                                icon: Icons.payments_outlined,
                                label: 'Tunai',
                                selected: _method == PaymentMethod.cash,
                                onTap: () =>
                                    setState(() => _method = PaymentMethod.cash),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _MethodButton(
                                icon: Icons.qr_code_2,
                                label: 'QRIS',
                                selected: _method == PaymentMethod.qrisStatic,
                                onTap: () => setState(
                                  () => _method = PaymentMethod.qrisStatic,
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (_method == PaymentMethod.qrisStatic) ...[
                          const SizedBox(height: 12),
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: WarungColors.accentContainer,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: WarungColors.accent,
                                width: 2,
                              ),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Icon(
                                  Icons.warning_amber_rounded,
                                  color: WarungColors.onAccentContainer,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    'Cek uang masuk di aplikasi, jangan percaya screenshot',
                                    style: WarungTextStyles.titleLg.copyWith(
                                      color: WarungColors.onAccentContainer,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(height: 16),
                        const Text(
                          'Jumlah diterima (Rp)',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _amountController,
                          keyboardType: TextInputType.number,
                          style: WarungTextStyles.headlineMd,
                          decoration: InputDecoration(
                            filled: true,
                            fillColor: WarungColors.surface,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 14,
                            ),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(
                                color: WarungColors.outline,
                                width: 2,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          height: 56,
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: WarungColors.success,
                              foregroundColor: WarungColors.onSuccess,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            onPressed: () {
                              final amt = parseRupiahDigits(
                                _amountController.text,
                              );
                              if (amt <= 0) return;
                              notifier.recordPayment(bill.id, _method, amt);
                              final nextRemaining = bill.remainingAmount - amt;
                              _amountController.text = nextRemaining > 0
                                  ? nextRemaining.toString()
                                  : '0';
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    'Pembayaran ${formatRupiah(amt)} dicatat.',
                                  ),
                                ),
                              );
                            },
                            child: Text(
                              'Catat Pembayaran',
                              style: WarungTextStyles.titleLg.copyWith(
                                color: WarungColors.onSuccess,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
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
                            onPressed: () async {
                              final confirmed = await showWarungConfirmDialog(
                                context: context,
                                icon: Icons.receipt_long,
                                iconBgColor: WarungColors.accentContainer,
                                iconColor: WarungColors.onAccentContainer,
                                title: 'Tutup tagihan Meja ${bill.tableNumber}?',
                                description:
                                    'Tagihan atas nama ${bill.customerName} akan ditandai lunas dan dipindahkan ke rekap.',
                                confirmLabel: 'Ya, Tutup Tagihan',
                              );
                              if (!confirmed || !context.mounted) return;
                              final err = notifier.closeBill(bill.id, _method);
                              if (err != null) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(err)),
                                );
                              } else {
                                Navigator.of(context).pop();
                              }
                            },
                            child: Text(
                              'Tutup Tagihan',
                              style: WarungTextStyles.titleLg.copyWith(
                                color: WarungColors.onPrimary,
                              ),
                            ),
                          ),
                        ),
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

class _MethodButton extends StatelessWidget {
  const _MethodButton({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 56,
      child: OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          backgroundColor:
              selected ? WarungColors.primary : WarungColors.surface,
          foregroundColor:
              selected ? WarungColors.onPrimary : WarungColors.onSurface,
          side: BorderSide(
            color: selected ? WarungColors.primary : WarungColors.outline,
            width: 2,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        onPressed: onTap,
        icon: Icon(icon),
        label: Text(
          label,
          style: WarungTextStyles.titleLg.copyWith(
            color: selected ? WarungColors.onPrimary : WarungColors.onSurface,
          ),
        ),
      ),
    );
  }
}
