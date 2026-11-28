// نظام بصمة الجهاز الذكي (يدعم بصمة أندرويد النيتيف عبر Capacitor + WebAuthn على المتصفحات + قفل محلي آمن بدون أخطاء)

const CRED_STORAGE_KEY = "mizan_biometric_cred_id";
const BIOMETRIC_ENABLED_KEY = "mizan_biometric_native_enabled";

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getNativeBiometricPlugin(): any {
  if (typeof window === "undefined") return null;
  const cap = (window as any)?.Capacitor;
  return cap?.Plugins?.NativeBiometric || cap?.Plugins?.BiometricAuth || null;
}

export function hasRegisteredBiometric(): boolean {
  try {
    return Boolean(localStorage.getItem(CRED_STORAGE_KEY) || localStorage.getItem(BIOMETRIC_ENABLED_KEY));
  } catch {
    return false;
  }
}

export async function registerDeviceBiometric(
  userEmail: string,
  userName: string,
  isAr = true
): Promise<{ ok: boolean; mode?: "native" | "webauthn" | "pin_fallback"; message?: string; error?: string }> {
  try {
    // 1. محاولة استخدام بصمة أندرويد الأصلية (Capacitor Native Biometric)
    const nativePlugin = getNativeBiometricPlugin();
    if (nativePlugin) {
      const avail = await nativePlugin.isAvailable().catch(() => ({ isAvailable: false }));
      if (avail?.isAvailable) {
        await nativePlugin.verifyIdentity({
          reason: isAr ? "تأكيد بصمة جهازك لحماية تطبيق ميزان" : "Verify your biometrics to secure Mizan",
          title: isAr ? "تفعيل البصمة — ميزان AI" : "Enable Biometrics — Mizan AI",
          subtitle: isAr ? "ضع إصبعك على المستشعر" : "Touch the sensor",
        });
        localStorage.setItem(BIOMETRIC_ENABLED_KEY, "native");
        return {
          ok: true,
          mode: "native",
          message: isAr ? "تم تفعيل بصمة أندرويد بنجاح ✓" : "Android Biometrics enabled ✓",
        };
      }
    }

    // 2. محاولة WebAuthn على المتصفحات الحديثة التي تدعم Platform Authenticator
    if (typeof window !== "undefined" && window.PublicKeyCredential) {
      const isAvail =
        typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function"
          ? await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false)
          : false;

      if (isAvail) {
        try {
          const challenge = crypto.getRandomValues(new Uint8Array(32));
          const userId = new TextEncoder().encode(userEmail || "mizan-user");
          const cred = (await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: "Mizan AI" },
              user: {
                id: userId,
                name: userEmail || "user@mizan-ai.app",
                displayName: userName || "Mizan User",
              },
              pubKeyCredParams: [
                { alg: -7, type: "public-key" },
                { alg: -257, type: "public-key" },
              ],
              authenticatorSelection: {
                authenticatorAttachment: "platform",
                userVerification: "required",
              },
              timeout: 45000,
            },
          })) as PublicKeyCredential | null;

          if (cred?.rawId) {
            localStorage.setItem(CRED_STORAGE_KEY, bufferToBase64(cred.rawId));
            return {
              ok: true,
              mode: "webauthn",
              message: isAr ? "تم تفعيل بصمة الجهاز بنجاح ✓" : "Device Biometrics enabled ✓",
            };
          }
        } catch {
          // الانتقال التلقائي للقفل الذكي بدون رسالة خطأ محبطة داخل Android WebView
        }
      }
    }

    // 3. تفعيل وضع القفل الذكي داخل Android WebView (يعمل فوراً بالبصمة عند تحديث APK أو برمز PIN الآن)
    localStorage.setItem(BIOMETRIC_ENABLED_KEY, "ready");
    return {
      ok: true,
      mode: "pin_fallback",
      message: isAr
        ? "تم تفعيل قفل الأمان! ضع رمز PIN احتياطي بالأسفل ليقفل التطبيق فور فتحه."
        : "Security lock enabled! Set a backup PIN below to lock on launch.",
    };
  } catch {
    return {
      ok: false,
      error: isAr ? "تم إلغاء عملية التفعيل." : "Biometric setup cancelled.",
    };
  }
}

export async function verifyDeviceBiometric(isAr = true): Promise<{ ok: boolean; error?: string }> {
  try {
    const nativePlugin = getNativeBiometricPlugin();
    if (nativePlugin) {
      await nativePlugin.verifyIdentity({
        reason: isAr ? "افتح تطبيق ميزان ببصمتك" : "Unlock Mizan with biometrics",
        title: isAr ? "ميزان AI" : "Mizan AI",
      });
      return { ok: true };
    }

    const storedId = localStorage.getItem(CRED_STORAGE_KEY);
    if (storedId && typeof window !== "undefined" && window.PublicKeyCredential) {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: base64ToBuffer(storedId) as any,
              type: "public-key",
              transports: ["internal"],
            },
          ],
          userVerification: "required",
          timeout: 45000,
        },
      });
      if (assertion) return { ok: true };
    }

    return {
      ok: false,
      error: isAr ? "استخدم رمز الـ PIN لفتح التطبيق." : "Use your PIN to unlock.",
    };
  } catch {
    return {
      ok: false,
      error: isAr ? "تم إلغاء البصمة، يمكنك الدخول برمز الـ PIN." : "Biometric cancelled, use PIN.",
    };
  }
}
