import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { ReminderCopy } from "../../core/copy/AppCopy.ts";
import { isTriggerWindow, TRIGGER_REMINDER_TIMES, trialReminderAtMs } from "./ReminderSchedule.ts";

const supported = Platform.OS === "ios" || Platform.OS === "android";
const CHANNEL_ID = "reminders";
const TRIAL_REMINDER_ID = "tattva.trial-ending";

/** Shows the real system prompt. Resolves false on web or when the user declines. */
export async function requestReminderPermission(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: ReminderCopy.channelName,
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

/** Replaces every daily trigger-window reminder with one per selected window. */
export async function scheduleTriggerReminders(triggerWindows: readonly string[]): Promise<void> {
  if (!supported) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier !== TRIAL_REMINDER_ID)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const window of triggerWindows.filter(isTriggerWindow)) {
    const time = TRIGGER_REMINDER_TIMES[window];
    await Notifications.scheduleNotificationAsync({
      identifier: `tattva.trigger.${window}`,
      content: { title: ReminderCopy.triggerTitle, body: ReminderCopy.triggerBody },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: time.hour,
        minute: time.minute,
        channelId: CHANNEL_ID,
      },
    });
  }
}

/** The reminder promised on the paywall: one local notification 24 hours before the trial converts. */
export async function scheduleTrialEndingReminder(purchasedAtMs: number, trialDays: number): Promise<void> {
  if (!supported) return;
  const atMs = trialReminderAtMs(purchasedAtMs, trialDays);
  if (atMs === null) return;
  await Notifications.scheduleNotificationAsync({
    identifier: TRIAL_REMINDER_ID,
    content: { title: ReminderCopy.trialEndingTitle, body: ReminderCopy.trialEndingBody },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(atMs),
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelAllReminders(): Promise<void> {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Passes on `data.url` of every tapped notification, including the one that launched the app. */
export function onNotificationLink(handle: (url: unknown) => void): () => void {
  if (!supported) return () => undefined;
  const launch = Notifications.getLastNotificationResponse();
  if (launch) {
    handle(launch.notification.request.content.data?.["url"]);
    Notifications.clearLastNotificationResponse();
  }
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    handle(response.notification.request.content.data?.["url"]);
  });
  return () => subscription.remove();
}
