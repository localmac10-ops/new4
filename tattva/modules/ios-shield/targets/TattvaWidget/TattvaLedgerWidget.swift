import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Timeline

struct TattvaLedgerEntry: TimelineEntry {
  let date: Date
  /// Nil until the app has synced once.
  let state: TattvaWidgetState?
  /// False once the synced "today" label belongs to an earlier day.
  let showsToday: Bool
  let pendingLogCount: Int
}

struct TattvaLedgerProvider: TimelineProvider {
  func placeholder(in context: Context) -> TattvaLedgerEntry {
    return TattvaLedgerEntry(date: Date(), state: nil, showsToday: false, pendingLogCount: 0)
  }

  func getSnapshot(in context: Context, completion: @escaping (TattvaLedgerEntry) -> Void) {
    completion(TattvaLedgerProvider.entries(now: Date())[0])
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<TattvaLedgerEntry>) -> Void) {
    // The app reloads the timeline on every sync and WidgetKit reloads it after a quick-log tap,
    // so no periodic refresh is requested.
    completion(Timeline(entries: TattvaLedgerProvider.entries(now: Date()), policy: .never))
  }

  /// The current entry, plus one at the next midnight that hides the "today" label: the labels are
  /// formatted in JS, so the widget cannot recompute them when the day rolls over.
  static func entries(now: Date) -> [TattvaLedgerEntry] {
    let state = TattvaAppGroupStore.widgetState()
    let pendingLogCount = TattvaAppGroupStore.pendingLogCount()
    let calendar = Calendar.current
    let startOfToday = calendar.startOfDay(for: now)

    var syncedToday = false
    if let state = state {
      let syncedAt = Date(timeIntervalSince1970: state.syncedAtMs / 1000)
      syncedToday = syncedAt >= startOfToday
    }

    var entries = [
      TattvaLedgerEntry(date: now, state: state, showsToday: syncedToday, pendingLogCount: pendingLogCount)
    ]
    if syncedToday, let nextMidnight = calendar.date(byAdding: .day, value: 1, to: startOfToday) {
      entries.append(
        TattvaLedgerEntry(date: nextMidnight, state: state, showsToday: false, pendingLogCount: pendingLogCount)
      )
    }
    return entries
  }
}

// MARK: - Views

/// Colors.bgObsidian, accentTattva and accentReclaimed from src/core/tokens/Colors.ts.
private enum TattvaWidgetPalette {
  static let obsidian = Color(red: 10 / 255, green: 10 / 255, blue: 12 / 255)
  static let accent = Color(red: 245 / 255, green: 158 / 255, blue: 11 / 255)
  static let reclaimed = Color(red: 34 / 255, green: 197 / 255, blue: 94 / 255)
}

struct TattvaLedgerWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: TattvaLedgerEntry

  var body: some View {
    content
      .containerBackground(for: .widget) {
        if family == .systemSmall {
          TattvaWidgetPalette.obsidian
        } else {
          Color.clear
        }
      }
  }

  @ViewBuilder
  private var content: some View {
    switch family {
    case .accessoryCircular:
      circular
    case .accessoryRectangular:
      rectangular
    default:
      small
    }
  }

  // MARK: Derived values

  private var wordmark: String {
    return entry.state?.wordmark ?? TattvaShared.fallbackWordmark
  }

  private var totalLabel: String {
    return entry.state?.totalSavedLabel ?? ""
  }

  /// Nil when there is nothing current to show for today.
  private var todayLabel: String? {
    guard entry.showsToday, let label = entry.state?.todaySavedLabel, !label.isEmpty else {
      return nil
    }
    return label
  }

  /// Nil hides the quick-log button (no habit chosen, or the app has not synced yet).
  private var quickLogHabitId: String? {
    guard let habitId = entry.state?.quickLogHabitId, !habitId.isEmpty else {
      return nil
    }
    return habitId
  }

  private var quickLogLabel: String {
    return entry.state?.quickLogButtonLabel ?? ""
  }

  private var quickLogAccessibilityLabel: String {
    let title = entry.state?.quickLogHabitTitle ?? ""
    return title.isEmpty ? quickLogLabel : "\(quickLogLabel) \(title)"
  }

  /// A timer shows that a tap is waiting for the app to start its swap. Nothing is logged yet.
  private var quickLogSymbol: String {
    return entry.pendingLogCount > 0 ? "timer" : "plus.circle.fill"
  }

  // MARK: systemSmall

  private var small: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(wordmark)
        .font(.caption)
        .fontWeight(.semibold)
        .foregroundStyle(TattvaWidgetPalette.accent)
        .lineLimit(1)

      Spacer(minLength: 0)

      Text(totalLabel)
        .font(.title2)
        .fontWeight(.bold)
        .foregroundStyle(Color.white)
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .privacySensitive()

      if let todayLabel = todayLabel {
        Text(todayLabel)
          .font(.caption2)
          .foregroundStyle(TattvaWidgetPalette.reclaimed)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
          .privacySensitive()
      }

      Spacer(minLength: 0)

      if let habitId = quickLogHabitId {
        Button(intent: TattvaQuickLogIntent(habitId: habitId)) {
          HStack(spacing: 4) {
            Image(systemName: quickLogSymbol)
            Text(quickLogLabel)
              .lineLimit(1)
              .minimumScaleFactor(0.7)
          }
          .font(.caption)
          .fontWeight(.semibold)
          .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(TattvaWidgetPalette.accent)
        .foregroundStyle(TattvaWidgetPalette.obsidian)
        .accessibilityLabel(Text(quickLogAccessibilityLabel))
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }

  // MARK: accessoryRectangular (Lock Screen)

  private var rectangular: some View {
    HStack(spacing: 6) {
      VStack(alignment: .leading, spacing: 1) {
        Text(wordmark)
          .font(.caption2)
          .fontWeight(.semibold)
          .lineLimit(1)
          .widgetAccentable()

        Text(totalLabel)
          .font(.headline)
          .lineLimit(1)
          .minimumScaleFactor(0.5)
          .privacySensitive()

        if let todayLabel = todayLabel {
          Text(todayLabel)
            .font(.caption2)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .privacySensitive()
        }
      }

      Spacer(minLength: 0)

      if let habitId = quickLogHabitId {
        Button(intent: TattvaQuickLogIntent(habitId: habitId)) {
          Image(systemName: quickLogSymbol)
            .font(.title2)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(quickLogAccessibilityLabel))
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }

  // MARK: accessoryCircular (Lock Screen)

  private var circular: some View {
    ZStack {
      AccessoryWidgetBackground()

      if let habitId = quickLogHabitId {
        Button(intent: TattvaQuickLogIntent(habitId: habitId)) {
          VStack(spacing: 0) {
            Image(systemName: quickLogSymbol)
              .font(.headline)
            Text(todayLabel ?? totalLabel)
              .font(.system(size: 10))
              .lineLimit(1)
              .minimumScaleFactor(0.5)
              .privacySensitive()
          }
          .padding(4)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(quickLogAccessibilityLabel))
      } else {
        Text(totalLabel)
          .font(.caption2)
          .lineLimit(1)
          .minimumScaleFactor(0.5)
          .padding(4)
          .privacySensitive()
      }
    }
  }
}

// MARK: - Widget

struct TattvaLedgerWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(
      kind: TattvaShared.ledgerWidgetKind,
      provider: TattvaLedgerProvider()
    ) { entry in
      TattvaLedgerWidgetView(entry: entry)
    }
    .configurationDisplayName(TattvaShared.fallbackWordmark)
    .description("Total saved, saved today, and one tap to start a habit swap.")
    .supportedFamilies([.systemSmall, .accessoryRectangular, .accessoryCircular])
  }
}
