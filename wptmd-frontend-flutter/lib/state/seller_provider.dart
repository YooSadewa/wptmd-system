import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';

class SellerState {
  const SellerState({
    required this.isAuthenticated,
    required this.isOffline,
    required this.hasNewAppVersion,
    required this.orders,
    required this.bills,
    required this.closedToday,
    required this.categories,
    required this.toppings,
    required this.menus,
  });

  final bool isAuthenticated;
  final bool isOffline;
  final bool hasNewAppVersion;
  final List<SellerOrder> orders;
  final List<SellerBill> bills;
  final List<ClosedBillRecord> closedToday;
  final List<SellerCategory> categories;
  final List<SellerTopping> toppings;
  final List<SellerMenuItem> menus;

  List<SellerOrder> get activeOrders => orders
      .where(
        (o) =>
            o.status == SellerOrderStatus.pending ||
            o.status == SellerOrderStatus.accepted,
      )
      .toList()
    ..sort((a, b) => b.minutesAgo.compareTo(a.minutesAgo));

  List<SellerBill> get openBills => bills.where((b) => !b.isClosed).toList();

  SellerState copyWith({
    bool? isAuthenticated,
    bool? isOffline,
    bool? hasNewAppVersion,
    List<SellerOrder>? orders,
    List<SellerBill>? bills,
    List<ClosedBillRecord>? closedToday,
    List<SellerCategory>? categories,
    List<SellerTopping>? toppings,
    List<SellerMenuItem>? menus,
  }) {
    return SellerState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isOffline: isOffline ?? this.isOffline,
      hasNewAppVersion: hasNewAppVersion ?? this.hasNewAppVersion,
      orders: orders ?? this.orders,
      bills: bills ?? this.bills,
      closedToday: closedToday ?? this.closedToday,
      categories: categories ?? this.categories,
      toppings: toppings ?? this.toppings,
      menus: menus ?? this.menus,
    );
  }
}

SellerState _initialSellerState() {
  return const SellerState(
    isAuthenticated: false,
    isOffline: false,
    hasNewAppVersion: false,
    orders: [
      SellerOrder(
        id: 1,
        billId: 101,
        tableNumber: 4,
        customerName: 'Budi',
        minutesAgo: 12,
        status: SellerOrderStatus.pending,
        items: [
          SellerOrderItem(
            id: 11,
            nameSnapshot: 'Pempek Kapal Selam',
            priceSnapshot: 19000,
            qty: 1,
            toppingsText: '+ 1x Telur',
            note: 'Tidak pedas, cuko dipisah',
          ),
          SellerOrderItem(
            id: 12,
            nameSnapshot: 'Tekwan Palembang',
            priceSnapshot: 14000,
            qty: 1,
            toppingsText: '+ 1x Kerupuk',
            note: 'Banyakin bawang goreng',
          ),
        ],
      ),
      SellerOrder(
        id: 2,
        billId: 102,
        tableNumber: 2,
        customerName: 'Siti',
        minutesAgo: 5,
        status: SellerOrderStatus.accepted,
        items: [
          SellerOrderItem(
            id: 21,
            nameSnapshot: 'Pempek Lenjer & Adaan',
            priceSnapshot: 28000,
            qty: 2,
          ),
        ],
      ),
    ],
    bills: [
      SellerBill(
        id: 101,
        tableNumber: 4,
        customerName: 'Budi',
        paidAmount: 12000,
        lines: [
          SellerBillItemLine(
            label: '1x Pempek Kapal Selam (+Telur)',
            subtotal: 19000,
          ),
          SellerBillItemLine(
            label: '1x Tekwan Palembang (+Kerupuk)',
            subtotal: 14000,
          ),
          SellerBillItemLine(label: '1x Es Kacang Merah', subtotal: 12000),
        ],
      ),
      SellerBill(
        id: 102,
        tableNumber: 2,
        customerName: 'Siti',
        paidAmount: 0,
        lines: [
          SellerBillItemLine(
            label: '2x Pempek Lenjer & Adaan',
            subtotal: 28000,
          ),
        ],
      ),
      SellerBill(
        id: 103,
        tableNumber: 7,
        customerName: 'Pak Hendra',
        paidAmount: 0,
        lines: [
          SellerBillItemLine(
            label: '3x Pempek Kapal Selam (+Telur)',
            subtotal: 54000,
          ),
        ],
      ),
    ],
    closedToday: [
      ClosedBillRecord(
        tableNumber: 1,
        customerName: 'Pak Agus',
        method: PaymentMethod.cash,
        paidAtLabel: '11:40',
        amount: 65000,
      ),
      ClosedBillRecord(
        tableNumber: 3,
        customerName: 'Mbak Rina',
        method: PaymentMethod.qrisStatic,
        paidAtLabel: '12:05',
        amount: 48000,
      ),
      ClosedBillRecord(
        tableNumber: 5,
        customerName: 'Mas Deni',
        method: PaymentMethod.cash,
        paidAtLabel: '12:22',
        amount: 52000,
      ),
    ],
    categories: [
      SellerCategory(id: 1, name: 'Makanan'),
      SellerCategory(id: 2, name: 'Minuman'),
    ],
    toppings: [
      SellerTopping(id: 101, name: 'Telur', price: 4000),
      SellerTopping(id: 102, name: 'Kerupuk', price: 2000),
    ],
    menus: [
      SellerMenuItem(
        id: 1,
        categoryId: 1,
        name: 'Pempek Kapal Selam',
        price: 15000,
        toppingIds: [101, 102],
      ),
      SellerMenuItem(
        id: 2,
        categoryId: 1,
        name: 'Tekwan Palembang',
        price: 12000,
        toppingIds: [101, 102],
      ),
      SellerMenuItem(
        id: 3,
        categoryId: 1,
        name: 'Pempek Kulit Crispy',
        price: 14000,
        isAvailable: false,
        toppingIds: [101, 102],
      ),
      SellerMenuItem(
        id: 4,
        categoryId: 2,
        name: 'Es Kacang Merah',
        price: 12000,
      ),
      SellerMenuItem(
        id: 5,
        categoryId: 1,
        name: 'Pempek Pistel Kates',
        price: 13000,
        isHidden: true,
      ),
    ],
  );
}

class SellerNotifier extends Notifier<SellerState> {
  @override
  SellerState build() => _initialSellerState();

  bool loginWithPin(String pin) {
    if (pin == '1234') {
      state = state.copyWith(isAuthenticated: true);
      return true;
    }
    return false;
  }

  void logout() {
    state = state.copyWith(isAuthenticated: false);
  }

  void setOffline(bool value) {
    state = state.copyWith(isOffline: value);
  }

  void refreshOrders() {
    state = state.copyWith();
  }

  void acceptOrder(int orderId) {
    state = state.copyWith(
      orders: state.orders
          .map(
            (o) => o.id == orderId
                ? o.copyWith(status: SellerOrderStatus.accepted)
                : o,
          )
          .toList(),
    );
  }

  void rejectOrder(int orderId) {
    state = state.copyWith(
      orders: state.orders
          .map(
            (o) => o.id == orderId
                ? o.copyWith(status: SellerOrderStatus.rejected)
                : o,
          )
          .toList(),
    );
  }

  void deliverOrder(int orderId) {
    state = state.copyWith(
      orders: state.orders
          .map(
            (o) => o.id == orderId
                ? o.copyWith(status: SellerOrderStatus.delivered)
                : o,
          )
          .toList(),
    );
  }

  void cancelOrderItem(int orderId, int itemId) {
    state = state.copyWith(
      orders: state.orders.map((o) {
        if (o.id != orderId) return o;
        final updatedItems = o.items
            .map((i) => i.id == itemId ? i.copyWith(isCancelled: true) : i)
            .toList();
        final anyRemaining = updatedItems.any((i) => !i.isCancelled);
        return o.copyWith(
          items: updatedItems,
          status: anyRemaining ? o.status : SellerOrderStatus.rejected,
        );
      }).toList(),
    );
  }

  void recordPayment(int billId, PaymentMethod method, int amount) {
    if (amount <= 0) return;
    state = state.copyWith(
      bills: state.bills
          .map(
            (b) => b.id == billId
                ? b.copyWith(paidAmount: b.paidAmount + amount)
                : b,
          )
          .toList(),
    );
  }

  String? closeBill(int billId, PaymentMethod lastMethod) {
    final bill = state.bills.firstWhere((b) => b.id == billId);
    final hasPendingOrder = state.orders.any(
      (o) => o.billId == billId && o.status == SellerOrderStatus.pending,
    );
    if (hasPendingOrder) {
      return 'Masih ada pesanan baru yang belum diproses untuk meja ini.';
    }
    if (bill.remainingAmount > 0) {
      return 'Sisa tagihan masih ${bill.remainingAmount}. Catat pembayaran terlebih dahulu.';
    }

    final now = DateTime.now();
    final hh = now.hour.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');

    state = state.copyWith(
      bills: state.bills
          .map((b) => b.id == billId ? b.copyWith(isClosed: true) : b)
          .toList(),
      closedToday: [
        ClosedBillRecord(
          tableNumber: bill.tableNumber,
          customerName: bill.customerName,
          method: lastMethod,
          paidAtLabel: '$hh:$mm',
          amount: bill.totalAmount,
        ),
        ...state.closedToday,
      ],
    );
    return null;
  }

  void toggleMenuAvailability(int menuId) {
    state = state.copyWith(
      menus: state.menus
          .map(
            (m) => m.id == menuId ? m.copyWith(isAvailable: !m.isAvailable) : m,
          )
          .toList(),
    );
  }

  void toggleMenuHidden(int menuId) {
    state = state.copyWith(
      menus: state.menus
          .map((m) => m.id == menuId ? m.copyWith(isHidden: !m.isHidden) : m)
          .toList(),
    );
  }

  void saveMenu({
    int? existingId,
    required String name,
    required int price,
    required int categoryId,
    required List<int> toppingIds,
  }) {
    if (existingId == null) {
      final nextId =
          (state.menus.map((m) => m.id).fold<int>(0, (a, b) => a > b ? a : b)) +
              1;
      state = state.copyWith(
        menus: [
          ...state.menus,
          SellerMenuItem(
            id: nextId,
            categoryId: categoryId,
            name: name,
            price: price,
            toppingIds: toppingIds,
          ),
        ],
      );
      return;
    }

    state = state.copyWith(
      menus: state.menus
          .map(
            (m) => m.id == existingId
                ? m.copyWith(
                    name: name,
                    price: price,
                    categoryId: categoryId,
                    toppingIds: toppingIds,
                  )
                : m,
          )
          .toList(),
    );
  }

  void toggleToppingAvailability(int toppingId) {
    state = state.copyWith(
      toppings: state.toppings
          .map(
            (t) =>
                t.id == toppingId ? t.copyWith(isAvailable: !t.isAvailable) : t,
          )
          .toList(),
    );
  }

  void saveTopping({int? existingId, required String name, required int price}) {
    if (existingId == null) {
      final nextId =
          (state.toppings.map((t) => t.id).fold<int>(100, (a, b) => a > b ? a : b)) +
              1;
      state = state.copyWith(
        toppings: [
          ...state.toppings,
          SellerTopping(id: nextId, name: name, price: price),
        ],
      );
      return;
    }

    state = state.copyWith(
      toppings: state.toppings
          .map(
            (t) => t.id == existingId ? t.copyWith(name: name, price: price) : t,
          )
          .toList(),
    );
  }

  void saveCategory({int? existingId, required String name}) {
    if (existingId == null) {
      final nextId =
          (state.categories.map((c) => c.id).fold<int>(0, (a, b) => a > b ? a : b)) +
              1;
      state = state.copyWith(
        categories: [...state.categories, SellerCategory(id: nextId, name: name)],
      );
      return;
    }

    state = state.copyWith(
      categories: state.categories
          .map((c) => c.id == existingId ? c.copyWith(name: name) : c)
          .toList(),
    );
  }
}

final sellerProvider = NotifierProvider<SellerNotifier, SellerState>(
  SellerNotifier.new,
);
