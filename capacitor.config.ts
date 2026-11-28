import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mizanai.app",
  appName: "ميزان AI",
  webDir: "public",
  server: {
    url: "https://mizan-ai-saas-ed2h.vercel.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#0B0F19",
  },
};

export default config;
