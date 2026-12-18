enum SellerOrderStatus {
  pending,
  accepted,
  delivered,
  rejected;

  static SellerOrderStatus fromApi(String value) {
    switch (value) {
      case 'pending':
        return SellerOrderStatus.pending;
      case 'accepted':
        return SellerOrderStatus.accepted;
      case 'delivered':
        return SellerOrderStatus.delivered;
      case 'rejected':
        return SellerOrderStatus.rejected;
      default:
        return SellerOrderStatus.pending;
    }
  }
}

enum SellerOrderAction {
  accept('accept'),
  reject('reject'),
  deliver('deliver');

  const SellerOrderAction(this.apiValue);
  final String apiValue;
}

enum BillStatus {
  open,
  closed,
  voided;

  static BillStatus fromApi(String value) {
    switch (value) {
      case 'open':
        return BillStatus.open;
      case 'closed':
        return BillStatus.closed;
      case 'void':
        return BillStatus.voided;
      default:
        return BillStatus.open;
    }
  }
}

enum PaymentMethod {
  cash('cash'),
  qrisStatic('qris_static');

  const PaymentMethod(this.apiValue);
  final String apiValue;

  String get label => this == PaymentMethod.cash ? 'Tunai' : 'QRIS';

  static PaymentMethod fromApi(String value) {
    return value == 'cash' ? PaymentMethod.cash : PaymentMethod.qrisStatic;
  }
}

class SellerUser {
  const SellerUser({
    required this.id,
    required this.name,
    required this.role,
  });

  final int id;
  final String name;
  final String role;

  factory SellerUser.fromJson(Map<String, dynamic> json) {
    return SellerUser(
      id: (json['id'] as num).toInt(),
      name: json['name'] as String,
      role: json['role'] as String,
    );
  }
}

class AppVersionInfo {
  const AppVersionInfo({
    required this.latestVersion,
    this.downloadUrl,
  });

  final String latestVersion;
  final String? downloadUrl;

  factory AppVersionInfo.fromJson(Map<String, dynamic> json) {
    return AppVersionInfo(
      latestVersion: (json['latestVersion'] as String?) ?? '1.0.0',
      downloadUrl: json['downloadUrl'] as String?,
    );
  }
}

class SellerOrderToppingItem {
  const SellerOrderToppingItem({
    required this.id,
    this.toppingId,
    required this.nameSnapshot,
    required this.priceSnapshot,
    required this.qty,
    this.isCancelled = false,
    required this.subtotal,
  });

  final int id;
  final int? toppingId;
  final String nameSnapshot;
  final int priceSnapshot;
  final int qty;
  final bool isCancelled;
  final int subtotal;

  factory SellerOrderToppingItem.fromJson(Map<String, dynamic> json) {
    return SellerOrderToppingItem(
      id: (json['id'] as num).toInt(),
      toppingId: (json['toppingId'] as num?)?.toInt(),
      nameSnapshot: json['nameSnapshot'] as String,
      priceSnapshot: (json['priceSnapshot'] as num).toInt(),
      qty: (json['qty'] as num).toInt(),
      isCancelled: (json['isCancelled'] as bool?) ?? false,
      subtotal: (json['subtotal'] as num).toInt(),
    );
  }

  SellerOrderToppingItem copyWith({bool? isCancelled, int? subtotal}) {
    return SellerOrderToppingItem(
      id: id,
      toppingId: toppingId,
      nameSnapshot: nameSnapshot,
      priceSnapshot: priceSnapshot,
      qty: qty,
      isCancelled: isCancelled ?? this.isCancelled,
      subtotal: subtotal ?? this.subtotal,
    );
  }
}

class SellerOrderItem {
  const SellerOrderItem({
    required this.id,
    this.kind = 'menu',
    this.menuId,
    this.toppingId,
    required this.nameSnapshot,
    required this.priceSnapshot,
    required this.qty,
    this.note,
    this.isCancelled = false,
    this.subtotal = 0,
    this.toppings = const [],
  });

  final int id;
  final String kind;
  final int? menuId;
  final int? toppingId;
  final String nameSnapshot;
  final int priceSnapshot;
  final int qty;
  final String? note;
  final bool isCancelled;
  final int subtotal;
  final List<SellerOrderToppingItem> toppings;

  String? get toppingsText {
    if (toppings.isEmpty) return null;
    return toppings
        .map(
          (t) =>
              '+ ${t.qty}x ${t.nameSnapshot}${t.isCancelled ? ' (Dibatalkan)' : ''}',
        )
        .join(', ');
  }

  factory SellerOrderItem.fromJson(Map<String, dynamic> json) {
    final rawToppings = (json['toppings'] as List<dynamic>?) ?? const [];
    return SellerOrderItem(
      id: (json['id'] as num).toInt(),
      kind: (json['kind'] as String?) ?? 'menu',
      menuId: (json['menuId'] as num?)?.toInt(),
      toppingId: (json['toppingId'] as num?)?.toInt(),
      nameSnapshot: json['nameSnapshot'] as String,
      priceSnapshot: (json['priceSnapshot'] as num).toInt(),
      qty: (json['qty'] as num).toInt(),
      note: json['note'] as String?,
      isCancelled: (json['isCancelled'] as bool?) ?? false,
      subtotal: (json['subtotal'] as num?)?.toInt() ?? 0,
      toppings: rawToppings
          .map(
            (t) => SellerOrderToppingItem.fromJson(t as Map<String, dynamic>),
          )
          .toList(),
    );
  }

  SellerOrderItem copyWith({
    bool? isCancelled,
    int? subtotal,
    List<SellerOrderToppingItem>? toppings,
  }) {
    return SellerOrderItem(
      id: id,
      kind: kind,
      menuId: menuId,
      toppingId: toppingId,
      nameSnapshot: nameSnapshot,
      priceSnapshot: priceSnapshot,
      qty: qty,
      note: note,
      isCancelled: isCancelled ?? this.isCancelled,
      subtotal: subtotal ?? this.subtotal,
      toppings: toppings ?? this.toppings,
    );
  }
}

class SellerOrder {
  const SellerOrder({
    required this.id,
    required this.billId,
    this.billPublicId = '',
    this.billStatus = BillStatus.open,
    this.tableId = 0,
    required this.tableNumber,
    required this.customerName,
    required this.status,
    this.note,
    this.subtotal = 0,
    required this.createdAt,
    this.createdAtLabel = '',
    this.acceptedAt,
    this.deliveredAt,
    required this.items,
  });

  final int id;
  final int billId;
  final String billPublicId;
  final BillStatus billStatus;
  final int tableId;
  final int tableNumber;
  final String customerName;
  final SellerOrderStatus status;
  final String? note;
  final int subtotal;
  final DateTime createdAt;
  final String createdAtLabel;
  final DateTime? acceptedAt;
  final DateTime? deliveredAt;
  final List<SellerOrderItem> items;

  int get minutesAgo =>
      DateTime.now().difference(createdAt).inMinutes.clamp(0, 999999);

  String get timeAgoLabel {
    final mins = minutesAgo;
    final rel = mins <= 0 ? 'Baru saja' : '$mins menit lalu';
    if (createdAtLabel.isNotEmpty) {
      return '$createdAtLabel · $rel';
    }
    return rel;
  }

  factory SellerOrder.fromJson(Map<String, dynamic> json) {
    final rawItems = (json['items'] as List<dynamic>?) ?? const [];
    return SellerOrder(
      id: (json['id'] as num).toInt(),
      billId: (json['billId'] as num).toInt(),
      billPublicId: (json['billPublicId'] as String?) ?? '',
      billStatus: BillStatus.fromApi((json['billStatus'] as String?) ?? 'open'),
      tableId: (json['tableId'] as num?)?.toInt() ?? 0,
      tableNumber: (json['tableNumber'] as num).toInt(),
      customerName: json['customerName'] as String,
      status: SellerOrderStatus.fromApi(json['status'] as String),
      note: json['note'] as String?,
      subtotal: (json['subtotal'] as num?)?.toInt() ?? 0,
      createdAt: DateTime.parse(json['createdAt'] as String),
      createdAtLabel: (json['createdAtLabel'] as String?) ?? '',
      acceptedAt: json['acceptedAt'] != null
          ? DateTime.parse(json['acceptedAt'] as String)
          : null,
      deliveredAt: json['deliveredAt'] != null
          ? DateTime.parse(json['deliveredAt'] as String)
          : null,
      items: rawItems
          .map((item) => SellerOrderItem.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  SellerOrder copyWith({
    SellerOrderStatus? status,
    BillStatus? billStatus,
    List<SellerOrderItem>? items,
  }) {
    return SellerOrder(
      id: id,
      billId: billId,
      billPublicId: billPublicId,
      billStatus: billStatus ?? this.billStatus,
      tableId: tableId,
      tableNumber: tableNumber,
      customerName: customerName,
      status: status ?? this.status,
      note: note,
      subtotal: subtotal,
      createdAt: createdAt,
      createdAtLabel: createdAtLabel,
      acceptedAt: acceptedAt,
      deliveredAt: deliveredAt,
      items: items ?? this.items,
    );
  }
}

class SellerBillPayment {
  const SellerBillPayment({
    required this.id,
    required this.method,
    required this.amount,
    required this.recordedBy,
    required this.paidAt,
    required this.paidAtLabel,
  });

  final int id;
  final PaymentMethod method;
  final int amount;
  final int recordedBy;
  final DateTime paidAt;
  final String paidAtLabel;

  factory SellerBillPayment.fromJson(Map<String, dynamic> json) {
    return SellerBillPayment(
      id: (json['id'] as num).toInt(),
      method: PaymentMethod.fromApi(json['method'] as String),
      amount: (json['amount'] as num).toInt(),
      recordedBy: (json['recordedBy'] as num).toInt(),
      paidAt: DateTime.parse(json['paidAt'] as String),
      paidAtLabel: (json['paidAtLabel'] as String?) ?? '',
    );
  }
}

class SellerBillOrder {
  const SellerBillOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    this.note,
    required this.subtotal,
    required this.createdAt,
    required this.createdAtLabel,
    required this.items,
  });

  final int id;
  final int orderNumber;
  final SellerOrderStatus status;
  final String? note;
  final int subtotal;
  final DateTime createdAt;
  final String createdAtLabel;
  final List<SellerOrderItem> items;

  factory SellerBillOrder.fromJson(Map<String, dynamic> json) {
    final rawItems = (json['items'] as List<dynamic>?) ?? const [];
    return SellerBillOrder(
      id: (json['id'] as num).toInt(),
      orderNumber: (json['orderNumber'] as num).toInt(),
      status: SellerOrderStatus.fromApi(json['status'] as String),
      note: json['note'] as String?,
      subtotal: (json['subtotal'] as num).toInt(),
      createdAt: DateTime.parse(json['createdAt'] as String),
      createdAtLabel: (json['createdAtLabel'] as String?) ?? '',
      items: rawItems
          .map((item) => SellerOrderItem.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }
}

class SellerBillSummary {
  const SellerBillSummary({
    required this.id,
    this.publicId = '',
    this.tableId = 0,
    required this.tableNumber,
    required this.customerName,
    this.status = BillStatus.open,
    required this.totalAmount,
    required this.paidAmount,
    required this.remainingAmount,
    this.changeAmount = 0,
    this.hasPendingOrders = false,
    this.orderCount = 0,
    required this.createdAt,
    this.closedAt,
  });

  final int id;
  final String publicId;
  final int tableId;
  final int tableNumber;
  final String customerName;
  final BillStatus status;
  final int totalAmount;
  final int paidAmount;
  final int remainingAmount;
  final int changeAmount;
  final bool hasPendingOrders;
  final int orderCount;
  final DateTime createdAt;
  final DateTime? closedAt;

  bool get isClosed => status != BillStatus.open;

  factory SellerBillSummary.fromJson(Map<String, dynamic> json) {
    return SellerBillSummary(
      id: (json['id'] as num).toInt(),
      publicId: (json['publicId'] as String?) ?? '',
      tableId: (json['tableId'] as num?)?.toInt() ?? 0,
      tableNumber: (json['tableNumber'] as num).toInt(),
      customerName: json['customerName'] as String,
      status: BillStatus.fromApi((json['status'] as String?) ?? 'open'),
      totalAmount: (json['totalAmount'] as num).toInt(),
      paidAmount: (json['paidAmount'] as num).toInt(),
      remainingAmount: (json['remainingAmount'] as num).toInt(),
      changeAmount: (json['changeAmount'] as num?)?.toInt() ?? 0,
      hasPendingOrders: (json['hasPendingOrders'] as bool?) ?? false,
      orderCount: (json['orderCount'] as num?)?.toInt() ?? 0,
      createdAt: DateTime.parse(json['createdAt'] as String),
      closedAt: json['closedAt'] != null
          ? DateTime.parse(json['closedAt'] as String)
          : null,
    );
  }
}

class SellerBillDetail extends SellerBillSummary {
  const SellerBillDetail({
    required super.id,
    super.publicId,
    super.tableId,
    required super.tableNumber,
    required super.customerName,
    super.status,
    required super.totalAmount,
    required super.paidAmount,
    required super.remainingAmount,
    super.changeAmount,
    super.hasPendingOrders,
    super.orderCount,
    required super.createdAt,
    super.closedAt,
    required this.orders,
    required this.payments,
  });

  final List<SellerBillOrder> orders;
  final List<SellerBillPayment> payments;

  factory SellerBillDetail.fromJson(Map<String, dynamic> json) {
    final rawOrders = (json['orders'] as List<dynamic>?) ?? const [];
    final rawPayments = (json['payments'] as List<dynamic>?) ?? const [];
    return SellerBillDetail(
      id: (json['id'] as num).toInt(),
      publicId: (json['publicId'] as String?) ?? '',
      tableId: (json['tableId'] as num?)?.toInt() ?? 0,
      tableNumber: (json['tableNumber'] as num).toInt(),
      customerName: json['customerName'] as String,
      status: BillStatus.fromApi((json['status'] as String?) ?? 'open'),
      totalAmount: (json['totalAmount'] as num).toInt(),
      paidAmount: (json['paidAmount'] as num).toInt(),
      remainingAmount: (json['remainingAmount'] as num).toInt(),
      changeAmount: (json['changeAmount'] as num?)?.toInt() ?? 0,
      hasPendingOrders: (json['hasPendingOrders'] as bool?) ?? false,
      orderCount: (json['orderCount'] as num?)?.toInt() ?? 0,
      createdAt: DateTime.parse(json['createdAt'] as String),
      closedAt: json['closedAt'] != null
          ? DateTime.parse(json['closedAt'] as String)
          : null,
      orders: rawOrders
          .map((o) => SellerBillOrder.fromJson(o as Map<String, dynamic>))
          .toList(),
      payments: rawPayments
          .map((p) => SellerBillPayment.fromJson(p as Map<String, dynamic>))
          .toList(),
    );
  }
}

class DailyReportMethodSummary {
  const DailyReportMethodSummary({
    required this.method,
    required this.totalAmount,
    required this.count,
  });

  final PaymentMethod method;
  final int totalAmount;
  final int count;

  factory DailyReportMethodSummary.fromJson(Map<String, dynamic> json) {
    return DailyReportMethodSummary(
      method: PaymentMethod.fromApi(json['method'] as String),
      totalAmount: (json['totalAmount'] as num).toInt(),
      count: (json['count'] as num).toInt(),
    );
  }
}

class DailyReportPayment {
  const DailyReportPayment({
    required this.id,
    required this.billId,
    required this.billPublicId,
    required this.billStatus,
    required this.tableId,
    required this.tableNumber,
    required this.customerName,
    required this.method,
    required this.amount,
    required this.paidAt,
    required this.paidAtLabel,
  });

  final int id;
  final int billId;
  final String billPublicId;
  final BillStatus billStatus;
  final int tableId;
  final int tableNumber;
  final String customerName;
  final PaymentMethod method;
  final int amount;
  final DateTime paidAt;
  final String paidAtLabel;

  factory DailyReportPayment.fromJson(Map<String, dynamic> json) {
    return DailyReportPayment(
      id: (json['id'] as num).toInt(),
      billId: (json['billId'] as num).toInt(),
      billPublicId: (json['billPublicId'] as String?) ?? '',
      billStatus: BillStatus.fromApi((json['billStatus'] as String?) ?? 'open'),
      tableId: (json['tableId'] as num?)?.toInt() ?? 0,
      tableNumber: (json['tableNumber'] as num).toInt(),
      customerName: json['customerName'] as String,
      method: PaymentMethod.fromApi(json['method'] as String),
      amount: (json['amount'] as num).toInt(),
      paidAt: DateTime.parse(json['paidAt'] as String),
      paidAtLabel: (json['paidAtLabel'] as String?) ?? '',
    );
  }
}

class DailyReportData {
  const DailyReportData({
    required this.date,
    required this.timezone,
    required this.totalAmount,
    required this.paymentCount,
    required this.cashSummary,
    required this.qrisSummary,
    required this.payments,
  });

  final String date;
  final String timezone;
  final int totalAmount;
  final int paymentCount;
  final DailyReportMethodSummary cashSummary;
  final DailyReportMethodSummary qrisSummary;
  final List<DailyReportPayment> payments;

  factory DailyReportData.fromJson(Map<String, dynamic> json) {
    final byMethod = json['byMethod'] as Map<String, dynamic>;
    final rawPayments = (json['payments'] as List<dynamic>?) ?? const [];
    return DailyReportData(
      date: json['date'] as String,
      timezone: (json['timezone'] as String?) ?? 'Asia/Jakarta',
      totalAmount: (json['totalAmount'] as num).toInt(),
      paymentCount: (json['paymentCount'] as num).toInt(),
      cashSummary: DailyReportMethodSummary.fromJson(
        byMethod['cash'] as Map<String, dynamic>,
      ),
      qrisSummary: DailyReportMethodSummary.fromJson(
        byMethod['qris_static'] as Map<String, dynamic>,
      ),
      payments: rawPayments
          .map((p) => DailyReportPayment.fromJson(p as Map<String, dynamic>))
          .toList(),
    );
  }
}

class SellerCategory {
  const SellerCategory({
    required this.id,
    required this.name,
    this.sortOrder = 0,
    this.isHidden = false,
  });

  final int id;
  final String name;
  final int sortOrder;
  final bool isHidden;

  factory SellerCategory.fromJson(Map<String, dynamic> json) {
    return SellerCategory(
      id: (json['id'] as num).toInt(),
      name: json['name'] as String,
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      isHidden: (json['isHidden'] as bool?) ?? false,
    );
  }

  SellerCategory copyWith({String? name, int? sortOrder, bool? isHidden}) {
    return SellerCategory(
      id: id,
      name: name ?? this.name,
      sortOrder: sortOrder ?? this.sortOrder,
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

  factory SellerTopping.fromJson(Map<String, dynamic> json) {
    return SellerTopping(
      id: (json['id'] as num).toInt(),
      name: json['name'] as String,
      price: (json['price'] as num).toInt(),
      isAvailable: (json['isAvailable'] as bool?) ?? true,
      isHidden: (json['isHidden'] as bool?) ?? false,
    );
  }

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
    this.photoPath,
    this.isAvailable = true,
    this.isHidden = false,
    this.toppingIds = const [],
  });

  final int id;
  final int categoryId;
  final String name;
  final int price;
  final String? photoPath;
  final bool isAvailable;
  final bool isHidden;
  final List<int> toppingIds;

  factory SellerMenuItem.fromJson(Map<String, dynamic> json) {
    final rawToppingIds =
        (json['allowedToppingIds'] as List<dynamic>?) ??
        (json['toppingIds'] as List<dynamic>?) ??
        const [];
    return SellerMenuItem(
      id: (json['id'] as num).toInt(),
      categoryId: (json['categoryId'] as num).toInt(),
      name: json['name'] as String,
      price: (json['price'] as num).toInt(),
      photoPath: json['photoPath'] as String?,
      isAvailable: (json['isAvailable'] as bool?) ?? true,
      isHidden: (json['isHidden'] as bool?) ?? false,
      toppingIds: rawToppingIds.map((e) => (e as num).toInt()).toList(),
    );
  }

  SellerMenuItem copyWith({
    int? categoryId,
    String? name,
    int? price,
    String? photoPath,
    bool clearPhotoPath = false,
    bool? isAvailable,
    bool? isHidden,
    List<int>? toppingIds,
  }) {
    return SellerMenuItem(
      id: id,
      categoryId: categoryId ?? this.categoryId,
      name: name ?? this.name,
      price: price ?? this.price,
      photoPath: clearPhotoPath ? null : (photoPath ?? this.photoPath),
      isAvailable: isAvailable ?? this.isAvailable,
      isHidden: isHidden ?? this.isHidden,
      toppingIds: toppingIds ?? this.toppingIds,
    );
  }
}
