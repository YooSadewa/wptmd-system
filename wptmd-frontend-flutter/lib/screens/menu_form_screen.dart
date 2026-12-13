import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';
import '../utils/rupiah_formatter.dart';
import '../widgets/confirm_dialog.dart';

class MenuFormScreen extends ConsumerStatefulWidget {
  const MenuFormScreen({super.key, this.editingMenu});

  final SellerMenuItem? editingMenu;

  @override
  ConsumerState<MenuFormScreen> createState() => _MenuFormScreenState();
}

class _MenuFormScreenState extends ConsumerState<MenuFormScreen> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _priceCtrl;
  late int _categoryId;
  late Set<int> _selectedToppingIds;

  @override
  void initState() {
    super.initState();
    final editing = widget.editingMenu;
    _nameCtrl = TextEditingController(text: editing?.name ?? '');
    _priceCtrl = TextEditingController(
      text: editing != null ? formatRupiah(editing.price) : '',
    );
    _categoryId = editing?.categoryId ?? 1;
    _selectedToppingIds = Set<int>.from(editing?.toppingIds ?? const []);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _priceCtrl.dispose();
    super.dispose();
  }

  void _onPriceChanged(String raw) {
    final amount = parseRupiahDigits(raw);
    final formatted = amount > 0 ? formatRupiah(amount) : '';
    if (formatted != raw) {
      _priceCtrl.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    }
  }

  Future<void> _save() async {
    final name = _nameCtrl.text.trim();
    final price = parseRupiahDigits(_priceCtrl.text);
    if (name.isEmpty || price <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Nama dan harga menu wajib diisi.')),
      );
      return;
    }

    final editing = widget.editingMenu;
    if (editing != null && editing.price != price) {
      final confirmed = await showWarungConfirmDialog(
        context: context,
        icon: Icons.sell_outlined,
        iconBgColor: WarungColors.accentContainer,
        iconColor: WarungColors.onAccentContainer,
        title: 'Harga $name jadi ${formatRupiah(price)}?',
        description:
            'Pastikan harga sudah sesuai sebelum langsung tampil di menu pelanggan.',
        confirmLabel: 'Ya, Simpan',
      );
      if (!confirmed || !mounted) return;
    }

    ref.read(sellerProvider.notifier).saveMenu(
          existingId: editing?.id,
          name: name,
          price: price,
          categoryId: _categoryId,
          toppingIds: _selectedToppingIds.toList(),
        );
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(sellerProvider);
    final editing = widget.editingMenu;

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
                  Text(
                    editing == null ? 'Tambah Menu' : 'Edit Menu',
                    style: WarungTextStyles.headlineMd,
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
                        const Text('Nama', style: WarungTextStyles.titleLg),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _nameCtrl,
                          style: WarungTextStyles.bodyLg,
                          decoration: InputDecoration(
                            filled: true,
                            fillColor: WarungColors.surface,
                            hintText: 'Contoh: Pempek Kapal Selam',
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        const Text('Harga', style: WarungTextStyles.titleLg),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _priceCtrl,
                          keyboardType: TextInputType.number,
                          onChanged: _onPriceChanged,
                          style: WarungTextStyles.headlineMd,
                          decoration: InputDecoration(
                            filled: true,
                            fillColor: WarungColors.surface,
                            hintText: 'Rp15.000',
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        const Text('Kategori', style: WarungTextStyles.titleLg),
                        const SizedBox(height: 6),
                        DropdownButtonFormField<int>(
                          initialValue: _categoryId,
                          decoration: InputDecoration(
                            filled: true,
                            fillColor: WarungColors.surface,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          items: state.categories
                              .map(
                                (c) => DropdownMenuItem<int>(
                                  value: c.id,
                                  child: Text(
                                    c.name,
                                    style: WarungTextStyles.bodyLg,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (val) {
                            if (val != null) setState(() => _categoryId = val);
                          },
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Foto (Opsional)',
                          style: WarungTextStyles.titleLg,
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Container(
                              width: 72,
                              height: 72,
                              decoration: BoxDecoration(
                                color: WarungColors.accentContainer,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: WarungColors.outline),
                              ),
                              child: const Icon(
                                Icons.restaurant,
                                color: WarungColors.onAccentContainer,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: SizedBox(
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
                                  ),
                                  onPressed: () {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(
                                        content: Text(
                                          'Pilih foto menu dari kamera atau galeri.',
                                        ),
                                      ),
                                    );
                                  },
                                  icon: const Icon(Icons.photo_camera_outlined),
                                  label: const Text(
                                    'Ambil Foto',
                                    style: WarungTextStyles.titleLg,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Material(
                    color: WarungColors.surfaceCard,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: const BorderSide(color: WarungColors.outlineVariant),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Pilihan Topping',
                            style: WarungTextStyles.titleLg,
                          ),
                          const SizedBox(height: 8),
                          for (final topping in state.toppings) ...[
                            CheckboxListTile(
                              value: _selectedToppingIds.contains(topping.id),
                              onChanged: (checked) {
                                setState(() {
                                  if (checked == true) {
                                    _selectedToppingIds.add(topping.id);
                                  } else {
                                    _selectedToppingIds.remove(topping.id);
                                  }
                                });
                              },
                              title: Text(
                                topping.name,
                                style: WarungTextStyles.bodyLg,
                              ),
                              secondary: Text(
                                '+${formatRupiah(topping.price)}',
                                style: WarungTextStyles.titleMd.copyWith(
                                  color: WarungColors.onSurfaceMuted,
                                ),
                              ),
                              controlAffinity: ListTileControlAffinity.leading,
                              contentPadding: EdgeInsets.zero,
                            ),
                          ],
                        ],
                      ),
                    ),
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
                      onPressed: _save,
                      child: Text(
                        'Simpan',
                        style: WarungTextStyles.titleLg.copyWith(
                          color: WarungColors.onPrimary,
                        ),
                      ),
                    ),
                  ),
                  if (editing != null) ...[
                    const SizedBox(height: 8),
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
                        onPressed: () {
                          ref
                              .read(sellerProvider.notifier)
                              .toggleMenuHidden(editing.id);
                          Navigator.of(context).pop();
                        },
                        child: Text(
                          editing.isHidden ? 'Tampilkan' : 'Sembunyikan',
                          style: WarungTextStyles.titleLg,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
