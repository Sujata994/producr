import AppIntents
import CoreSpotlight
import Foundation
import ProducrPlatform

/// Connects the shared intents to the JS runtime and keeps Siri and Spotlight in step with the catalog.
enum ProducrIntentsBridge {
  private static var refresh: Task<Void, Never>?

  static func install() {
    ProducrIntentDispatch.handler = { request in
      do {
        return try await ProducrAppEvents.shared.dispatchIntent(request)
      } catch is ProducrAppEvents.IntentTimeout {
        throw ProducrIntentError.timedOut
      }
    }
    NotificationCenter.default.addObserver(
      forName: ProducrAppEvents.intentCatalogDidChange,
      object: nil,
      queue: .main
    ) { _ in
      MainActor.assumeIsolated {
        // One refresh at a time, so an older catalog never re-indexes after a newer one.
        refresh = Task { [previous = refresh] in
          await previous?.value
          await catalogDidChange()
        }
      }
    }
  }

  private static func catalogDidChange() async {
    ProducrAppShortcuts.updateAppShortcutParameters()
    if #available(iOS 18.0, *) {
      let threads = ProducrIntentCatalog.load().threads.map(ThreadEntity.init)
      try? await CSSearchableIndex.default().deleteAppEntities(ofType: ThreadEntity.self)
      try? await CSSearchableIndex.default().indexAppEntities(threads)
    }
  }
}
