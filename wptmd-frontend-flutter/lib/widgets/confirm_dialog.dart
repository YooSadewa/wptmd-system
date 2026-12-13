import 'package:flutter/material.dart';
import '../theme/warung_theme.dart';

Future<bool> showWarungConfirmDialog({
  required BuildContext context,
  required IconData icon,
  required Color iconBgColor,
  required Color iconColor,
  required String title,
  required String description,
  required String confirmLabel,
  String cancelLabel = 'Batal',
}) async {
  final result = await showDialog<bool>(
    context: context,
    barrierColor: WarungColors.darkBrown.withValues(alpha: 0.6),
    builder: (ctx) {
      return Dialog(
        backgroundColor: WarungColors.surfaceCard,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        insetPadding: const EdgeInsets.symmetric(horizontal: 16),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: iconBgColor,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 32, color: iconColor),
              ),
              const SizedBox(height: 16),
              Text(title, style: WarungTextStyles.headlineLg),
              const SizedBox(height: 8),
              Text(
                description,
                style: WarungTextStyles.bodyLg.copyWith(
                  color: WarungColors.onSurfaceMuted,
                ),
              ),
              const SizedBox(height: 20),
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
                    elevation: 2,
                  ),
                  onPressed: () => Navigator.of(ctx).pop(true),
                  child: Text(
                    confirmLabel,
                    style: WarungTextStyles.titleLg.copyWith(
                      color: WarungColors.onPrimary,
                    ),
                  ),
                ),
              ),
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
                  onPressed: () => Navigator.of(ctx).pop(false),
                  child: Text(cancelLabel, style: WarungTextStyles.titleLg),
                ),
              ),
            ],
          ),
        ),
      );
    },
  );
  return result ?? false;
}
