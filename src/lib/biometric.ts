const BIO_STORAGE_KEY = "mizan_biometric_cred_id";
const BIO_NATIVE_KEY = "mizan_biometric_native_enabled";

function getNativeBiometricPlugin(): any {
  if (typeof window === "undefined") return null;
  const cap = (window as any).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap?.Plugins?.NativeBiometric || cap?.Plugins?.BiometricAuth || null;
}

export function hasRegisteredBiometric(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(localStorage.getItem(BIO_STORAGE_KEY) || localStorage.getItem(BIO_NATIVE_KEY));
}

export async function registerDeviceBiometric(
  email: string,
  fullName: string,
  isAr = true
): Promise<{ ok: boolean; message?: string; error?: string }> {
  if (typeof window === "undefined") return { ok: false, error: "Client only" };

  // 1. Native Android / iOS Capacitor Bridge
  const nativePlugin = getNativeBiometricPlugin();
  if (nativePlugin) {
    try {
      const avail = await nativePlugin.isAvailable();
      if (!avail?.isAvailable) {
        return {
          ok: false,
          error: isAr
            ? "البصمة غير مفعّلة في إعدادات الهاتف. فعّل بصمة الهاتف أولاً."
            : "Biometrics not enrolled on this device.",
        };
      }
      await nativePlugin.verifyIdentity({
        reason: isAr ? "تفعيل قفل ميزان بالبصمة" : "Enable Mizan Biometric Lock",
        title: isAr ? "بصمة ميزان AI" : "Mizan AI Biometrics",
        subtitle: isAr ? "ضع إصبعك على المستشعر" : "Touch the fingerprint sensor",
      });
      localStorage.setItem(BIO_NATIVE_KEY, "1");
      return {
        ok: true,
        message: isAr ? "تم تفعيل بصمة الهاتف بنجاح ✓" : "Device fingerprint enabled ✓",
      };
    } catch (e: any) {
      return {
        ok: false,
        error: e?.message || (isAr ? "تم إلغاء التحقق بالبصمة." : "Biometric verification cancelled."),
      };
    }
  }

  // 2. WebAuthn Platform Authenticator (Chrome Android / Safari iOS / HTTPS)
  if (!window.PublicKeyCredential || !navigator.credentials) {
    return {
      ok: false,
      error: isAr
        ? "متصفح الهاتف لا يدعم WebAuthn هنا. استخدم رمز PIN الاحتياطي أو حدّث نسخة الـ APK."
        : "Biometrics unavailable in this WebView. Use backup PIN.",
    };
  }

  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) {
      return {
        ok: false,
        error: isAr
          ? "لا يوجد مستشعر بصمة مفعّل على هذا الجهاز. استخدم رمز PIN."
          : "No platform biometric sensor available.",
      };
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(email || "mizan-user");

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "Mizan AI", id: window.location.hostname },
        user: {
          id: userId,
          name: email || "user@mizan.ai",
          displayName: fullName || "Mizan User",
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" },
          { alg: -257, type: "public-key" },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) {
      return { ok: false, error: isAr ? "لم يتم تسجيل البصمة." : "Registration failed." };
    }

    const rawId = btoa(Array.from(new Uint8Array(cred.rawId), (b) => String.fromCharCode(b)).join(""));
    localStorage.setItem(BIO_STORAGE_KEY, rawId);
    return { ok: true, message: isAr ? "تم تسجيل البصمة بنجاح ✓" : "Biometrics registered ✓" };
  } catch (err: any) {
    return {
      ok: false,
      error: isAr
        ? "تعذر تفعيل البصمة داخل تطبيق الويب (WebView). يرجى استخدام رمز PIN الاحتياطي أو تفعيل إضافة NativeBiometric."
        : err?.message || "Biometric setup failed.",
    };
  }
}

export async function verifyDeviceBiometric(
  isAr = true
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return { ok: false, error: "Client only" };

  // 1. Native Android / iOS Capacitor Bridge
  const nativePlugin = getNativeBiometricPlugin();
  if (nativePlugin && localStorage.getItem(BIO_NATIVE_KEY)) {
    try {
      await nativePlugin.verifyIdentity({
        reason: isAr ? "افتح تطبيق ميزان AI" : "Unlock Mizan AI",
        title: isAr ? "بصمة ميزان AI" : "Mizan AI",
      });
      return { ok: true };
    } catch {
      return { ok: false, error: isAr ? "تعذر التحقق بالبصمة." : "Biometric failed." };
    }
  }

  // 2. WebAuthn fallback
  const storedId = localStorage.getItem(BIO_STORAGE_KEY);
  if (!storedId || !navigator.credentials) {
    return { ok: false, error: isAr ? "استخدم رمز PIN للفتح." : "Use PIN to unlock." };
  }

  try {
    const rawBytes = Uint8Array.from(atob(storedId), (c) => c.charCodeAt(0));
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [{ id: rawBytes, type: "public-key" }],
        userVerification: "required",
        timeout: 60000,
      },
    });
    return { ok: Boolean(assertion) };
  } catch {
    return { ok: false, error: isAr ? "تعذر التحقق بالبصمة. أدخل رمز PIN." : "Biometric failed. Enter PIN." };
  }
}
