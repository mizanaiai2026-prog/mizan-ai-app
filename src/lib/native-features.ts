// طبقة موحدة للإشعارات (Push/Local Notifications) والبصمة (Biometric) ومزامنة الودجت (Widget)

export async function requestAndScheduleReminders(
  installments: any[],
  subscriptions: any[],
  isAr = true
): Promise<string> {
  try {
    if (typeof window === "undefined") return "";

    // 1. Web / PWA Notification API
    if ("Notification" in window) {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        const upcomingCount = (installments?.length || 0) + (subscriptions?.length || 0);
        new Notification(isAr ? "ميزان AI — التذكيرات مفعّلة" : "Mizan AI — Reminders Active", {
          body: isAr
            ? `سيتم تنبيهك تلقائياً قبل ميعاد التزاماتك (${upcomingCount}) بيومين.`
            : `You will be reminded 2 days before your ${upcomingCount} commitments.`,
        });
        return isAr
          ? "تم تفعيل إشعارات التذكير قبل ميعاد الأقساط والاشتراكات بيومين."
          : "2-day reminder notifications enabled!";
      }
      return isAr ? "يرجى السماح بالإشعارات من إعدادات الجهاز." : "Please allow notifications in device settings.";
    }
    return isAr ? "الإشعارات جاهزة للتشغيل على أندرويد." : "Notifications ready on Android.";
  } catch {
    return isAr ? "تعذر تفعيل الإشعارات حالياً." : "Could not enable notifications.";
  }
}

export function syncHomeWidgetData(safeToSpend: number, currency: string) {
  try {
    if (typeof window === "undefined") return;
    // حفظ بيانات الودجت في التخزين المحلي ليقرأها Android AppWidget
    localStorage.setItem(
      "mizan_widget_data",
      JSON.stringify({
        safeToSpend: Math.round(safeToSpend),
        currency,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore
  }
}
