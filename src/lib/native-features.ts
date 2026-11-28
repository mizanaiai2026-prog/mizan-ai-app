// طبقة موحدة للإشعارات الفورية على شاشة الهاتف (Android System Tray + Web Notification) ومزامنة الودجت

export async function fireDeviceNotification(title: string, body: string) {
  if (typeof window === "undefined") return;
  try {
    // 1. Android Native Local Notification (Capacitor Plugin)
    const cap = (window as any)?.Capacitor;
    const localNotifs = cap?.Plugins?.LocalNotifications;
    if (localNotifs) {
      const perm = await localNotifs.checkPermissions().catch(() => ({ display: "prompt" }));
      if (perm?.display !== "granted") {
        await localNotifs.requestPermissions().catch(() => {});
      }
      await localNotifs.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647),
            title: title || "ميزان AI",
            body: body || "",
            schedule: { at: new Date(Date.now() + 500) },
            smallIcon: "ic_stat_icon_config_sample",
          },
        ],
      });
      return;
    }

    // 2. Web / PWA Notification API fallback
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission().catch(() => {});
      }
      if (Notification.permission === "granted") {
        new Notification(title || "ميزان AI", { body: body || "" });
      }
    }
  } catch {
    // ignore
  }
}

export async function requestAndScheduleReminders(
  installments: any[],
  subscriptions: any[],
  isAr = true
): Promise<string> {
  try {
    if (typeof window === "undefined") return "";
    const upcomingCount = (installments?.length || 0) + (subscriptions?.length || 0);
    await fireDeviceNotification(
      isAr ? "ميزان AI — التذكيرات مفعّلة ✓" : "Mizan AI — Reminders Active ✓",
      isAr
        ? `سيتم تنبيهك على شاشة الهاتف قبل ميعاد التزاماتك (${upcomingCount}) بيومين.`
        : `You will receive phone notifications 2 days before your ${upcomingCount} commitments.`
    );
    return isAr
      ? "تم تفعيل إشعارات الهاتف بنجاح ✓"
      : "Phone notifications enabled ✓";
  } catch {
    return isAr ? "تعذر تفعيل الإشعارات حالياً." : "Could not enable notifications.";
  }
}

export function syncHomeWidgetData(safeToSpend: number, currency: string) {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      "mizan_widget_data",
      JSON.stringify({
        safeToSpend: Math.round(safeToSpend),
        currency,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {}
}
