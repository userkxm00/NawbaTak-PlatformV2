/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./context/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        gold: "#D4AF37",
        "gold-dim": "rgba(212,175,55,0.12)",
        "gold-border": "rgba(212,175,55,0.3)",
        bg: "#0E0E17",
        surface: "#1A1A2E",
        "surface-2": "#12121F",
        border: "rgba(255,255,255,0.06)",
        "text-primary": "#FFFFFF",
        "text-secondary": "rgba(255,255,255,0.7)",
        "text-muted": "rgba(255,255,255,0.4)",
        success: "#4ADE80",
        error: "#F87171",
        info: "#60A5FA",
      },
      fontFamily: {
        tajawal: ["Tajawal_400Regular"],
        "tajawal-bold": ["Tajawal_700Bold"],
        "tajawal-extra": ["Tajawal_800ExtraBold"],
        inter: ["Inter_400Regular"],
        "inter-bold": ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
