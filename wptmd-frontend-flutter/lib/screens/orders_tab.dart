import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../widgets/confirm_dialog.dart';

class OrdersTab extends ConsumerWidget {
  const OrdersTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(sellerProvider);
    final notifier = ref.read(sellerProvider.notifier);
    final activeOrders = state.activeOrders;

    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          decoration: const BoxDecoration(
            color: WarungColors.surface,
            border: Border(
              bottom: BorderSide(color: WarungColors.outlineVariant),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Pesanan', style: WarungTextStyles.headlineLg),
                    Text(
                      'Urutan paling lama di atas',
                      style: WarungTextStyles.bodyLg.copyWith(
                        color: WarungColors.onSurfaceMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: WarungColors.accent,
                      borderRadius: BorderRadius.circular(9999),
                    ),
                    child: Text(
                      '${activeOrders.length} Aktif',
                      style: WarungTextStyles.labelLg.copyWith(
                        color: WarungColors.onAccent,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Keluar',
                    icon: const Icon(Icons.logout),
                    onPressed: () async {
                      final ok = await showWarungConfirmDialog(
                        context: context,
                        icon: Icons.logout,
                        iconBgColor: WarungColors.primaryContainer,
                        iconColor: WarungColors.onPrimaryContainer,
                        title: 'Keluar dari akun penjual?',
                        description:
                            'Anda perlu memasukkan PIN lagi untuk membuka aplikasi.',
                        confirmLabel: 'Ya, Keluar',
                      );
                      if (ok) {
                        await notifier.logout();
                      }
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: state.isLoading && activeOrders.isEmpty
              ? const Center(
                  child: CircularProgressIndicator(color: WarungColors.primary),
                )
              : RefreshIndicator(
                  color: WarungColors.primary,
                  onRefresh: () => notifier.refreshOrdersAndBills(),
                  child: activeOrders.isEmpty
                      ? ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.all(24),
                          children: [
                            const SizedBox(height: 48),
                            Center(
                              child: Container(
                                width: 80,
                                height: 80,
                                decoration: const BoxDecoration(
                                  color: WarungColors.surfaceMuted,
                                  shape: BoxShape.circle,
                                ),
                                alignment: Alignment.center,
                                child: const Icon(
                                  Icons.inbox_outlined,
                                  size: 40,
                                  color: WarungColors.onSurfaceMuted,
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                            const Text(
                              'Belum ada pesanan',
                              style: WarungTextStyles.headlineLg,
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Pesanan baru dari meja pelanggan akan muncul otomatis di sini.',
                              style: WarungTextStyles.bodyLg.copyWith(
                                color: WarungColors.onSurfaceMuted,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 20),
                            SizedBox(
                              width: double.infinity,
                              height: 56,
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  backgroundColor: WarungColors.surfaceCard,
                                  foregroundColor: WarungColors.onSurface,
                                  side: const BorderSide(
                                    color: WarungColors.outline,
                                    width: 2,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed: () =>
                                    notifier.refreshOrdersAndBills(),
                                child: const Text(
                                  'Muat Ulang',
                                  style: WarungTextStyles.titleLg,
                                ),
                              ),
                            ),
                          ],
                        )
                      : ListView.separated(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
                          itemCount: activeOrders.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 16),
                          itemBuilder: (ctx, index) {
                            final order = activeOrders[index];
                            return _OrderCard(
                              order: order,
                              isBusy: state.busyOrderIds.contains(order.id),
                            );
                          },
                        ),
                ),
        ),
      ],
    );
  }
}

class _OrderCard extends ConsumerWidget {
  const _OrderCard({required this.order, required this.isBusy});

  final SellerOrder order;
  final bool isBusy;

  Future<void> _runWithFeedback(
    BuildContext context,
    Future<String?> Function() action,
  ) async {
    final err = await action();
    if (err != null && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err)),
      );
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifier = ref.read(sellerProvider.notifier);
    final isNew = order.status == SellerOrderStatus.pending;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isNew ? WarungColors.accentContainer : WarungColors.surfaceCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isNew ? WarungColors.accent : WarungColors.outlineVariant,
          width: isNew ? 2 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: WarungColors.darkBrown.withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'MEJA ${order.tableNumber}',
                      style: WarungTextStyles.displayTable,
                    ),
                    Text.rich(
                      TextSpan(
                        text: 'Pemesan: ',
                        style: WarungTextStyles.bodyLg,
                        children: [
                          TextSpan(
                            text: order.customerName,
                            style: WarungTextStyles.bodyLg.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: isNew
                          ? WarungColors.accent
                          : WarungColors.successContainer,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      isNew ? 'Pesanan Baru' : 'Sedang Dimasak',
                      style: WarungTextStyles.labelLg.copyWith(
                        color: isNew
                            ? WarungColors.onAccent
                            : WarungColors.onSuccessContainer,
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    order.timeAgoLabel,
                    style: WarungTextStyles.bodyMd.copyWith(
                      color: WarungColors.onSurfaceMuted,
                    ),
                  ),
                ],
              ),
            ],
          ),
          if (order.note != null && order.note!.trim().isNotEmpty) ...[
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isNew ? WarungColors.surfaceCard : WarungColors.surface,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: WarungColors.outlineVariant),
              ),
              child: Text(
                'Catatan pesanan: ${order.note}',
                style: WarungTextStyles.bodyMd,
              ),
            ),
          ],
          const Divider(height: 20),
          Column(
            children: order.items.map((item) {
              return Container(
                width: double.infinity,
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: isNew
                      ? WarungColors.surfaceCard
                      : WarungColors.surface,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            '${item.qty}x ${item.nameSnapshot}',
                            style: WarungTextStyles.titleLg.copyWith(
                              decoration: item.isCancelled
                                  ? TextDecoration.lineThrough
                                  : null,
                              color: item.isCancelled
                                  ? WarungColors.onSurfaceDisabled
                                  : WarungColors.onSurface,
                            ),
                          ),
                        ),
                        if (!item.isCancelled)
                          TextButton(
                            style: TextButton.styleFrom(
                              minimumSize: const Size(48, 48),
                              foregroundColor: WarungColors.primary,
                            ),
                            onPressed: isBusy
                                ? null
                                : () async {
                                    final ok = await showWarungConfirmDialog(
                                      context: context,
                                      icon: Icons.warning_amber_rounded,
                                      iconBgColor:
                                          WarungColors.primaryContainer,
                                      iconColor:
                                          WarungColors.onPrimaryContainer,
                                      title: 'Batalkan ${item.nameSnapshot}?',
                                      description:
                                          'Item ini tidak akan dihitung ke dalam tagihan Meja ${order.tableNumber}.',
                                      confirmLabel: 'Ya, Batalkan',
                                    );
                                    if (ok && context.mounted) {
                                      await _runWithFeedback(
                                        context,
                                        () => notifier.cancelOrderItem(
                                          order.id,
                                          item.id,
                                        ),
                                      );
                                    }
                                  },
                            child: Text(
                              'Batalkan',
                              style: WarungTextStyles.labelLg.copyWith(
                                color: WarungColors.primary,
                                decoration: TextDecoration.underline,
                              ),
                            ),
                          )
                        else
                          Text(
                            'Dibatalkan',
                            style: WarungTextStyles.labelMd.copyWith(
                              color: WarungColors.onSurfaceDisabled,
                            ),
                          ),
                      ],
                    ),
                    if (item.toppingsText != null)
                      Text(
                        item.toppingsText!,
                        style: WarungTextStyles.bodyLg.copyWith(
                          color: WarungColors.onSurfaceMuted,
                        ),
                      ),
                    if (item.note != null && item.note!.trim().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: isNew
                              ? WarungColors.surface
                              : WarungColors.surfaceCard,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          'Catatan: ${item.note}',
                          style: WarungTextStyles.bodyLg,
                        ),
                      ),
                    ],
                  ],
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 8),
          if (isNew)
            Row(
              children: [
                Expanded(
                  child: SizedBox(
                    height: 56,
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        backgroundColor: WarungColors.surfaceCard,
                        foregroundColor: WarungColors.primary,
                        side: const BorderSide(
                          color: WarungColors.primary,
                          width: 2,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: isBusy
                          ? null
                          : () async {
                              final ok = await showWarungConfirmDialog(
                                context: context,
                                icon: Icons.warning_amber_rounded,
                                iconBgColor: WarungColors.primaryContainer,
                                iconColor: WarungColors.onPrimaryContainer,
                                title:
                                    'Tolak pesanan Meja ${order.tableNumber}?',
                                description:
                                    'Pesanan atas nama ${order.customerName} akan dibatalkan dan pelanggan di Meja ${order.tableNumber} akan diberi tahu.',
                                confirmLabel: 'Ya, Tolak',
                              );
                              if (ok && context.mounted) {
                                await _runWithFeedback(
                                  context,
                                  () => notifier.rejectOrder(order.id),
                                );
                              }
                            },
                      child: Text(
                        'Tolak',
                        style: WarungTextStyles.titleLg.copyWith(
                          color: WarungColors.primary,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SizedBox(
                    height: 56,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: WarungColors.success,
                        foregroundColor: WarungColors.onSuccess,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: isBusy
                          ? null
                          : () => _runWithFeedback(
                              context,
                              () => notifier.acceptOrder(order.id),
                            ),
                      child: Text(
                        isBusy ? 'Memproses...' : 'Terima',
                        style: WarungTextStyles.titleLg.copyWith(
                          color: WarungColors.onSuccess,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            )
          else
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
                onPressed: isBusy
                    ? null
                    : () => _runWithFeedback(
                        context,
                        () => notifier.deliverOrder(order.id),
                      ),
                child: Text(
                  isBusy ? 'Memproses...' : 'Sudah Diantar',
                  style: WarungTextStyles.titleLg.copyWith(
                    color: WarungColors.onPrimary,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
