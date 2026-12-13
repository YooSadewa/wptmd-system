enum SellerOrderStatus { pending, accepted, delivered, rejected }

enum PaymentMethod { cash, qrisStatic }

class SellerOrderItem {
  const SellerOrderItem({
    required this.id,
    required this.nameSnapshot,
    required this.priceSnapshot,
    required this.qty,
    this.toppingsText,
    this.note,
    this.isCancelled = false,
  });

  final int id;
  final String nameSnapshot;
  final int priceSnapshot;
  final int qty;
  final String? toppingsText;
  final String? note;
  final bool isCancelled;

  SellerOrderItem copyWith({bool? isCancelled}) {
    return SellerOrderItem(
      id: id,
      nameSnapshot: nameSnapshot,
      priceSnapshot: priceSnapshot,
      qty: qty,
      toppingsText: toppingsText,
      note: note,
      isCancelled: isCancelled ?? this.isCancelled,
    );
  }
}

class SellerOrder {
  const SellerOrder({
    required this.id,
    required this.billId,
    required this.tableNumber,
    required this.customerName,
    required this.minutesAgo,
    required this.status,
    required this.items,
  });

  final int id;
  final int billId;
  final int tableNumber;
  final String customerName;
  final int minutesAgo;
  final SellerOrderStatus status;
  final List<SellerOrderItem> items;

  SellerOrder copyWith({
    SellerOrderStatus? status,
    List<SellerOrderItem>? items,
  }) {
    return SellerOrder(
      id: id,
      billId: billId,
      tableNumber: tableNumber,
      customerName: customerName,
      minutesAgo: minutesAgo,
      status: status ?? this.status,
      items: items ?? this.items,
    );
  }
}

class SellerBillItemLine {
  const SellerBillItemLine({
    required this.label,
    required this.subtotal,
  });

  final String label;
  final int subtotal;
}

class SellerBill {
  const SellerBill({
    required this.id,
    required this.tableNumber,
    required this.customerName,
    required this.lines,
    required this.paidAmount,
    this.isClosed = false,
  });

  final int id;
  final int tableNumber;
  final String customerName;
  final List<SellerBillItemLine> lines;
  final int paidAmount;
  final bool isClosed;

  int get totalAmount => lines.fold(0, (sum, l) => sum + l.subtotal);
  int get remainingAmount => totalAmount - paidAmount;

  SellerBill copyWith({
    int? paidAmount,
    bool? isClosed,
  }) {
    return SellerBill(
      id: id,
      tableNumber: tableNumber,
      customerName: customerName,
      lines: lines,
      paidAmount: paidAmount ?? this.paidAmount,
      isClosed: isClosed ?? this.isClosed,
    );
  }
}

class ClosedBillRecord {
  const ClosedBillRecord({
    required this.tableNumber,
    required this.customerName,
    required this.method,
    required this.paidAtLabel,
    required this.amount,
  });

  final int tableNumber;
  final String customerName;
  final PaymentMethod method;
  final String paidAtLabel;
  final int amount;
}

class SellerCategory {
  const SellerCategory({
    required this.id,
    required this.name,
    this.isHidden = false,
  });

  final int id;
  final String name;
  final bool isHidden;

  SellerCategory copyWith({String? name, bool? isHidden}) {
    return SellerCategory(
      id: id,
      name: name ?? this.name,
      isHidden: isHidden ?? this.isHidden,
    );
  }
}

class SellerTopping {
  const SellerTopping({
    required this.id,
    required this.name,
    required this.price,
    this.isAvailable = true,
    this.isHidden = false,
  });

  final int id;
  final String name;
  final int price;
  final bool isAvailable;
  final bool isHidden;

  SellerTopping copyWith({
    String? name,
    int? price,
    bool? isAvailable,
    bool? isHidden,
  }) {
    return SellerTopping(
      id: id,
      name: name ?? this.name,
      price: price ?? this.price,
      isAvailable: isAvailable ?? this.isAvailable,
      isHidden: isHidden ?? this.isHidden,
    );
  }
}

class SellerMenuItem {
  const SellerMenuItem({
    required this.id,
    required this.categoryId,
    required this.name,
    required this.price,
    this.photoUrl,
    this.isAvailable = true,
    this.isHidden = false,
    this.toppingIds = const [],
  });

  final int id;
  final int categoryId;
  final String name;
  final int price;
  final String? photoUrl;
  final bool isAvailable;
  final bool isHidden;
  final List<int> toppingIds;

  SellerMenuItem copyWith({
    int? categoryId,
    String? name,
    int? price,
    String? photoUrl,
    bool? isAvailable,
    bool? isHidden,
    List<int>? toppingIds,
  }) {
    return SellerMenuItem(
      id: id,
      categoryId: categoryId ?? this.categoryId,
      name: name ?? this.name,
      price: price ?? this.price,
      photoUrl: photoUrl ?? this.photoUrl,
      isAvailable: isAvailable ?? this.isAvailable,
      isHidden: isHidden ?? this.isHidden,
      toppingIds: toppingIds ?? this.toppingIds,
    );
  }
}
