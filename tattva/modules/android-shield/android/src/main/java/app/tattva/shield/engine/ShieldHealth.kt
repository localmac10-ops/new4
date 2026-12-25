package app.tattva.shield.engine

/** Result of the 30-minute heartbeat check. */
enum class ShieldHealth {
  /** The user does not want blocking right now: nothing to repair. */
  IDLE,
  HEALTHY,

  /** The accessibility service is no longer in the system's enabled list (user or OEM turned it off). */
  SERVICE_DISABLED,

  /** Still enabled in Settings, but the service process has not proved it is alive recently. */
  SERVICE_STALLED,
  ;

  val needsRepair: Boolean get() = this == SERVICE_DISABLED || this == SERVICE_STALLED

  companion object {
    /** The service refreshes its heartbeat every 5 minutes and whenever it is pinged. */
    const val DEFAULT_STALE_AFTER_MS: Long = 15 * 60 * 1000L

    fun evaluate(
      rules: ShieldRules,
      serviceEnabled: Boolean,
      lastHeartbeatMs: Long?,
      nowMs: Long,
      staleAfterMs: Long = DEFAULT_STALE_AFTER_MS,
    ): ShieldHealth {
      if (!rules.blockingEnabled || !rules.disclosureAccepted) return IDLE
      if (!serviceEnabled) return SERVICE_DISABLED
      if (lastHeartbeatMs == null) return SERVICE_STALLED
      // A heartbeat "from the future" means the wall clock moved back; it cannot prove staleness.
      val age = nowMs - lastHeartbeatMs
      return if (age > staleAfterMs) SERVICE_STALLED else HEALTHY
    }
  }
}
