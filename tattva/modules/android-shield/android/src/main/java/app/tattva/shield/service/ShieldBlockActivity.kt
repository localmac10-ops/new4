package app.tattva.shield.service

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import android.annotation.TargetApi
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import app.tattva.shield.R
import app.tattva.shield.config.ShieldConfigStore

/**
 * The screen shown after the Shield leaves a feed. Plain Android views, no React
 * Native, runs in the `:shield` process so it appears instantly.
 *
 * Copy comes from `setOverlayContext` (built in TS from ShieldCopy); the string
 * resources are only a fallback for the case where the app never pushed any.
 * The primary button hands off to the main app with `<scheme>://swap?source=shield`.
 */
class ShieldBlockActivity : Activity() {
  private var shownAtMs = 0L
  private var titleView: TextView? = null
  private var bodyView: TextView? = null
  private var buttonView: TextView? = null
  private var backCallback: Any? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    shownAtMs = SystemClock.elapsedRealtime()
    setContentView(buildContent())
    bindCopy()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      // Predictive back (default on newer targets) no longer calls onBackPressed().
      backCallback = Api33Back.register(this) { handleBack() }
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    shownAtMs = SystemClock.elapsedRealtime()
    bindCopy()
  }

  override fun onDestroy() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      backCallback?.let { Api33Back.unregister(this, it) }
    }
    backCallback = null
    super.onDestroy()
  }

  @Deprecated("Used below API 33; newer versions go through OnBackInvokedCallback.")
  override fun onBackPressed() {
    handleBack()
  }

  private fun handleBack() {
    // The BACK that took the user out of the feed can arrive here if this screen won the
    // focus race. Swallow anything that comes this early.
    if (SystemClock.elapsedRealtime() - shownAtMs < BACK_GUARD_MS) return
    finish()
  }

  private fun bindCopy() {
    val overlay = ShieldConfigStore(this).read().overlay
    titleView?.text = overlay?.title?.takeIf { it.isNotBlank() } ?: getString(R.string.tattva_shield_block_title)
    bodyView?.text = overlay?.body?.takeIf { it.isNotBlank() } ?: getString(R.string.tattva_shield_block_body)
    buttonView?.text = overlay?.primaryButton?.takeIf { it.isNotBlank() } ?: getString(R.string.tattva_shield_block_button)
  }

  private fun openSwap() {
    val uri = Uri.Builder()
      .scheme(getString(R.string.tattva_shield_url_scheme))
      .authority("swap")
      .appendQueryParameter("source", "shield")
      .build()
    val deepLink = Intent(Intent.ACTION_VIEW, uri)
      .setPackage(packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      startActivity(deepLink)
    } catch (_: ActivityNotFoundException) {
      // The app does not declare the scheme (yet): open it at its front door instead.
      packageManager.getLaunchIntentForPackage(packageName)?.let {
        try {
          startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: RuntimeException) {
        }
      }
    }
    finish()
  }

  private fun buildContent(): View {
    val obsidian = getColor(R.color.tattva_shield_obsidian)
    val accent = getColor(R.color.tattva_shield_accent)

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(obsidian)
      // Edge-to-edge is enforced on newer targets: let the system pad us inside the bars.
      fitsSystemWindows = true
      val pad = dp(28)
      setPadding(pad, pad, pad, pad)
    }

    val mark = TextView(this).apply {
      text = getString(R.string.tattva_shield_wordmark)
      setTextColor(accent)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      typeface = Typeface.DEFAULT_BOLD
      letterSpacing = 0.08f
      gravity = Gravity.CENTER
    }
    val title = TextView(this).apply {
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 26f)
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
    }
    val body = TextView(this).apply {
      setTextColor(getColor(R.color.tattva_shield_text_secondary))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      setLineSpacing(0f, 1.25f)
      gravity = Gravity.CENTER
    }
    val button = TextView(this).apply {
      setTextColor(obsidian)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
      minimumHeight = dp(56)
      setPadding(dp(24), dp(14), dp(24), dp(14))
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(16).toFloat()
        setColor(accent)
      }
      isClickable = true
      isFocusable = true
      // Announced as a button by TalkBack although it is a styled TextView.
      accessibilityDelegate = object : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
          super.onInitializeAccessibilityNodeInfo(host, info)
          info.className = android.widget.Button::class.java.name
        }
      }
      setOnClickListener { openSwap() }
    }

    val wrap = ViewGroup.LayoutParams.WRAP_CONTENT
    val match = ViewGroup.LayoutParams.MATCH_PARENT
    root.addView(mark, LinearLayout.LayoutParams(match, wrap))
    root.addView(title, LinearLayout.LayoutParams(match, wrap).apply { topMargin = dp(20) })
    root.addView(body, LinearLayout.LayoutParams(match, wrap).apply { topMargin = dp(12) })
    root.addView(button, LinearLayout.LayoutParams(match, wrap).apply { topMargin = dp(36) })

    titleView = title
    bodyView = body
    buttonView = button
    return root
  }

  private fun dp(value: Int): Int =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()

  /** Kept in its own class so API 29-32 never has to load `android.window.OnBackInvokedCallback`. */
  @TargetApi(Build.VERSION_CODES.TIRAMISU)
  private object Api33Back {
    fun register(activity: Activity, onBack: () -> Unit): Any {
      val callback = OnBackInvokedCallback { onBack() }
      activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback)
      return callback
    }

    fun unregister(activity: Activity, callback: Any) {
      if (callback is OnBackInvokedCallback) activity.onBackInvokedDispatcher.unregisterOnBackInvokedCallback(callback)
    }
  }

  companion object {
    private const val BACK_GUARD_MS = 700L

    fun launchIntent(context: Context): Intent =
      Intent(context, ShieldBlockActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NO_ANIMATION)
  }
}
