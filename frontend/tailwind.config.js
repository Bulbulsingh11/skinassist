/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#1A2E5A",
          light: "#243d75",
          dark: "#111e3d",
        },
        electric: {
          DEFAULT: "#2F6FEB",
          light: "#4d85f5",
          dark: "#1a56c9",
        },
        cream: "#F8FAFF",
        risk: {
          low: "#22C55E",
          medium: "#F59E0B",
          high: "#EF4444",
        },
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
        heading: ["Fraunces", "serif"],
      },
      borderRadius: {
        "2xl": "16px",
        "3xl": "24px",
        "4xl": "32px",
      },
      boxShadow: {
        card: "0 4px 24px rgba(26,46,90,0.10)",
        glow: "0 0 20px rgba(47,111,235,0.25)",
        "glow-green": "0 0 20px rgba(34,197,94,0.4)",
        "glow-amber": "0 0 20px rgba(245,158,11,0.4)",
        "glow-red": "0 0 20px rgba(239,68,68,0.4)",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: 0 }, "100%": { opacity: 1 } },
        slideUp: {
          "0%": { transform: "translateY(60px)", opacity: 0 },
          "100%": { transform: "translateY(0)", opacity: 1 },
        },
        slideDown: {
          "0%": { transform: "translateY(-20px)", opacity: 0 },
          "100%": { transform: "translateY(0)", opacity: 1 },
        },
        pulse2: {
          "0%, 100%": { opacity: 1, transform: "scale(1)" },
          "50%": { opacity: 0.6, transform: "scale(1.04)" },
        },
        ovalPulse: {
          "0%, 100%": { boxShadow: "0 0 0 0px rgba(47,111,235,0.5)" },
          "50%": { boxShadow: "0 0 0 12px rgba(47,111,235,0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        flap: {
          "0%": { transform: "rotateX(0deg)" },
          "50%": { transform: "rotateX(-30deg)" },
          "100%": { transform: "rotateX(0deg)" },
        },
        heatShift: {
          "0%, 100%": { opacity: 0.7, transform: "scale(1)" },
          "50%": { opacity: 1, transform: "scale(1.08)" },
        },
        springUp: {
          "0%": { transform: "translateY(100%)", opacity: 0 },
          "60%": { transform: "translateY(-8px)", opacity: 1 },
          "80%": { transform: "translateY(4px)" },
          "100%": { transform: "translateY(0)" },
        },
        dotWave: {
          "0%, 80%, 100%": { transform: "scale(0.8)", opacity: 0.4 },
          "40%": { transform: "scale(1)", opacity: 1 },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.4s ease forwards",
        slideUp: "slideUp 0.45s cubic-bezier(0.22,1,0.36,1) forwards",
        slideDown: "slideDown 0.35s ease forwards",
        pulse2: "pulse2 2s ease-in-out infinite",
        ovalPulse: "ovalPulse 2s ease-in-out infinite",
        flap: "flap 2s ease-in-out infinite",
        heatShift: "heatShift 2.5s ease-in-out infinite",
        springUp: "springUp 0.65s cubic-bezier(0.22,1,0.36,1) forwards",
        dotWave: "dotWave 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
