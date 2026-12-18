import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wptmd_seller/config/api_config.dart';
import 'package:wptmd_seller/models/seller_models.dart';
import 'package:wptmd_seller/services/seller_api_service.dart';
import 'package:wptmd_seller/services/token_storage.dart';
import 'package:wptmd_seller/state/seller_provider.dart';

void main() {
  final rawUrl = ApiConfig.rawBaseUrl;
  final hasExplicitUrl =
      const bool.hasEnvironment('API_BASE_URL') && rawUrl.trim().isNotEmpty;
  const sellerPin = String.fromEnvironment('SELLER_PIN', defaultValue: '1234');

  test(
    'Fase 4 live E2E: customer scan order -> seller PIN login -> accept -> deliver -> pay -> close bill -> report -> menu toggle',
    () async {
      final storage = MemoryTokenStorage();
      final api = DioSellerApiService(
        tokenStorage: storage,
        baseUrl: ApiConfig.apiBaseUrl,
      );

      // 1. Customer scans QR meja 1 and submits an order
      final publicDio = Dio(BaseOptions(baseUrl: ApiConfig.apiBaseUrl));
      final menuRes = await publicDio.get('/public/m/MDW-M01-8K2P');
      final menuData = menuRes.data as Map<String, dynamic>;
      final publicMenus = menuData['menus'] as List<dynamic>;
      final firstMenu = publicMenus.first as Map<String, dynamic>;
      final menuId = (firstMenu['id'] as num).toInt();

      final idempotencyKey =
          'f4-live-${DateTime.now().millisecondsSinceEpoch}';
      final orderCreateRes = await publicDio.post(
        '/public/m/MDW-M01-8K2P/orders',
        data: {
          'customerName': 'Uji Fase 4',
          'idempotencyKey': idempotencyKey,
          'items': [
            {'kind': 'menu', 'menuId': menuId, 'qty': 1},
          ],
        },
      );
      final createdBody = orderCreateRes.data as Map<String, dynamic>;
      final createdOrderId =
          ((createdBody['order'] as Map<String, dynamic>)['id'] as num).toInt();

      // 2. Seller logs in via PIN using real Riverpod SellerNotifier + DioSellerApiService
      final container = ProviderContainer(
        overrides: [
          tokenStorageProvider.overrideWithValue(storage),
          sellerApiServiceProvider.overrideWithValue(api),
        ],
      );
      addTearDown(container.dispose);

      final notifier = container.read(sellerProvider.notifier);
      await notifier.initialize();
      expect(container.read(sellerProvider).isAuthenticated, isFalse);

      final loginErr = await notifier.loginWithPin(sellerPin);
      expect(loginErr, isNull);
      expect(container.read(sellerProvider).isAuthenticated, isTrue);
      expect(await storage.readToken(), isNotEmpty);

      // 3. Seller sees the new pending order, accepts it, and marks it delivered
      final activeOrders = container.read(sellerProvider).activeOrders;
      final targetOrder = activeOrders.firstWhere(
        (o) => o.id == createdOrderId,
      );
      expect(targetOrder.status, SellerOrderStatus.pending);
      expect(targetOrder.customerName, 'Uji Fase 4');

      expect(await notifier.acceptOrder(targetOrder.id), isNull);
      expect(
        container
            .read(sellerProvider)
            .activeOrders
            .firstWhere((o) => o.id == createdOrderId)
            .status,
        SellerOrderStatus.accepted,
      );

      expect(await notifier.deliverOrder(targetOrder.id), isNull);
      expect(
        container
            .read(sellerProvider)
            .activeOrders
            .any((o) => o.id == createdOrderId),
        isFalse,
      );

      // 4. Seller opens the bill, records payment, and closes the bill
      expect(await notifier.loadBillDetail(targetOrder.billId), isNull);
      final billDetail =
          container.read(sellerProvider).billDetails[targetOrder.billId]!;
      expect(billDetail.remainingAmount, greaterThan(0));

      final payResult = await notifier.recordPayment(
        billDetail.id,
        PaymentMethod.qrisStatic,
        billDetail.remainingAmount,
      );
      expect(payResult.error, isNull);
      expect(payResult.bill!.remainingAmount, 0);

      expect(await notifier.closeBill(billDetail.id), isNull);
      final closedBill =
          container.read(sellerProvider).billDetails[targetOrder.billId]!;
      expect(closedBill.status, BillStatus.closed);

      // 5. Daily report reflects today's payment
      final now = DateTime.now();
      final today =
          '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
      await notifier.loadDailyReport(today);
      final report = container.read(sellerProvider).dailyReport;
      expect(report, isNotNull);
      expect(report!.totalAmount, greaterThanOrEqualTo(billDetail.totalAmount));

      // 6. Seller toggles menu availability (Habis -> Ada)
      final sellerMenu = container.read(sellerProvider).menus.first;
      final originalAvail = sellerMenu.isAvailable;
      expect(await notifier.toggleMenuAvailability(sellerMenu), isNull);
      final toggledMenu = container
          .read(sellerProvider)
          .menus
          .firstWhere((m) => m.id == sellerMenu.id);
      expect(toggledMenu.isAvailable, !originalAvail);
      expect(await notifier.toggleMenuAvailability(toggledMenu), isNull);

      // 7. Seller logs out and token is cleared
      await notifier.logout();
      expect(container.read(sellerProvider).isAuthenticated, isFalse);
      expect(await storage.readToken(), isNull);
    },
    skip: !hasExplicitUrl
        ? 'Set --dart-define=API_BASE_URL=http://127.0.0.1:3000 to run live E2E test'
        : false,
  );
}
