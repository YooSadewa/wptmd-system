import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seller_models.dart';
import '../services/seller_api_service.dart';
import '../services/token_storage.dart';

const String kSellerAppVersion = '1.0.0';

final tokenStorageProvider = Provider<TokenStorage>((ref) {
  return SecureTokenStorage();
});

final sellerApiServiceProvider = Provider<SellerApiService>((ref) {
  final tokenStorage = ref.watch(tokenStorageProvider);
  return DioSellerApiService(tokenStorage: tokenStorage);
});

class SellerState {
  const SellerState({
    this.isInitializing = true,
    this.isAuthenticated = false,
    this.isLoading = false,
    this.isOffline = false,
    this.hasNewAppVersion = false,
    this.appVersionInfo,
    this.sellerUser,
    this.orders = const [],
    this.bills = const [],
    this.billDetails = const {},
    this.categories = const [],
    this.toppings = const [],
    this.menus = const [],
    this.dailyReport,
    this.dailyReportLoading = false,
    this.dailyReportError,
    this.busyOrderIds = const {},
    this.busyMenuIds = const {},
    this.busyToppingIds = const {},
    this.busyCategoryIds = const {},
  });

  final bool isInitializing;
  final bool isAuthenticated;
  final bool isLoading;
  final bool isOffline;
  final bool hasNewAppVersion;
  final AppVersionInfo? appVersionInfo;
  final SellerUser? sellerUser;
  final List<SellerOrder> orders;
  final List<SellerBillSummary> bills;
  final Map<int, SellerBillDetail> billDetails;
  final List<SellerCategory> categories;
  final List<SellerTopping> toppings;
  final List<SellerMenuItem> menus;
  final DailyReportData? dailyReport;
  final bool dailyReportLoading;
  final String? dailyReportError;
  final Set<int> busyOrderIds;
  final Set<int> busyMenuIds;
  final Set<int> busyToppingIds;
  final Set<int> busyCategoryIds;

  List<SellerOrder> get activeOrders => orders
      .where(
        (o) =>
            o.status == SellerOrderStatus.pending ||
            o.status == SellerOrderStatus.accepted,
      )
      .toList()
    ..sort((a, b) {
      final timeCmp = a.createdAt.compareTo(b.createdAt);
      return timeCmp != 0 ? timeCmp : a.id.compareTo(b.id);
    });

  List<SellerBillSummary> get openBills =>
      bills.where((b) => !b.isClosed).toList()
        ..sort((a, b) {
          final timeCmp = a.createdAt.compareTo(b.createdAt);
          return timeCmp != 0 ? timeCmp : a.id.compareTo(b.id);
        });

  SellerState copyWith({
    bool? isInitializing,
    bool? isAuthenticated,
    bool? isLoading,
    bool? isOffline,
    bool? hasNewAppVersion,
    AppVersionInfo? appVersionInfo,
    SellerUser? sellerUser,
    bool clearSellerUser = false,
    List<SellerOrder>? orders,
    List<SellerBillSummary>? bills,
    Map<int, SellerBillDetail>? billDetails,
    List<SellerCategory>? categories,
    List<SellerTopping>? toppings,
    List<SellerMenuItem>? menus,
    DailyReportData? dailyReport,
    bool clearDailyReport = false,
    bool? dailyReportLoading,
    String? dailyReportError,
    bool clearDailyReportError = false,
    Set<int>? busyOrderIds,
    Set<int>? busyMenuIds,
    Set<int>? busyToppingIds,
    Set<int>? busyCategoryIds,
  }) {
    return SellerState(
      isInitializing: isInitializing ?? this.isInitializing,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      isOffline: isOffline ?? this.isOffline,
      hasNewAppVersion: hasNewAppVersion ?? this.hasNewAppVersion,
      appVersionInfo: appVersionInfo ?? this.appVersionInfo,
      sellerUser: clearSellerUser ? null : (sellerUser ?? this.sellerUser),
      orders: orders ?? this.orders,
      bills: bills ?? this.bills,
      billDetails: billDetails ?? this.billDetails,
      categories: categories ?? this.categories,
      toppings: toppings ?? this.toppings,
      menus: menus ?? this.menus,
      dailyReport: clearDailyReport ? null : (dailyReport ?? this.dailyReport),
      dailyReportLoading: dailyReportLoading ?? this.dailyReportLoading,
      dailyReportError: clearDailyReportError
          ? null
          : (dailyReportError ?? this.dailyReportError),
      busyOrderIds: busyOrderIds ?? this.busyOrderIds,
      busyMenuIds: busyMenuIds ?? this.busyMenuIds,
      busyToppingIds: busyToppingIds ?? this.busyToppingIds,
      busyCategoryIds: busyCategoryIds ?? this.busyCategoryIds,
    );
  }
}

class SellerNotifier extends Notifier<SellerState> {
  Timer? _pollingTimer;
  bool _initialized = false;
  bool _isPollingTick = false;

  SellerApiService get _api => ref.read(sellerApiServiceProvider);
  TokenStorage get _tokenStorage => ref.read(tokenStorageProvider);

  @override
  SellerState build() {
    ref.onDispose(() {
      _pollingTimer?.cancel();
      _pollingTimer = null;
    });

    if (!_initialized) {
      _initialized = true;
      Future.microtask(initialize);
    }

    return const SellerState();
  }

  Future<void> initialize() async {
    try {
      final token = await _tokenStorage.readToken();
      if (token == null || token.trim().isEmpty) {
        state = state.copyWith(isInitializing: false, isAuthenticated: false);
        return;
      }

      final user = await _api.getMe();
      state = state.copyWith(
        isInitializing: false,
        isAuthenticated: true,
        isOffline: false,
        sellerUser: user,
      );
      _startPolling();
      await refreshAll();
    } on ApiException catch (e) {
      if (e.isUnauthorized) {
        await _tokenStorage.deleteToken();
        state = state.copyWith(
          isInitializing: false,
          isAuthenticated: false,
          clearSellerUser: true,
        );
      } else {
        state = state.copyWith(
          isInitializing: false,
          isAuthenticated: true,
          isOffline: e.isNetworkError,
        );
        _startPolling();
      }
    } catch (_) {
      state = state.copyWith(
        isInitializing: false,
        isAuthenticated: false,
      );
    }
  }

  void _startPolling() {
    _pollingTimer?.cancel();
    _pollingTimer = Timer.periodic(
      const Duration(seconds: 10),
      (_) => _pollTick(),
    );
  }

  void _stopPolling() {
    _pollingTimer?.cancel();
    _pollingTimer = null;
  }

  Future<void> _pollTick() async {
    if (!state.isAuthenticated || _isPollingTick) return;
    _isPollingTick = true;
    try {
      await refreshOrdersAndBills(silent: true);
    } finally {
      _isPollingTick = false;
    }
  }

  Future<void> onAppResumed() async {
    if (!state.isAuthenticated) return;
    await refreshAll(silent: true);
  }

  Future<String?> loginWithPin(String pin) async {
    try {
      final result = await _api.loginWithPin(pin);
      await _tokenStorage.writeToken(result.token);
      state = state.copyWith(
        isInitializing: false,
        isAuthenticated: true,
        isOffline: false,
        sellerUser: result.user,
      );
      _startPolling();
      await refreshAll();
      return null;
    } on ApiException catch (e) {
      if (e.isNetworkError) {
        state = state.copyWith(isOffline: true);
      }
      return e.message;
    }
  }

  Future<void> logout() async {
    _stopPolling();
    await _api.logout();
    await _tokenStorage.deleteToken();
    state = const SellerState(isInitializing: false, isAuthenticated: false);
  }

  Future<void> _handleApiException(ApiException error) async {
    if (error.isUnauthorized) {
      _stopPolling();
      await _tokenStorage.deleteToken();
      state = const SellerState(isInitializing: false, isAuthenticated: false);
      return;
    }
    if (error.isNetworkError) {
      state = state.copyWith(isOffline: true);
    }
  }

  Future<String?> refreshAll({bool silent = false}) async {
    if (!state.isAuthenticated) return null;
    if (!silent) {
      state = state.copyWith(isLoading: true);
    }

    try {
      final results = await Future.wait([
        _api.getActiveOrders(),
        _api.getOpenBills(),
        _api.getCategories(),
        _api.getToppings(),
        _api.getMenus(),
      ]);

      state = state.copyWith(
        isLoading: false,
        isOffline: false,
        orders: results[0] as List<SellerOrder>,
        bills: results[1] as List<SellerBillSummary>,
        categories: results[2] as List<SellerCategory>,
        toppings: results[3] as List<SellerTopping>,
        menus: results[4] as List<SellerMenuItem>,
      );

      unawaited(_checkAppVersion());
      return null;
    } on ApiException catch (e) {
      state = state.copyWith(isLoading: false);
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<String?> refreshOrdersAndBills({bool silent = false}) async {
    if (!state.isAuthenticated) return null;
    if (!silent) {
      state = state.copyWith(isLoading: true);
    }

    try {
      final results = await Future.wait([
        _api.getActiveOrders(),
        _api.getOpenBills(),
      ]);

      state = state.copyWith(
        isLoading: false,
        isOffline: false,
        orders: results[0] as List<SellerOrder>,
        bills: results[1] as List<SellerBillSummary>,
      );
      return null;
    } on ApiException catch (e) {
      state = state.copyWith(isLoading: false);
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<void> _checkAppVersion() async {
    try {
      final info = await _api.getAppVersion();
      final hasNewer =
          info.latestVersion.trim().isNotEmpty &&
          info.latestVersion.trim() != kSellerAppVersion;
      state = state.copyWith(
        hasNewAppVersion: hasNewer,
        appVersionInfo: info,
      );
    } on ApiException {
      // Non-critical check; ignore errors.
    }
  }

  Future<String?> _runOrderAction(
    int orderId,
    Future<SellerOrder> Function() call,
  ) async {
    if (state.busyOrderIds.contains(orderId)) return null;
    state = state.copyWith(busyOrderIds: {...state.busyOrderIds, orderId});
    try {
      final updatedOrder = await call();
      final nextOrders = state.orders
          .map((o) => o.id == updatedOrder.id ? updatedOrder : o)
          .toList();
      state = state.copyWith(isOffline: false, orders: nextOrders);
      await refreshOrdersAndBills(silent: true);
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyOrderIds}..remove(orderId);
      state = state.copyWith(busyOrderIds: nextBusy);
    }
  }

  Future<String?> acceptOrder(int orderId) =>
      _runOrderAction(orderId, () => _api.updateOrderStatus(orderId, SellerOrderAction.accept));

  Future<String?> rejectOrder(int orderId) =>
      _runOrderAction(orderId, () => _api.updateOrderStatus(orderId, SellerOrderAction.reject));

  Future<String?> deliverOrder(int orderId) =>
      _runOrderAction(orderId, () => _api.updateOrderStatus(orderId, SellerOrderAction.deliver));

  Future<String?> cancelOrderItem(int orderId, int itemId) =>
      _runOrderAction(orderId, () => _api.cancelOrderItem(itemId));

  Future<String?> loadBillDetail(int billId) async {
    try {
      final detail = await _api.getBillDetail(billId);
      state = state.copyWith(
        isOffline: false,
        billDetails: {...state.billDetails, billId: detail},
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<({SellerBillDetail? bill, String? error})> recordPayment(
    int billId,
    PaymentMethod method,
    int amount,
  ) async {
    if (amount <= 0) {
      return (bill: null, error: 'Nominal pembayaran harus lebih dari 0.');
    }
    try {
      final updated = await _api.recordPayment(
        billId,
        method: method,
        amount: amount,
      );
      state = state.copyWith(
        isOffline: false,
        billDetails: {...state.billDetails, billId: updated},
      );
      await refreshOrdersAndBills(silent: true);
      return (bill: updated, error: null);
    } on ApiException catch (e) {
      await _handleApiException(e);
      return (bill: null, error: e.message);
    }
  }

  Future<String?> closeBill(int billId) async {
    try {
      final closed = await _api.closeBill(billId);
      final nextDetails = {...state.billDetails, billId: closed};
      final nextBills = state.bills
          .where((b) => b.id != billId)
          .toList();
      state = state.copyWith(
        isOffline: false,
        bills: nextBills,
        billDetails: nextDetails,
      );
      await refreshOrdersAndBills(silent: true);
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<void> loadDailyReport(String dateYyyyMmDd) async {
    state = state.copyWith(
      dailyReportLoading: true,
      clearDailyReportError: true,
    );
    try {
      final report = await _api.getDailyReport(dateYyyyMmDd);
      state = state.copyWith(
        isOffline: false,
        dailyReport: report,
        dailyReportLoading: false,
      );
    } on ApiException catch (e) {
      await _handleApiException(e);
      state = state.copyWith(
        dailyReportLoading: false,
        dailyReportError: e.message,
      );
    }
  }

  Future<String?> toggleMenuAvailability(SellerMenuItem item) async {
    if (state.busyMenuIds.contains(item.id)) return null;
    state = state.copyWith(busyMenuIds: {...state.busyMenuIds, item.id});
    try {
      final updated = await _api.updateMenu(
        item.id,
        isAvailable: !item.isAvailable,
      );
      state = state.copyWith(
        isOffline: false,
        menus: state.menus.map((m) => m.id == updated.id ? updated : m).toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyMenuIds}..remove(item.id);
      state = state.copyWith(busyMenuIds: nextBusy);
    }
  }

  Future<String?> toggleMenuHidden(SellerMenuItem item) async {
    if (state.busyMenuIds.contains(item.id)) return null;
    state = state.copyWith(busyMenuIds: {...state.busyMenuIds, item.id});
    try {
      final updated = await _api.updateMenu(
        item.id,
        isHidden: !item.isHidden,
      );
      state = state.copyWith(
        isOffline: false,
        menus: state.menus.map((m) => m.id == updated.id ? updated : m).toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyMenuIds}..remove(item.id);
      state = state.copyWith(busyMenuIds: nextBusy);
    }
  }

  Future<String?> saveMenu({
    int? existingId,
    required String name,
    required int price,
    required int categoryId,
    required List<int> toppingIds,
    String? photoFilePath,
    bool removePhoto = false,
  }) async {
    try {
      if (existingId == null) {
        final created = await _api.createMenu(
          categoryId: categoryId,
          name: name,
          price: price,
          toppingIds: toppingIds,
          photoFilePath: photoFilePath,
        );
        state = state.copyWith(
          isOffline: false,
          menus: [...state.menus, created],
        );
        return null;
      }

      final updated = await _api.updateMenu(
        existingId,
        categoryId: categoryId,
        name: name,
        price: price,
        toppingIds: toppingIds,
        photoFilePath: photoFilePath,
        removePhoto: removePhoto,
      );
      state = state.copyWith(
        isOffline: false,
        menus: state.menus.map((m) => m.id == updated.id ? updated : m).toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<String?> toggleToppingAvailability(SellerTopping topping) async {
    if (state.busyToppingIds.contains(topping.id)) return null;
    state = state.copyWith(
      busyToppingIds: {...state.busyToppingIds, topping.id},
    );
    try {
      final updated = await _api.updateTopping(
        topping.id,
        isAvailable: !topping.isAvailable,
      );
      state = state.copyWith(
        isOffline: false,
        toppings: state.toppings
            .map((t) => t.id == updated.id ? updated : t)
            .toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyToppingIds}..remove(topping.id);
      state = state.copyWith(busyToppingIds: nextBusy);
    }
  }

  Future<String?> toggleToppingHidden(SellerTopping topping) async {
    if (state.busyToppingIds.contains(topping.id)) return null;
    state = state.copyWith(
      busyToppingIds: {...state.busyToppingIds, topping.id},
    );
    try {
      final updated = await _api.updateTopping(
        topping.id,
        isHidden: !topping.isHidden,
      );
      state = state.copyWith(
        isOffline: false,
        toppings: state.toppings
            .map((t) => t.id == updated.id ? updated : t)
            .toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyToppingIds}..remove(topping.id);
      state = state.copyWith(busyToppingIds: nextBusy);
    }
  }

  Future<String?> saveTopping({
    int? existingId,
    required String name,
    required int price,
  }) async {
    try {
      if (existingId == null) {
        final created = await _api.createTopping(name: name, price: price);
        state = state.copyWith(
          isOffline: false,
          toppings: [...state.toppings, created],
        );
        return null;
      }

      final updated = await _api.updateTopping(
        existingId,
        name: name,
        price: price,
      );
      state = state.copyWith(
        isOffline: false,
        toppings: state.toppings
            .map((t) => t.id == updated.id ? updated : t)
            .toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    }
  }

  Future<String?> toggleCategoryHidden(SellerCategory category) async {
    if (state.busyCategoryIds.contains(category.id)) return null;
    state = state.copyWith(
      busyCategoryIds: {...state.busyCategoryIds, category.id},
    );
    try {
      final updated = await _api.updateCategory(
        category.id,
        isHidden: !category.isHidden,
      );
      state = state.copyWith(
        isOffline: false,
        categories: state.categories
            .map((c) => c.id == updated.id ? updated : c)
            .toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    } finally {
      final nextBusy = {...state.busyCategoryIds}..remove(category.id);
      state = state.copyWith(busyCategoryIds: nextBusy);
    }
  }

  Future<String?> saveCategory({
    int? existingId,
    required String name,
  }) async {
    try {
      if (existingId == null) {
        final created = await _api.createCategory(name: name);
        state = state.copyWith(
          isOffline: false,
          categories: [...state.categories, created],
        );
        return null;
      }

      final updated = await _api.updateCategory(existingId, name: name);
      state = state.copyWith(
        isOffline: false,
        categories: state.categories
            .map((c) => c.id == updated.id ? updated : c)
            .toList(),
      );
      return null;
    } on ApiException catch (e) {
      await _handleApiException(e);
      return e.message;
    }
  }
}

final sellerProvider = NotifierProvider<SellerNotifier, SellerState>(
  SellerNotifier.new,
);
