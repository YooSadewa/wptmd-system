import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/api_config.dart';
import '../models/seller_models.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../utils/rupiah_formatter.dart';
import 'menu_form_screen.dart';

enum _MenuSegment { menu, topping, kategori }

class MenuTab extends ConsumerStatefulWidget {
  const MenuTab({super.key});

  @override
  ConsumerState<MenuTab> createState() => _MenuTabState();
}

class _MenuTabState extends ConsumerState<MenuTab> {
  _MenuSegment _segment = _MenuSegment.menu;

  Future<void> _runWithFeedback(Future<String?> Function() action) async {
    final err = await action();
    if (err != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err)),
      );
    }
  }

  Future<void> _openSimpleDialog({
    required String title,
    String initialName = '',
    int? initialPrice,
    bool showPriceField = false,
    bool? isHidden,
    VoidCallback? onToggleHidden,
    required Future<String?> Function(String name, int? price) onSave,
  }) async {
    final nameCtrl = TextEditingController(text: initialName);
    final priceCtrl = TextEditingController(
      text: initialPrice != null ? formatRupiah(initialPrice) : '',
    );

    await showDialog<void>(
      context: context,
      builder: (ctx) {
        var saving = false;
        String? errorText;

        return StatefulBuilder(
          builder: (ctx, setDialogState) {
            return AlertDialog(
              backgroundColor: WarungColors.surfaceCard,
              title: Text(title, style: WarungTextStyles.headlineMd),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: 'Nama'),
                  ),
                  if (showPriceField) ...[
                    const SizedBox(height: 12),
                    TextField(
                      controller: priceCtrl,
                      keyboardType: TextInputType.number,
                      onChanged: (raw) {
                        final amount = parseRupiahDigits(raw);
                        final formatted = amount > 0 ? formatRupiah(amount) : '';
                        if (formatted != raw) {
                          priceCtrl.value = TextEditingValue(
                            text: formatted,
                            selection: TextSelection.collapsed(
                              offset: formatted.length,
                            ),
                          );
                        }
                      },
                      decoration: const InputDecoration(
                        labelText: 'Harga (Rp)',
                      ),
                    ),
                  ],
                  if (errorText != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      errorText!,
                      style: WarungTextStyles.labelMd.copyWith(
                        color: WarungColors.primary,
                      ),
                    ),
                  ],
                ],
              ),
              actions: [
                if (onToggleHidden != null && isHidden != null)
                  TextButton(
                    onPressed: saving
                        ? null
                        : () {
                            Navigator.of(ctx).pop();
                            onToggleHidden();
                          },
                    child: Text(isHidden ? 'Tampilkan' : 'Sembunyikan'),
                  ),
                TextButton(
                  onPressed: saving ? null : () => Navigator.of(ctx).pop(),
                  child: const Text('Batal'),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: WarungColors.primary,
                    foregroundColor: WarungColors.onPrimary,
                  ),
                  onPressed: saving
                      ? null
                      : () async {
                          final name = nameCtrl.text.trim();
                          if (name.isEmpty) {
                            setDialogState(
                              () => errorText = 'Nama wajib diisi.',
                            );
                            return;
                          }
                          final price = showPriceField
                              ? parseRupiahDigits(priceCtrl.text)
                              : null;

                          setDialogState(() {
                            saving = true;
                            errorText = null;
                          });
                          final err = await onSave(name, price);
                          if (!ctx.mounted) return;
                          if (err != null) {
                            setDialogState(() {
                              saving = false;
                              errorText = err;
                            });
                            return;
                          }
                          Navigator.of(ctx).pop();
                        },
                  child: Text(saving ? 'Menyimpan...' : 'Simpan'),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(sellerProvider);
    final notifier = ref.read(sellerProvider.notifier);

    final activeMenus = state.menus.where((m) => !m.isHidden).toList();
    final hiddenMenus = state.menus.where((m) => m.isHidden).toList();
    final activeToppings = state.toppings.where((t) => !t.isHidden).toList();
    final hiddenToppings = state.toppings.where((t) => t.isHidden).toList();
    final activeCategories = state.categories
        .where((c) => !c.isHidden)
        .toList();
    final hiddenCategories = state.categories.where((c) => c.isHidden).toList();

    final addButtonLabel = _segment == _MenuSegment.menu
        ? '+ Tambah Menu'
        : _segment == _MenuSegment.topping
            ? '+ Tambah Topping'
            : '+ Tambah Kategori';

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
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Menu', style: WarungTextStyles.headlineLg),
                  SizedBox(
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
                        if (_segment == _MenuSegment.menu) {
                          if (state.categories.isEmpty) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Buat minimal satu kategori terlebih dahulu.',
                                ),
                              ),
                            );
                            return;
                          }
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const MenuFormScreen(),
                            ),
                          );
                        } else if (_segment == _MenuSegment.topping) {
                          _openSimpleDialog(
                            title: 'Tambah Topping',
                            initialPrice: 3000,
                            showPriceField: true,
                            onSave: (name, price) => notifier.saveTopping(
                              name: name,
                              price: price ?? 0,
                            ),
                          );
                        } else {
                          _openSimpleDialog(
                            title: 'Tambah Kategori',
                            onSave: (name, _) =>
                                notifier.saveCategory(name: name),
                          );
                        }
                      },
                      child: Text(
                        addButtonLabel,
                        style: WarungTextStyles.titleLg.copyWith(
                          color: WarungColors.onPrimary,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: WarungColors.surfaceMuted,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    _SegmentButton(
                      label: 'Menu',
                      selected: _segment == _MenuSegment.menu,
                      onTap: () => setState(() => _segment = _MenuSegment.menu),
                    ),
                    _SegmentButton(
                      label: 'Topping',
                      selected: _segment == _MenuSegment.topping,
                      onTap: () =>
                          setState(() => _segment = _MenuSegment.topping),
                    ),
                    _SegmentButton(
                      label: 'Kategori',
                      selected: _segment == _MenuSegment.kategori,
                      onTap: () =>
                          setState(() => _segment = _MenuSegment.kategori),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            color: WarungColors.primary,
            onRefresh: () => notifier.refreshAll(),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              children: [
                if (_segment == _MenuSegment.menu) ...[
                  for (final item in activeMenus) ...[
                    _MenuManageCard(
                      item: item,
                      isBusy: state.busyMenuIds.contains(item.id),
                      onEdit: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => MenuFormScreen(editingMenu: item),
                          ),
                        );
                      },
                      onToggleAvailable: () => _runWithFeedback(
                        () => notifier.toggleMenuAvailability(item),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (hiddenMenus.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Text(
                      'Disembunyikan',
                      style: WarungTextStyles.headlineMd,
                    ),
                    const SizedBox(height: 8),
                    for (final item in hiddenMenus) ...[
                      _HiddenItemRow(
                        title: item.name,
                        subtitle: formatRupiah(item.price),
                        onUnhide: () => _runWithFeedback(
                          () => notifier.toggleMenuHidden(item),
                        ),
                      ),
                      const SizedBox(height: 8),
                    ],
                  ],
                ] else if (_segment == _MenuSegment.topping) ...[
                  for (final topping in activeToppings) ...[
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
                          Text(topping.name, style: WarungTextStyles.titleLg),
                          const SizedBox(height: 4),
                          Text(
                            formatRupiah(topping.price),
                            style: WarungTextStyles.titleLg.copyWith(
                              color: WarungColors.primary,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: SizedBox(
                                  height: 56,
                                  child: OutlinedButton(
                                    onPressed: () => _openSimpleDialog(
                                      title: 'Ubah Topping',
                                      initialName: topping.name,
                                      initialPrice: topping.price,
                                      showPriceField: true,
                                      isHidden: topping.isHidden,
                                      onToggleHidden: () => _runWithFeedback(
                                        () => notifier.toggleToppingHidden(
                                          topping,
                                        ),
                                      ),
                                      onSave: (name, price) =>
                                          notifier.saveTopping(
                                            existingId: topping.id,
                                            name: name,
                                            price: price ?? topping.price,
                                          ),
                                    ),
                                    child: const Text(
                                      'Ubah Topping',
                                      style: WarungTextStyles.titleMd,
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
                                      backgroundColor: topping.isAvailable
                                          ? WarungColors.success
                                          : WarungColors.surfaceDisabled,
                                      foregroundColor: topping.isAvailable
                                          ? WarungColors.onSuccess
                                          : WarungColors.onSurfaceDisabled,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                    ),
                                    onPressed:
                                        state.busyToppingIds.contains(topping.id)
                                            ? null
                                            : () => _runWithFeedback(
                                                () => notifier
                                                    .toggleToppingAvailability(
                                                      topping,
                                                    ),
                                              ),
                                    child: Text(
                                      topping.isAvailable ? 'Ada' : 'Habis',
                                      style: WarungTextStyles.titleLg.copyWith(
                                        color: topping.isAvailable
                                            ? WarungColors.onSuccess
                                            : WarungColors.onSurfaceDisabled,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (hiddenToppings.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Text(
                      'Disembunyikan',
                      style: WarungTextStyles.headlineMd,
                    ),
                    const SizedBox(height: 8),
                    for (final topping in hiddenToppings) ...[
                      _HiddenItemRow(
                        title: topping.name,
                        subtitle: formatRupiah(topping.price),
                        onUnhide: () => _runWithFeedback(
                          () => notifier.toggleToppingHidden(topping),
                        ),
                      ),
                      const SizedBox(height: 8),
                    ],
                  ],
                ] else ...[
                  for (final category in activeCategories) ...[
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: WarungColors.surfaceCard,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: WarungColors.outlineVariant),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              category.name,
                              style: WarungTextStyles.titleLg,
                            ),
                          ),
                          SizedBox(
                            height: 48,
                            child: OutlinedButton(
                              onPressed: () => _openSimpleDialog(
                                title: 'Ubah Kategori',
                                initialName: category.name,
                                isHidden: category.isHidden,
                                onToggleHidden: () => _runWithFeedback(
                                  () => notifier.toggleCategoryHidden(category),
                                ),
                                onSave: (name, _) => notifier.saveCategory(
                                  existingId: category.id,
                                  name: name,
                                ),
                              ),
                              child: const Text('Ubah'),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (hiddenCategories.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Text(
                      'Disembunyikan',
                      style: WarungTextStyles.headlineMd,
                    ),
                    const SizedBox(height: 8),
                    for (final category in hiddenCategories) ...[
                      _HiddenItemRow(
                        title: category.name,
                        onUnhide: () => _runWithFeedback(
                          () => notifier.toggleCategoryHidden(category),
                        ),
                      ),
                      const SizedBox(height: 8),
                    ],
                  ],
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _HiddenItemRow extends StatelessWidget {
  const _HiddenItemRow({
    required this.title,
    this.subtitle,
    required this.onUnhide,
  });

  final String title;
  final String? subtitle;
  final VoidCallback onUnhide;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: WarungColors.surfaceDisabled,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: WarungColors.outlineVariant),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: WarungTextStyles.titleLg.copyWith(
                    color: WarungColors.onSurfaceDisabled,
                  ),
                ),
                if (subtitle != null)
                  Text(
                    subtitle!,
                    style: WarungTextStyles.titleMd.copyWith(
                      color: WarungColors.onSurfaceDisabled,
                    ),
                  ),
              ],
            ),
          ),
          SizedBox(
            height: 48,
            child: OutlinedButton(
              onPressed: onUnhide,
              child: const Text('Tampilkan'),
            ),
          ),
        ],
      ),
    );
  }
}

class _SegmentButton extends StatelessWidget {
  const _SegmentButton({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? WarungColors.surfaceCard : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
            boxShadow: selected
                ? [
                    BoxShadow(
                      color: WarungColors.darkBrown.withValues(alpha: 0.08),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ]
                : null,
          ),
          child: Text(
            label,
            style: WarungTextStyles.titleMd.copyWith(
              color: selected
                  ? WarungColors.onSurface
                  : WarungColors.onSurfaceMuted,
            ),
          ),
        ),
      ),
    );
  }
}

class _MenuManageCard extends StatelessWidget {
  const _MenuManageCard({
    required this.item,
    required this.isBusy,
    required this.onEdit,
    required this.onToggleAvailable,
  });

  final SellerMenuItem item;
  final bool isBusy;
  final VoidCallback onEdit;
  final VoidCallback onToggleAvailable;

  @override
  Widget build(BuildContext context) {
    final photoUrl = ApiConfig.resolveMediaUrl(item.photoPath);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: WarungColors.surfaceCard,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: WarungColors.outlineVariant),
        boxShadow: [
          BoxShadow(
            color: WarungColors.darkBrown.withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Container(
                  width: 72,
                  height: 72,
                  color: WarungColors.accentContainer,
                  alignment: Alignment.center,
                  child: photoUrl != null
                      ? Image.network(
                          photoUrl,
                          width: 72,
                          height: 72,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => Icon(
                            Icons.restaurant_menu,
                            size: 32,
                            color: item.isAvailable
                                ? WarungColors.onAccentContainer
                                : WarungColors.onSurfaceDisabled,
                          ),
                        )
                      : Icon(
                          Icons.restaurant_menu,
                          size: 32,
                          color: item.isAvailable
                              ? WarungColors.onAccentContainer
                              : WarungColors.onSurfaceDisabled,
                        ),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(item.name, style: WarungTextStyles.titleLg),
                    const SizedBox(height: 4),
                    Text(
                      formatRupiah(item.price),
                      style: WarungTextStyles.titleLg.copyWith(
                        color: item.isAvailable
                            ? WarungColors.primary
                            : WarungColors.onSurfaceMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const Divider(height: 24),
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 56,
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      backgroundColor: WarungColors.surface,
                      foregroundColor: WarungColors.onSurface,
                      side: const BorderSide(color: WarungColors.outline),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    onPressed: isBusy ? null : onEdit,
                    child: const Text(
                      'Ubah Menu',
                      style: WarungTextStyles.titleMd,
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
                      backgroundColor: item.isAvailable
                          ? WarungColors.success
                          : WarungColors.surfaceDisabled,
                      foregroundColor: item.isAvailable
                          ? WarungColors.onSuccess
                          : WarungColors.onSurfaceDisabled,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    onPressed: isBusy ? null : onToggleAvailable,
                    child: Text(
                      item.isAvailable ? 'Ada' : 'Habis',
                      style: WarungTextStyles.titleLg.copyWith(
                        color: item.isAvailable
                            ? WarungColors.onSuccess
                            : WarungColors.onSurfaceDisabled,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
