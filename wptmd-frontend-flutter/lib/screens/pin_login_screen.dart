import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../state/seller_provider.dart';
import '../theme/warung_theme.dart';

class PinLoginScreen extends ConsumerStatefulWidget {
  const PinLoginScreen({super.key});

  @override
  ConsumerState<PinLoginScreen> createState() => _PinLoginScreenState();
}

class _PinLoginScreenState extends ConsumerState<PinLoginScreen> {
  String _pin = '';
  String? _errorText;
  bool _isSubmitting = false;

  void _appendDigit(String digit) {
    if (_isSubmitting || _pin.length >= 4) return;
    setState(() {
      _pin += digit;
      _errorText = null;
    });
  }

  void _backspace() {
    if (_isSubmitting || _pin.isEmpty) return;
    setState(() {
      _pin = _pin.substring(0, _pin.length - 1);
      _errorText = null;
    });
  }

  Future<void> _submit() async {
    if (_isSubmitting) return;
    if (_pin.length < 4) {
      setState(() => _errorText = 'Masukkan 4 angka PIN terlebih dahulu');
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });

    final error = await ref.read(sellerProvider.notifier).loginWithPin(_pin);
    if (!mounted) return;

    if (error != null) {
      final isOffline = ref.read(sellerProvider).isOffline;
      setState(() {
        _isSubmitting = false;
        if (!isOffline) {
          _pin = '';
        }
        _errorText = error;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final statusText = _errorText ??
        (_isSubmitting
            ? 'Memeriksa PIN...'
            : _pin.length == 4
                ? 'PIN siap, tekan Masuk'
                : 'Ketuk 4 angka PIN kasir');

    return Scaffold(
      backgroundColor: WarungColors.surface,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 412),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    children: [
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: WarungColors.accent,
                          borderRadius: BorderRadius.circular(9999),
                        ),
                        child: Text(
                          'Aplikasi Pemilik Warung',
                          style: WarungTextStyles.labelLg.copyWith(
                            color: WarungColors.onAccent,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Masukkan PIN',
                        style: WarungTextStyles.headlineLg,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Warung Pempek dan Tekwan Mak Dewa',
                        textAlign: TextAlign.center,
                        style: WarungTextStyles.bodyLg.copyWith(
                          color: WarungColors.onSurfaceMuted,
                        ),
                      ),
                    ],
                  ),
                  Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(4, (index) {
                          final filled = index < _pin.length;
                          return Container(
                            width: 20,
                            height: 20,
                            margin: const EdgeInsets.symmetric(horizontal: 8),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: filled
                                  ? WarungColors.primary
                                  : WarungColors.surfaceCard,
                              border: Border.all(
                                color: filled
                                    ? WarungColors.primary
                                    : WarungColors.outline,
                                width: 2,
                              ),
                            ),
                          );
                        }),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        statusText,
                        textAlign: TextAlign.center,
                        style: WarungTextStyles.bodyLg.copyWith(
                          color: _errorText != null
                              ? WarungColors.primary
                              : WarungColors.onSurfaceMuted,
                        ),
                      ),
                    ],
                  ),
                  Column(
                    children: [
                      for (final row in const [
                        ['1', '2', '3'],
                        ['4', '5', '6'],
                        ['7', '8', '9'],
                      ])
                        Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(
                            children: [
                              for (int i = 0; i < row.length; i++) ...[
                                if (i > 0) const SizedBox(width: 8),
                                Expanded(
                                  child: _DigitKey(
                                    label: row[i],
                                    onTap: _isSubmitting
                                        ? null
                                        : () => _appendDigit(row[i]),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      Row(
                        children: [
                          Expanded(
                            child: SizedBox(
                              height: 64,
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  backgroundColor: WarungColors.surfaceMuted,
                                  foregroundColor: WarungColors.onSurface,
                                  side: const BorderSide(
                                    color: WarungColors.outlineVariant,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed: _isSubmitting ? null : _backspace,
                                child: const Text(
                                  'Hapus',
                                  style: WarungTextStyles.titleLg,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _DigitKey(
                              label: '0',
                              onTap:
                                  _isSubmitting ? null : () => _appendDigit('0'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: SizedBox(
                              height: 64,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: WarungColors.primary,
                                  foregroundColor: WarungColors.onPrimary,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed: _isSubmitting ? null : _submit,
                                child: _isSubmitting
                                    ? const SizedBox(
                                        width: 24,
                                        height: 24,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: WarungColors.onPrimary,
                                        ),
                                      )
                                    : Text(
                                        'Masuk',
                                        style: WarungTextStyles.titleLg
                                            .copyWith(
                                              color: WarungColors.onPrimary,
                                            ),
                                      ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _DigitKey extends StatelessWidget {
  const _DigitKey({required this.label, required this.onTap});

  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 64,
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(
          backgroundColor: WarungColors.surfaceCard,
          foregroundColor: WarungColors.onSurface,
          elevation: 1,
          shadowColor: WarungColors.darkBrown.withValues(alpha: 0.12),
          side: const BorderSide(color: WarungColors.outlineVariant),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        onPressed: onTap,
        child: Text(label, style: WarungTextStyles.displayTable),
      ),
    );
  }
}
