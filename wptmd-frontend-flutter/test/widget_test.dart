import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wptmd_seller/main.dart';

void main() {
  Future<void> loginWithDefaultPin(WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: WarungSellerApp()));
    expect(find.text('Masukkan PIN'), findsOneWidget);

    for (final d in ['1', '2', '3', '4']) {
      await tester.tap(find.text(d));
    }
    await tester.tap(find.text('Masuk'));
    await tester.pumpAndSettle();
  }

  testWidgets('Seller logs in with PIN 1234 and processes an order', (
    WidgetTester tester,
  ) async {
    await loginWithDefaultPin(tester);

    expect(find.text('Pesanan'), findsWidgets);
    expect(find.text('MEJA 4'), findsOneWidget);
    expect(find.text('Pesanan Baru'), findsOneWidget);

    // Reject shows confirmation dialog first
    await tester.ensureVisible(find.text('Tolak'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tolak'));
    await tester.pumpAndSettle();
    expect(find.text('Tolak pesanan Meja 4?'), findsOneWidget);
    await tester.tap(find.text('Batal'));
    await tester.pumpAndSettle();

    // Accept moves order to Sedang Dimasak
    await tester.ensureVisible(find.text('Terima'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Terima'));
    await tester.pumpAndSettle();
    expect(find.text('Sedang Dimasak'), findsNWidgets(2));
  });

  testWidgets('Seller views bills, QRIS warning, and daily report', (
    WidgetTester tester,
  ) async {
    await loginWithDefaultPin(tester);

    await tester.tap(find.text('Tagihan'));
    await tester.pumpAndSettle();

    expect(find.text('Rekap Hari Ini'), findsOneWidget);
    expect(find.text('Rp33.000'), findsOneWidget);

    await tester.tap(find.text('Buka Tagihan').first);
    await tester.pumpAndSettle();

    expect(
      find.text('Cek uang masuk di aplikasi, jangan percaya screenshot'),
      findsOneWidget,
    );

    await tester.tap(find.text('Kembali'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Rekap Hari Ini'));
    await tester.pumpAndSettle();
    expect(find.text('Daftar Tagihan Lunas'), findsOneWidget);
  });

  testWidgets('Seller toggles menu availability and confirms price change', (
    WidgetTester tester,
  ) async {
    await loginWithDefaultPin(tester);

    await tester.tap(find.text('Menu'));
    await tester.pumpAndSettle();

    expect(find.text('Pempek Kapal Selam'), findsOneWidget);
    expect(find.text('Ada'), findsNWidgets(2));

    await tester.tap(find.text('Ubah Menu').first);
    await tester.pumpAndSettle();

    // Change price to Rp18.000
    final priceField = find.byType(TextField).at(1);
    await tester.enterText(priceField, '18000');
    await tester.pumpAndSettle();

    await tester.drag(find.byType(ListView), const Offset(0, -500));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Simpan'));
    await tester.pumpAndSettle();

    expect(find.text('Harga Pempek Kapal Selam jadi Rp18.000?'), findsOneWidget);
    await tester.tap(find.text('Ya, Simpan'));
    await tester.pumpAndSettle();

    expect(find.text('Rp18.000'), findsOneWidget);
  });
}
