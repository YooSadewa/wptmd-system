import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wptmd_seller/main.dart';
import 'package:wptmd_seller/models/seller_models.dart';
import 'package:wptmd_seller/services/seller_api_service.dart';
import 'package:wptmd_seller/services/token_storage.dart';
import 'package:wptmd_seller/state/seller_provider.dart';

class FakeSellerApiService implements SellerApiService {
  FakeSellerApiService({this.simulateOffline = false}) {
    _seed();
  }

  bool simulateOffline;
  String? validToken = 'test-seller-token';
  int _nextCategoryId = 3;
  int _nextToppingId = 103;
  int _nextMenuId = 6;
  int _nextPaymentId = 10;

  late List<SellerOrder> _orders;
  late List<SellerBillDetail> _bills;
  late List<SellerCategory> _categories;
  late List<SellerTopping> _toppings;
  late List<SellerMenuItem> _menus;

  void _seed() {
    final now = DateTime.now();
    _orders = [
      SellerOrder(
        id: 1,
        billId: 101,
        tableNumber: 4,
        customerName: 'Budi',
        status: SellerOrderStatus.pending,
        subtotal: 33000,
        createdAt: now.subtract(const Duration(minutes: 12)),
        createdAtLabel: '12:00',
        items: const [
          SellerOrderItem(
            id: 11,
            nameSnapshot: 'Pempek Kapal Selam',
            priceSnapshot: 15000,
            qty: 1,
            note: 'Tidak pedas, cuko dipisah',
            subtotal: 19000,
            toppings: [
              SellerOrderToppingItem(
                id: 101,
                toppingId: 101,
                nameSnapshot: 'Telur',
                priceSnapshot: 4000,
                qty: 1,
                subtotal: 4000,
              ),
            ],
          ),
          SellerOrderItem(
            id: 12,
            nameSnapshot: 'Tekwan Palembang',
            priceSnapshot: 12000,
            qty: 1,
            subtotal: 14000,
            toppings: [
              SellerOrderToppingItem(
                id: 102,
                toppingId: 102,
                nameSnapshot: 'Kerupuk',
                priceSnapshot: 2000,
                qty: 1,
                subtotal: 2000,
              ),
            ],
          ),
        ],
      ),
      SellerOrder(
        id: 2,
        billId: 102,
        tableNumber: 2,
        customerName: 'Siti',
        status: SellerOrderStatus.accepted,
        subtotal: 28000,
        createdAt: now.subtract(const Duration(minutes: 5)),
        createdAtLabel: '12:07',
        items: const [
          SellerOrderItem(
            id: 21,
            nameSnapshot: 'Pempek Lenjer & Adaan',
            priceSnapshot: 14000,
            qty: 2,
            subtotal: 28000,
          ),
        ],
      ),
    ];

    _bills = [
      SellerBillDetail(
        id: 101,
        tableNumber: 4,
        customerName: 'Budi',
        totalAmount: 45000,
        paidAmount: 12000,
        remainingAmount: 33000,
        hasPendingOrders: true,
        orderCount: 1,
        createdAt: now.subtract(const Duration(minutes: 15)),
        orders: [
          SellerBillOrder(
            id: 1,
            orderNumber: 1,
            status: SellerOrderStatus.accepted,
            subtotal: 45000,
            createdAt: now.subtract(const Duration(minutes: 12)),
            createdAtLabel: '12:00',
            items: const [
              SellerOrderItem(
                id: 11,
                nameSnapshot: 'Pempek Kapal Selam',
                priceSnapshot: 15000,
                qty: 1,
                subtotal: 19000,
                toppings: [
                  SellerOrderToppingItem(
                    id: 101,
                    toppingId: 101,
                    nameSnapshot: 'Telur',
                    priceSnapshot: 4000,
                    qty: 1,
                    subtotal: 4000,
                  ),
                ],
              ),
              SellerOrderItem(
                id: 12,
                nameSnapshot: 'Tekwan Palembang',
                priceSnapshot: 12000,
                qty: 1,
                subtotal: 14000,
              ),
              SellerOrderItem(
                id: 13,
                nameSnapshot: 'Es Kacang Merah',
                priceSnapshot: 12000,
                qty: 1,
                subtotal: 12000,
              ),
            ],
          ),
        ],
        payments: [
          SellerBillPayment(
            id: 1,
            method: PaymentMethod.cash,
            amount: 12000,
            recordedBy: 2,
            paidAt: now.subtract(const Duration(minutes: 10)),
            paidAtLabel: '12:02',
          ),
        ],
      ),
      SellerBillDetail(
        id: 102,
        tableNumber: 2,
        customerName: 'Siti',
        totalAmount: 28000,
        paidAmount: 0,
        remainingAmount: 28000,
        hasPendingOrders: false,
        orderCount: 1,
        createdAt: now.subtract(const Duration(minutes: 5)),
        orders: [
          SellerBillOrder(
            id: 2,
            orderNumber: 1,
            status: SellerOrderStatus.accepted,
            subtotal: 28000,
            createdAt: now.subtract(const Duration(minutes: 5)),
            createdAtLabel: '12:07',
            items: const [
              SellerOrderItem(
                id: 21,
                nameSnapshot: 'Pempek Lenjer & Adaan',
                priceSnapshot: 14000,
                qty: 2,
                subtotal: 28000,
              ),
            ],
          ),
        ],
        payments: const [],
      ),
    ];

    _categories = [
      const SellerCategory(id: 1, name: 'Makanan', sortOrder: 1),
      const SellerCategory(id: 2, name: 'Minuman', sortOrder: 2),
    ];

    _toppings = [
      const SellerTopping(id: 101, name: 'Telur', price: 4000),
      const SellerTopping(id: 102, name: 'Kerupuk', price: 2000),
    ];

    _menus = [
      const SellerMenuItem(
        id: 1,
        categoryId: 1,
        name: 'Pempek Kapal Selam',
        price: 15000,
        toppingIds: [101, 102],
      ),
      const SellerMenuItem(
        id: 2,
        categoryId: 1,
        name: 'Tekwan Palembang',
        price: 12000,
        toppingIds: [101, 102],
      ),
      const SellerMenuItem(
        id: 3,
        categoryId: 1,
        name: 'Pempek Kulit Crispy',
        price: 14000,
        isAvailable: false,
        toppingIds: [101, 102],
      ),
      const SellerMenuItem(
        id: 4,
        categoryId: 2,
        name: 'Es Kacang Merah',
        price: 12000,
      ),
      const SellerMenuItem(
        id: 5,
        categoryId: 1,
        name: 'Pempek Pistel Kates',
        price: 13000,
        isHidden: true,
      ),
    ];
  }

  void _checkNetwork() {
    if (simulateOffline) {
      throw const ApiException(
        'Tidak dapat terhubung ke server. Periksa koneksi internet.',
        isNetworkError: true,
      );
    }
  }

  SellerBillDetail _recomputeBill(SellerBillDetail bill) {
    final paid = bill.payments.fold<int>(0, (s, p) => s + p.amount);
    final remaining = bill.totalAmount - paid;
    final hasPending = _orders.any(
      (o) => o.billId == bill.id && o.status == SellerOrderStatus.pending,
    );
    return SellerBillDetail(
      id: bill.id,
      tableNumber: bill.tableNumber,
      customerName: bill.customerName,
      status: bill.status,
      totalAmount: bill.totalAmount,
      paidAmount: paid,
      remainingAmount: remaining,
      changeAmount: remaining < 0 ? remaining.abs() : 0,
      hasPendingOrders: hasPending,
      orderCount: bill.orders.length,
      createdAt: bill.createdAt,
      closedAt: bill.closedAt,
      orders: bill.orders,
      payments: bill.payments,
    );
  }

  @override
  Future<({String token, SellerUser user})> loginWithPin(String pin) async {
    _checkNetwork();
    if (pin != '1234') {
      throw const ApiException('PIN salah.', statusCode: 401);
    }
    return (
      token: validToken!,
      user: const SellerUser(id: 2, name: 'Penjual Mak Dewa', role: 'seller'),
    );
  }

  @override
  Future<SellerUser> getMe() async {
    _checkNetwork();
    return const SellerUser(id: 2, name: 'Penjual Mak Dewa', role: 'seller');
  }

  @override
  Future<void> logout() async {}

  @override
  Future<AppVersionInfo> getAppVersion() async {
    _checkNetwork();
    return const AppVersionInfo(latestVersion: '1.0.0');
  }

  @override
  Future<List<SellerOrder>> getActiveOrders() async {
    _checkNetwork();
    return _orders
        .where(
          (o) =>
              o.status == SellerOrderStatus.pending ||
              o.status == SellerOrderStatus.accepted,
        )
        .toList();
  }

  @override
  Future<SellerOrder> updateOrderStatus(
    int orderId,
    SellerOrderAction action,
  ) async {
    _checkNetwork();
    final idx = _orders.indexWhere((o) => o.id == orderId);
    final nextStatus = switch (action) {
      SellerOrderAction.accept => SellerOrderStatus.accepted,
      SellerOrderAction.reject => SellerOrderStatus.rejected,
      SellerOrderAction.deliver => SellerOrderStatus.delivered,
    };
    final updated = _orders[idx].copyWith(status: nextStatus);
    _orders[idx] = updated;
    return updated;
  }

  @override
  Future<SellerOrder> cancelOrderItem(int itemId) async {
    _checkNetwork();
    for (int i = 0; i < _orders.length; i++) {
      final order = _orders[i];
      if (order.items.any((it) => it.id == itemId)) {
        final nextItems = order.items
            .map((it) => it.id == itemId ? it.copyWith(isCancelled: true) : it)
            .toList();
        final anyActive = nextItems.any((it) => !it.isCancelled);
        final updated = order.copyWith(
          items: nextItems,
          status: anyActive ? order.status : SellerOrderStatus.rejected,
        );
        _orders[i] = updated;
        return updated;
      }
    }
    throw const ApiException('Item tidak ditemukan.', statusCode: 404);
  }

  @override
  Future<List<SellerBillSummary>> getOpenBills() async {
    _checkNetwork();
    return _bills
        .map(_recomputeBill)
        .where((b) => b.status == BillStatus.open)
        .toList();
  }

  @override
  Future<SellerBillDetail> getBillDetail(int billId) async {
    _checkNetwork();
    final bill = _bills.firstWhere((b) => b.id == billId);
    return _recomputeBill(bill);
  }

  @override
  Future<SellerBillDetail> recordPayment(
    int billId, {
    required PaymentMethod method,
    required int amount,
  }) async {
    _checkNetwork();
    final idx = _bills.indexWhere((b) => b.id == billId);
    final bill = _bills[idx];
    final nextPayments = [
      ...bill.payments,
      SellerBillPayment(
        id: _nextPaymentId++,
        method: method,
        amount: amount,
        recordedBy: 2,
        paidAt: DateTime.now(),
        paidAtLabel: '12:30',
      ),
    ];
    final updated = _recomputeBill(
      SellerBillDetail(
        id: bill.id,
        tableNumber: bill.tableNumber,
        customerName: bill.customerName,
        status: bill.status,
        totalAmount: bill.totalAmount,
        paidAmount: bill.paidAmount,
        remainingAmount: bill.remainingAmount,
        hasPendingOrders: bill.hasPendingOrders,
        orderCount: bill.orderCount,
        createdAt: bill.createdAt,
        orders: bill.orders,
        payments: nextPayments,
      ),
    );
    _bills[idx] = updated;
    return updated;
  }

  @override
  Future<SellerBillDetail> closeBill(int billId) async {
    _checkNetwork();
    final idx = _bills.indexWhere((b) => b.id == billId);
    final bill = _recomputeBill(_bills[idx]);
    if (bill.hasPendingOrders) {
      throw const ApiException(
        'Masih ada pesanan baru yang belum diproses untuk tagihan ini.',
        statusCode: 409,
      );
    }
    if (bill.remainingAmount > 0) {
      throw ApiException(
        'Sisa tagihan masih Rp${bill.remainingAmount}. Catat pembayaran terlebih dahulu.',
        statusCode: 409,
      );
    }
    final closed = SellerBillDetail(
      id: bill.id,
      tableNumber: bill.tableNumber,
      customerName: bill.customerName,
      status: BillStatus.closed,
      totalAmount: bill.totalAmount,
      paidAmount: bill.paidAmount,
      remainingAmount: bill.remainingAmount,
      changeAmount: bill.changeAmount,
      hasPendingOrders: false,
      orderCount: bill.orderCount,
      createdAt: bill.createdAt,
      closedAt: DateTime.now(),
      orders: bill.orders,
      payments: bill.payments,
    );
    _bills[idx] = closed;
    return closed;
  }

  @override
  Future<List<SellerCategory>> getCategories() async {
    _checkNetwork();
    return List<SellerCategory>.from(_categories);
  }

  @override
  Future<SellerCategory> createCategory({
    required String name,
    int? sortOrder,
    bool? isHidden,
  }) async {
    _checkNetwork();
    final created = SellerCategory(
      id: _nextCategoryId++,
      name: name,
      sortOrder: sortOrder ?? 99,
      isHidden: isHidden ?? false,
    );
    _categories = [..._categories, created];
    return created;
  }

  @override
  Future<SellerCategory> updateCategory(
    int id, {
    String? name,
    int? sortOrder,
    bool? isHidden,
  }) async {
    _checkNetwork();
    final idx = _categories.indexWhere((c) => c.id == id);
    final updated = _categories[idx].copyWith(
      name: name,
      sortOrder: sortOrder,
      isHidden: isHidden,
    );
    _categories[idx] = updated;
    return updated;
  }

  @override
  Future<List<SellerTopping>> getToppings() async {
    _checkNetwork();
    return List<SellerTopping>.from(_toppings);
  }

  @override
  Future<SellerTopping> createTopping({
    required String name,
    required int price,
    bool? isAvailable,
    bool? isHidden,
  }) async {
    _checkNetwork();
    final created = SellerTopping(
      id: _nextToppingId++,
      name: name,
      price: price,
      isAvailable: isAvailable ?? true,
      isHidden: isHidden ?? false,
    );
    _toppings = [..._toppings, created];
    return created;
  }

  @override
  Future<SellerTopping> updateTopping(
    int id, {
    String? name,
    int? price,
    bool? isAvailable,
    bool? isHidden,
  }) async {
    _checkNetwork();
    final idx = _toppings.indexWhere((t) => t.id == id);
    final updated = _toppings[idx].copyWith(
      name: name,
      price: price,
      isAvailable: isAvailable,
      isHidden: isHidden,
    );
    _toppings[idx] = updated;
    return updated;
  }

  @override
  Future<List<SellerMenuItem>> getMenus() async {
    _checkNetwork();
    return List<SellerMenuItem>.from(_menus);
  }

  @override
  Future<SellerMenuItem> createMenu({
    required int categoryId,
    required String name,
    required int price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
  }) async {
    _checkNetwork();
    final created = SellerMenuItem(
      id: _nextMenuId++,
      categoryId: categoryId,
      name: name,
      price: price,
      isAvailable: isAvailable ?? true,
      isHidden: isHidden ?? false,
      toppingIds: toppingIds ?? const [],
    );
    _menus = [..._menus, created];
    return created;
  }

  @override
  Future<SellerMenuItem> updateMenu(
    int id, {
    int? categoryId,
    String? name,
    int? price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
    bool removePhoto = false,
  }) async {
    _checkNetwork();
    final idx = _menus.indexWhere((m) => m.id == id);
    final updated = _menus[idx].copyWith(
      categoryId: categoryId,
      name: name,
      price: price,
      toppingIds: toppingIds,
      isAvailable: isAvailable,
      isHidden: isHidden,
      clearPhotoPath: removePhoto,
    );
    _menus[idx] = updated;
    return updated;
  }

  @override
  Future<DailyReportData> getDailyReport(String date) async {
    _checkNetwork();
    return DailyReportData(
      date: date,
      timezone: 'Asia/Jakarta',
      totalAmount: 165000,
      paymentCount: 3,
      cashSummary: const DailyReportMethodSummary(
        method: PaymentMethod.cash,
        totalAmount: 117000,
        count: 2,
      ),
      qrisSummary: const DailyReportMethodSummary(
        method: PaymentMethod.qrisStatic,
        totalAmount: 48000,
        count: 1,
      ),
      payments: [
        DailyReportPayment(
          id: 1,
          billId: 1,
          billPublicId: 'uuid-1',
          billStatus: BillStatus.closed,
          tableId: 1,
          tableNumber: 1,
          customerName: 'Pak Agus',
          method: PaymentMethod.cash,
          amount: 65000,
          paidAt: DateTime.now(),
          paidAtLabel: '11:40',
        ),
        DailyReportPayment(
          id: 2,
          billId: 2,
          billPublicId: 'uuid-2',
          billStatus: BillStatus.closed,
          tableId: 3,
          tableNumber: 3,
          customerName: 'Mbak Rina',
          method: PaymentMethod.qrisStatic,
          amount: 48000,
          paidAt: DateTime.now(),
          paidAtLabel: '12:05',
        ),
      ],
    );
  }
}

void main() {
  Widget buildTestApp(FakeSellerApiService api, MemoryTokenStorage storage) {
    return ProviderScope(
      overrides: [
        sellerApiServiceProvider.overrideWithValue(api),
        tokenStorageProvider.overrideWithValue(storage),
      ],
      child: const WarungSellerApp(),
    );
  }

  Future<void> loginWithDefaultPin(
    WidgetTester tester, {
    FakeSellerApiService? api,
    MemoryTokenStorage? storage,
  }) async {
    final fakeApi = api ?? FakeSellerApiService();
    final tokenStorage = storage ?? MemoryTokenStorage();
    await tester.pumpWidget(buildTestApp(fakeApi, tokenStorage));
    await tester.pumpAndSettle();

    expect(find.text('Masukkan PIN'), findsOneWidget);

    for (final d in ['1', '2', '3', '4']) {
      await tester.tap(find.text(d));
    }
    await tester.tap(find.text('Masuk'));
    await tester.pumpAndSettle();
  }

  testWidgets('Seller stays logged in when valid token exists in storage', (
    WidgetTester tester,
  ) async {
    final fakeApi = FakeSellerApiService();
    final storage = MemoryTokenStorage('persisted-token');

    await tester.pumpWidget(buildTestApp(fakeApi, storage));
    await tester.pumpAndSettle();

    expect(find.text('Pesanan'), findsWidgets);
    expect(find.text('MEJA 4'), findsOneWidget);
  });

  testWidgets('Seller sees error on wrong PIN and logs in with PIN 1234', (
    WidgetTester tester,
  ) async {
    final fakeApi = FakeSellerApiService();
    final storage = MemoryTokenStorage();
    await tester.pumpWidget(buildTestApp(fakeApi, storage));
    await tester.pumpAndSettle();

    for (final d in ['9', '9', '9', '9']) {
      await tester.tap(find.text(d));
    }
    await tester.tap(find.text('Masuk'));
    await tester.pumpAndSettle();

    expect(find.text('PIN salah.'), findsOneWidget);
    expect(await storage.readToken(), isNull);

    for (final d in ['1', '2', '3', '4']) {
      await tester.tap(find.text(d));
    }
    await tester.tap(find.text('Masuk'));
    await tester.pumpAndSettle();

    expect(await storage.readToken(), 'test-seller-token');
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

  testWidgets('Seller views bills, records payment, closes bill, and views daily report', (
    WidgetTester tester,
  ) async {
    await loginWithDefaultPin(tester);

    await tester.tap(find.text('Tagihan'));
    await tester.pumpAndSettle();

    expect(find.text('Rekap Hari Ini'), findsOneWidget);
    expect(find.text('Rp33.000'), findsOneWidget);
    expect(find.text('Rp28.000'), findsOneWidget);

    // Open Meja 2 bill (Rp28.000, no pending orders), record payment, close bill
    await tester.tap(find.text('Buka Tagihan').at(1));
    await tester.pumpAndSettle();

    expect(
      find.text('Cek uang masuk di aplikasi, jangan percaya screenshot'),
      findsOneWidget,
    );

    await tester.ensureVisible(find.text('Catat Pembayaran'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Catat Pembayaran'));
    await tester.pumpAndSettle();
    expect(find.text('Pembayaran Rp28.000 dicatat.'), findsOneWidget);

    await tester.ensureVisible(find.text('Tutup Tagihan'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tutup Tagihan'));
    await tester.pumpAndSettle();
    expect(find.text('Tutup tagihan Meja 2?'), findsOneWidget);
    await tester.tap(find.text('Ya, Tutup Tagihan'));
    await tester.pumpAndSettle();

    // Meja 2 bill is now closed and removed from open bills
    expect(find.text('Rp28.000'), findsNothing);

    await tester.tap(find.text('Rekap Hari Ini'));
    await tester.pumpAndSettle();
    expect(find.text('Daftar Pembayaran'), findsOneWidget);
    expect(find.text('Rp165.000'), findsOneWidget);
  });

  testWidgets('Seller toggles menu availability and confirms price change', (
    WidgetTester tester,
  ) async {
    await loginWithDefaultPin(tester);

    await tester.tap(find.text('Menu'));
    await tester.pumpAndSettle();

    expect(find.text('Pempek Kapal Selam'), findsOneWidget);
    expect(find.text('Ada'), findsNWidgets(2));

    // Toggle availability to Habis
    await tester.tap(find.text('Ada').first);
    await tester.pumpAndSettle();
    expect(find.text('Habis'), findsOneWidget);
    expect(find.text('Ada'), findsOneWidget);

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

  testWidgets('Offline banner appears on network failure and recovers on retry', (
    WidgetTester tester,
  ) async {
    final fakeApi = FakeSellerApiService(simulateOffline: true);
    final storage = MemoryTokenStorage('persisted-token');

    await tester.pumpWidget(buildTestApp(fakeApi, storage));
    await tester.pumpAndSettle();

    expect(find.text('Tidak ada internet'), findsOneWidget);
    expect(find.text('Coba Lagi'), findsOneWidget);

    fakeApi.simulateOffline = false;
    await tester.tap(find.text('Coba Lagi'));
    await tester.pumpAndSettle();

    expect(find.text('Tidak ada internet'), findsNothing);
    expect(find.text('MEJA 4'), findsOneWidget);
  });
}
