package app.tattva.shield.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import app.tattva.shield.R
import app.tattva.shield.storage.PendingLog

/**
 * Home-screen widget: wordmark, total saved, today saved, and a button that starts a habit swap.
 * Runs in the `:widget` process. It only reads what the app last pushed with
 * `TattvaWidget.syncState`; it never starts React Native.
 */
class TattvaWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    TattvaWidgetRenderer.renderAll(context)
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: Bundle,
  ) {
    TattvaWidgetRenderer.renderAll(context)
  }
}

/**
 * Receives the quick-log tap. Not exported: only the PendingIntent our own widget
 * created can reach it, so another app cannot forge a log.
 * It appends `(habitId, now)` to the pending queue. On next launch the app reads it through
 * `TattvaWidget.drainPendingLogs()` and starts the swap from that time. A tap logs nothing.
 */
class WidgetQuickLogReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_QUICK_LOG) return
    val habitId = intent.getStringExtra(EXTRA_HABIT_ID)?.takeIf { it.isNotEmpty() } ?: return
    try {
      WidgetStore(context).pendingLogs.append(PendingLog(habitId, System.currentTimeMillis()))
    } catch (_: java.io.IOException) {
      return
    }
    TattvaWidgetRenderer.renderAll(context)
  }

  companion object {
    const val ACTION_QUICK_LOG = "app.tattva.shield.action.WIDGET_QUICK_LOG"
    const val EXTRA_HABIT_ID = "habitId"
  }
}

object TattvaWidgetRenderer {
  /** Re-draws every placed widget. Callable from any process of the app. */
  fun renderAll(context: Context) {
    val appContext = context.applicationContext
    val manager = AppWidgetManager.getInstance(appContext) ?: return
    val ids = manager.getAppWidgetIds(ComponentName(appContext, TattvaWidgetProvider::class.java))
    if (ids == null || ids.isEmpty()) return
    try {
      manager.updateAppWidget(ids, build(appContext))
    } catch (_: RuntimeException) {
      // The launcher went away mid-update; the next sync redraws.
    }
  }

  private fun build(context: Context): RemoteViews {
    val store = WidgetStore(context)
    val state = store.readState()
    val views = RemoteViews(context.packageName, R.layout.tattva_widget)

    views.setTextViewText(
      R.id.tattva_widget_wordmark,
      state?.wordmark?.takeIf { it.isNotBlank() } ?: context.getString(R.string.tattva_shield_wordmark),
    )
    views.setTextViewText(
      R.id.tattva_widget_total,
      state?.totalSavedLabel?.takeIf { it.isNotBlank() } ?: context.getString(R.string.tattva_widget_placeholder_total),
    )
    views.setTextViewText(
      R.id.tattva_widget_today,
      state?.todaySavedLabel?.takeIf { it.isNotBlank() } ?: context.getString(R.string.tattva_widget_placeholder_today),
    )

    val habitId = state?.quickLogHabitId
    if (state == null || habitId == null) {
      views.setViewVisibility(R.id.tattva_widget_quick_log, View.GONE)
    } else {
      views.setViewVisibility(R.id.tattva_widget_quick_log, View.VISIBLE)
      // Says the tap landed while it waits for the app to pick it up: the only feedback a widget can give.
      val waiting = store.pendingLogs.count() > 0
      val label = if (waiting) {
        context.getString(R.string.tattva_widget_started)
      } else {
        state.quickLogButtonLabel
      }
      views.setTextViewText(R.id.tattva_widget_quick_log, label)
      state.quickLogHabitTitle?.takeIf { it.isNotBlank() }?.let {
        views.setContentDescription(R.id.tattva_widget_quick_log, "${state.quickLogButtonLabel}: $it")
      }
      val tap = Intent(context, WidgetQuickLogReceiver::class.java)
        .setAction(WidgetQuickLogReceiver.ACTION_QUICK_LOG)
        .putExtra(WidgetQuickLogReceiver.EXTRA_HABIT_ID, habitId)
      views.setOnClickPendingIntent(
        R.id.tattva_widget_quick_log,
        PendingIntent.getBroadcast(context, 1, tap, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE),
      )
    }

    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
      views.setOnClickPendingIntent(
        R.id.tattva_widget_root,
        PendingIntent.getActivity(context, 2, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE),
      )
    }
    return views
  }
}
