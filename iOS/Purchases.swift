import Foundation
import StoreKit

final class Purchases: NSObject, SKProductsRequestDelegate, SKPaymentTransactionObserver {
  private var products: [String: SKProduct] = [:]
  private var request: SKProductsRequest?
  private var catalog: Response?
  private var purchase: Response?
  private var pendingProduct: String?
  private var restore: Response?
  private var checking = Set<String>()
  var updated: (() -> Void)?

  func handle(_ action: String, _ body: [String: Any], _ reply: @escaping Response) {
    switch action {
    case "products":
      guard let ids = body["ids"] as? [String], request == nil else {
        reply(nil, "busy")
        return
      }
      catalog = reply
      request = SKProductsRequest(productIdentifiers: Set(ids))
      request?.delegate = self
      request?.start()
    case "buy":
      guard purchase == nil, let id = body["id"] as? String, let product = products[id],
        let uid = body["uid"] as? String, UUID(uuidString: uid) != nil,
        SKPaymentQueue.canMakePayments()
      else {
        reply(nil, "store")
        return
      }
      pendingProduct = id
      purchase = reply
      let payment = SKMutablePayment(product: product)
      payment.applicationUsername = uid
      SKPaymentQueue.default().add(payment)
    case "restore":
      guard restore == nil else {
        reply(nil, "busy")
        return
      }
      restore = reply
      retry()
      SKPaymentQueue.default().restoreCompletedTransactions()
    default: reply(nil, "invalid")
    }
  }

  func productsRequest(_ request: SKProductsRequest, didReceive response: SKProductsResponse) {
    DispatchQueue.main.async {
      var prices: [String: String] = [:]
      for product in response.products {
        let formatter = NumberFormatter()
        formatter.numberStyle = .currency
        formatter.locale = product.priceLocale
        self.products[product.productIdentifier] = product
        prices[product.productIdentifier] = formatter.string(from: product.price)
      }
      self.catalog?(prices, prices.isEmpty ? "store" : nil)
      self.catalog = nil
      self.request = nil
    }
  }

  func request(_ request: SKRequest, didFailWithError error: Error) {
    DispatchQueue.main.async {
      self.catalog?(nil, "store")
      self.catalog = nil
      self.request = nil
    }
  }

  func retry() {
    let queue = SKPaymentQueue.default()
    paymentQueue(queue, updatedTransactions: queue.transactions)
  }

  func paymentQueueRestoreCompletedTransactionsFinished(_ queue: SKPaymentQueue) {
    restore?(true, nil)
    restore = nil
  }

  func paymentQueue(
    _ queue: SKPaymentQueue, restoreCompletedTransactionsFailedWithError error: Error
  ) {
    restore?(nil, "store")
    restore = nil
  }

  private func complete(_ transaction: SKPaymentTransaction, verified: Bool) {
    guard pendingProduct == transaction.payment.productIdentifier else { return }
    purchase?(["verified": verified], verified ? nil : "receipt")
    purchase = nil
    pendingProduct = nil
  }

  func paymentQueue(
    _ queue: SKPaymentQueue, updatedTransactions transactions: [SKPaymentTransaction]
  ) {
    for tx in transactions {
      switch tx.transactionState {
      case .failed:
        queue.finishTransaction(tx)
        complete(tx, verified: false)
      case .purchased, .restored:
        verify(tx)
      case .deferred: complete(tx, verified: false)
      default: break
      }
    }
  }

  private func verify(_ tx: SKPaymentTransaction) {
    let token = Session.token
    guard !token.isEmpty, let id = tx.original?.transactionIdentifier ?? tx.transactionIdentifier,
      checking.insert(id).inserted
    else { return }
    var request = URLRequest(url: BemiController.origin.appendingPathComponent("api/purchase"))
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
    request.httpBody = try? JSONSerialization.data(withJSONObject: [
      "product": tx.payment.productIdentifier, "transaction": id,
    ])
    URLSession.shared.dataTask(with: request) { data, response, _ in
      DispatchQueue.main.async {
        self.checking.remove(id)
        // 仅完成服务器已验签、已入账且交易号一致的订单，其余留在队列补验。
        guard (response as? HTTPURLResponse)?.statusCode == 200, let data,
          let result = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          result["verified"] as? Bool == true, result["transaction"] as? String == id
        else {
          NSLog("Bemi 验单未通过，保留交易")
          self.complete(tx, verified: false)
          return
        }
        SKPaymentQueue.default().finishTransaction(tx)
        self.complete(tx, verified: true)
        self.updated?()
      }
    }.resume()
  }
}
