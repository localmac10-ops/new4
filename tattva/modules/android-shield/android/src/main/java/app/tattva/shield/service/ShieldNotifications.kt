package app.tattva.shield.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import app.tattva.shield.R

internal object ShieldNotifications {
  private const val CHANNEL_STATUS = "tattva_shield_status"
  private const val CHANNEL_REPAIR = "tattva_shield_repair"
  const val ID_FOREGROUND = 0x7A77_0001
  private const val ID_REPAIR = 0x7A77_0002

  private fun manager(context: Context): NotificationManager? =
    context.getSystemService(NotificationManager::class.java)

  fun ensureChannels(context: Context) {
    val manager = manager(context) ?: return
    manager.createNotificationChannel(
      NotificationChannel(
        CHANNEL_STATUS,
        context.getString(R.string.tattva_shield_channel_status),
        NotificationManager.IMPORTANCE_LOW,
      ).apply {
        setShowBadge(false)
      },
    )
    manager.createNotificationChannel(
      NotificationChannel(
        CHANNEL_REPAIR,
        context.getString(R.string.tattva_shield_channel_repair),
        NotificationManager.IMPORTANCE_HIGH,
      ),
    )
  }

  /** The ongoing notification of the specialUse foreground service. */
  fun foreground(context: Context): Notification {
    ensureChannels(context)
    return Notification.Builder(context, CHANNEL_STATUS)
      .setSmallIcon(R.drawable.tattva_shield_ic_stat)
      .setContentTitle(context.getString(R.string.tattva_shield_fgs_title))
      .setContentText(context.getString(R.string.tattva_shield_fgs_text))
      .setOngoing(true)
      .setCategory(Notification.CATEGORY_SERVICE)
      .setContentIntent(openApp(context, action = null, requestCode = 1))
      .build()
  }

  /** "Repair Shield": posted by the heartbeat worker when the OS or OEM switched blocking off. */
  fun postRepair(context: Context) {
    val manager = manager(context) ?: return
    ensureChannels(context)
    val notification = Notification.Builder(context, CHANNEL_REPAIR)
      .setSmallIcon(R.drawable.tattva_shield_ic_stat)
      .setContentTitle(context.getString(R.string.tattva_shield_repair_title))
      .setContentText(context.getString(R.string.tattva_shield_repair_text))
      .setStyle(Notification.BigTextStyle().bigText(context.getString(R.string.tattva_shield_repair_text)))
      .setAutoCancel(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_STATUS)
      .setContentIntent(openApp(context, action = "repair", requestCode = 2))
      .build()
    try {
      // Without POST_NOTIFICATIONS (Android 13+) this is silently dropped; the in-app banner still shows.
      manager.notify(ID_REPAIR, notification)
    } catch (_: RuntimeException) {
    }
  }

  fun cancelRepair(context: Context) {
    manager(context)?.cancel(ID_REPAIR)
  }

  /**
   * `<scheme>://shield?action=repair` inside our own package when the app handles it,
   * else the plain launcher intent.
   */
  private fun openApp(context: Context, action: String?, requestCode: Int): PendingIntent? {
    val packageManager = context.packageManager
    var intent: Intent? = null
    if (action != null) {
      val uri = Uri.Builder()
        .scheme(context.getString(R.string.tattva_shield_url_scheme))
        .authority("shield")
        .appendQueryParameter("action", action)
        .build()
      val deepLink = Intent(Intent.ACTION_VIEW, uri).setPackage(context.packageName)
      if (deepLink.resolveActivity(packageManager) != null) intent = deepLink
    }
    if (intent == null) intent = packageManager.getLaunchIntentForPackage(context.packageName)
    if (intent == null) return null
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
