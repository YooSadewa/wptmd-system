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
  late final TextEditingController _amountController;
  bool _initializedAmount = false;
  bool _loading = true;
  bool _submitting = false;
  String? _loadError;

  @override
  void initState() {
    super.initState();
    _amountController = TextEditingController();
    Future.microtask(_loadDetail);
  }

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _loadDetail() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });

    final err = await ref
        .read(sellerProvider.notifier)
        .loadBillDetail(widget.billId);
    if (!mounted) return;

    final detail = ref.read(sellerProvider).billDetails[widget.billId];
    if (detail != null && !_initializedAmount) {
      _amountController.text =
          detail.remainingAmount > 0 ? detail.remainingAmount.toString() : '0';
      _initializedAmount = true;
    }

    setState(() {
      _loading = false;
      _loadError = err;
    });
  }

  String _orderStatusLabel(SellerOrderStatus status) {
    switch (status) {
      case SellerOrderStatus.pending:
        return 'Pesanan Baru';
      case SellerOrderStatus.accepted:
        return 'Sedang Dimasak';
      case SellerOrderStatus.delivered:
        return 'Sudah Diantar';
      case SellerOrderStatus.rejected:
        return 'Ditolak';
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(sellerProvider);
    final notifier = ref.read(sellerProvider.notifier);
    final detail = state.billDetails[widget.billId];
    final summary = state.bills
        .where((b) => b.id == widget.billId)
        .firstOrNull;

    final tableNumber = detail?.tableNumber ?? summary?.tableNumber;
    final customerName = detail?.customerName ?? summary?.customerName ?? '';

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
                  if (tableNumber != null)
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          'MEJA $tableNumber',
                          style: WarungTextStyles.displayTable,
                        ),
                        Text(
                          customerName,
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
              child: detail == null
                  ? (_loading
                        ? const Center(
                            child: CircularProgressIndicator(
                              color: WarungColors.primary,
                            ),
                          )
                        : Center(
                            child: Padding(
                              padding: const EdgeInsets.all(24),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    _loadError ?? 'Tagihan tidak ditemukan.',
                                    style: WarungTextStyles.bodyLg,
                                    textAlign: TextAlign.center,
                                  ),
                                  const SizedBox(height: 16),
                                  SizedBox(
                                    height: 56,
                                    child: ElevatedButton(
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: WarungColors.primary,
                                        foregroundColor: WarungColors.onPrimary,
                                      ),
                                      onPressed: _loadDetail,
                                      child: const Text('Muat Ulang'),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ))
                  : _buildDetailBody(context, detail, notifier),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDetailBody(
    BuildContext context,
    SellerBillDetail bill,
    SellerNotifier notifier,
  ) {
    final remaining = bill.remainingAmount;

    return RefreshIndicator(
      color: WarungColors.primary,
      onRefresh: _loadDetail,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          if (bill.hasPendingOrders) ...[
            Container(
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: WarungColors.accentContainer,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: WarungColors.accent, width: 2),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.info_outline,
                    color: WarungColors.onAccentContainer,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Masih ada pesanan baru yang belum diterima/ditolak. Proses di tab Pesanan sebelum menutup tagihan.',
                      style: WarungTextStyles.titleMd.copyWith(
                        color: WarungColors.onAccentContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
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
                const Text('Daftar Pesanan', style: WarungTextStyles.titleLg),
                const SizedBox(height: 12),
                for (int oIdx = 0; oIdx < bill.orders.length; oIdx++) ...[
                  if (oIdx > 0) const Divider(height: 24),
                  _buildOrderSection(bill.orders[oIdx]),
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
          if (bill.payments.isNotEmpty) ...[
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
                    'Riwayat Pembayaran',
                    style: WarungTextStyles.titleLg,
                  ),
                  const SizedBox(height: 8),
                  for (int i = 0; i < bill.payments.length; i++) ...[
                    if (i > 0) const Divider(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${bill.payments[i].method.label} · ${bill.payments[i].paidAtLabel}',
                          style: WarungTextStyles.bodyLg,
                        ),
                        Text(
                          formatRupiah(bill.payments[i].amount),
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
                const Text('Cara Pembayaran', style: WarungTextStyles.titleLg),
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
                      border: Border.all(color: WarungColors.accent, width: 2),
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
                    onPressed: _submitting
                        ? null
                        : () async {
                            final amt = parseRupiahDigits(
                              _amountController.text,
                            );
                            if (amt <= 0) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Masukkan nominal pembayaran lebih dari 0.',
                                  ),
                                ),
                              );
                              return;
                            }
                            setState(() => _submitting = true);
                            final res = await notifier.recordPayment(
                              bill.id,
                              _method,
                              amt,
                            );
                            if (!context.mounted) return;
                            setState(() => _submitting = false);

                            if (res.error != null) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(res.error!)),
                              );
                              return;
                            }

                            final nextRemaining =
                                res.bill?.remainingAmount ?? 0;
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
                      _submitting ? 'Menyimpan...' : 'Catat Pembayaran',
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
                    onPressed: _submitting
                        ? null
                        : () async {
                            final confirmed = await showWarungConfirmDialog(
                              context: context,
                              icon: Icons.receipt_long,
                              iconBgColor: WarungColors.accentContainer,
                              iconColor: WarungColors.onAccentContainer,
                              title:
                                  'Tutup tagihan Meja ${bill.tableNumber}?',
                              description:
                                  'Tagihan atas nama ${bill.customerName} akan ditandai lunas.',
                              confirmLabel: 'Ya, Tutup Tagihan',
                            );
                            if (!confirmed || !context.mounted) return;

                            setState(() => _submitting = true);
                            final err = await notifier.closeBill(bill.id);
                            if (!context.mounted) return;
                            setState(() => _submitting = false);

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
    );
  }

  Widget _buildOrderSection(SellerBillOrder order) {
    final isRejected = order.status == SellerOrderStatus.rejected;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Pesanan #${order.orderNumber} · ${order.createdAtLabel}',
              style: WarungTextStyles.labelMd.copyWith(
                color: WarungColors.onSurfaceMuted,
              ),
            ),
            Text(
              _orderStatusLabel(order.status),
              style: WarungTextStyles.labelMd.copyWith(
                color: isRejected
                    ? WarungColors.onSurfaceDisabled
                    : WarungColors.primary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        for (final item in order.items) ...[
          Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${item.qty}x ${item.nameSnapshot}',
                        style: WarungTextStyles.bodyLg.copyWith(
                          decoration: (item.isCancelled || isRejected)
                              ? TextDecoration.lineThrough
                              : null,
                          color: (item.isCancelled || isRejected)
                              ? WarungColors.onSurfaceDisabled
                              : WarungColors.onSurface,
                        ),
                      ),
                      if (item.toppingsText != null)
                        Text(
                          item.toppingsText!,
                          style: WarungTextStyles.bodyMd.copyWith(
                            color: WarungColors.onSurfaceMuted,
                          ),
                        ),
                    ],
                  ),
                ),
                Text(
                  formatRupiah(isRejected ? 0 : item.subtotal),
                  style: WarungTextStyles.titleLg.copyWith(
                    color: (item.isCancelled || isRejected)
                        ? WarungColors.onSurfaceDisabled
                        : WarungColors.onSurface,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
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
