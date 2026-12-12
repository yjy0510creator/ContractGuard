/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0E1B2A",
        "ink-soft": "#1B2C3F",
        paper: "#F6F3EC",
        "paper-deep": "#EEE9DE",
        gold: "#C6A15B",
        "gold-soft": "#E8D6B0",
        rust: "#B6472F",
        "rust-soft": "#F3DDD5",
        amber: "#C77D24",
        moss: "#2F7D5D",
        "moss-soft": "#DCEBE3",
        slate: "#68727E",
      },
      fontFamily: {
        sans: [
          "Noto Sans SC",
          "PingFang SC",
          "Microsoft YaHei",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: [
          "Noto Serif SC",
          "Songti SC",
          "SimSun",
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(14,27,42,0.04), 0 12px 32px rgba(14,27,42,0.06)",
        lift: "0 24px 60px rgba(14,27,42,0.14)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        "scan": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(400%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        scan: "scan 2.8s linear infinite",
      },
    },
  },
  plugins: [],
};
