// محرك ذكي لتشغيل Gemini (نصوص + صور فواتير OCR) مع تبديل تلقائي فوري عند الضغط

const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-3.8-flash",
  "gemini-2.0-flash-lite",
];

export async function callGeminiWithFallback(options: {
  apiKey: string;
  prompt: string;
  jsonMode?: boolean;
  inlineImage?: { mimeType: string; data: string } | null;
}): Promise<{ text: string; modelUsed: string }> {
  const { apiKey, prompt, jsonMode = false, inlineImage = null } = options;
  let lastError = "الخدمة مشغولة حالياً، يرجى المحاولة مرة أخرى بعد لحظات.";

  const parts: any[] = [{ text: prompt }];
  if (inlineImage?.data && inlineImage?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: inlineImage.mimeType,
        data: inlineImage.data,
      },
    });
  }

  for (const model of MODEL_CANDIDATES) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    try {
      const body: any = {
        contents: [{ role: "user", parts }],
      };
      if (jsonMode) {
        body.generationConfig = { responseMimeType: "application/json" };
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        }
      );

      clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: any) => p?.text || "")
            .join("")
            .trim() || "";
        if (text) {
          return { text, modelUsed: model };
        }
      }

      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      lastError = errMsg;

      if (res.status === 404 || res.status === 429 || res.status === 503 || res.status === 500) {
        continue;
      }

      throw new Error(errMsg);
    } catch (err: any) {
      clearTimeout(timeout);
      if (err?.name === "AbortError") {
        lastError = "انتهت مهلة الاستجابة، جاري تجربة نموذج أسرع...";
        continue;
      }
      lastError = err?.message || lastError;
      continue;
    }
  }

  throw new Error(lastError);
}
