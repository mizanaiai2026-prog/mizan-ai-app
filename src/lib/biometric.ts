// تفعيل والتحقق من بصمة الجهاز الحقيقية (Fingerprint / Face Unlock) عبر WebAuthn Platform Authenticator

const CRED_STORAGE_KEY = "mizan_biometric_cred_id";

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

export async function isBiometricSupported(): Promise<boolean> {
  try {
    if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function") {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export function hasRegisteredBiometric(): boolean {
  try {
    return Boolean(localStorage.getItem(CRED_STORAGE_KEY));
  } catch {
    return false;
  }
}

export async function registerDeviceBiometric(userEmail: string, userName: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const supported = await isBiometricSupported();
    if (!supported) {
      return { ok: false, error: "جهازك أو المتصفح لا يدعم البصمة المباشرة، يمكنك استخدام رمز PIN الاحتياطي." };
    }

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
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred?.rawId) {
      return { ok: false, error: "تم إلغاء تسجيل البصمة." };
    }

    localStorage.setItem(CRED_STORAGE_KEY, bufferToBase64(cred.rawId));
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.name === "NotAllowedError" ? "تم إلغاء عملية البصمة." : "تعذر تفعيل البصمة على هذا الجهاز، يمكنك استخدام رمز PIN.",
    };
  }
}

export async function verifyDeviceBiometric(): Promise<{ ok: boolean; error?: string }> {
  try {
    const storedId = localStorage.getItem(CRED_STORAGE_KEY);
    if (!storedId) {
      return { ok: false, error: "لم يتم تسجيل البصمة على هذا الجهاز بعد." };
    }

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
        timeout: 60000,
      },
    });

    if (assertion) {
      return { ok: true };
    }
    return { ok: false, error: "فشل التحقق من البصمة." };
  } catch {
    return { ok: false, error: "تم إلغاء البصمة أو فشل التحقق، يمكنك استخدام رمز PIN." };
  }
}
