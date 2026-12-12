/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111315",
        "ink-2": "#1B1D1F",
        "ink-3": "#2A2D30",
        paper: "#F4F1EA",
        "paper-2": "#EAE5DA",
        "paper-3": "#FBF9F4",
        seal: "#C53B2C",
        "seal-dark": "#9E2D22",
        moss: "#2F5D50",
        ochre: "#8A6A2F",
        amber: "#A8552A",
        rust: "#B23A2E",
        slate: "#6E6A61",
        line: "#D6CFC1",
        "line-dark": "#2A2D30",
        // 兼容旧页面的 gold token，统一收敛到赭石色
        gold: "#8A6A2F",
      },
      fontFamily: {
        sans: [
          "MiSans",
          "HarmonyOS Sans SC",
          "Source Han Sans SC",
          "PingFang SC",
          "Microsoft YaHei",
          "sans-serif",
        ],
        display: [
          "Source Han Serif SC",
          "Noto Serif SC",
          "Songti SC",
          "SimSun",
          "serif",
        ],
        mono: ["IBM Plex Mono", "SFMono-Regular", "Consolas", "monospace"],
      },
      borderRadius: {
        none: "0",
        sm: "2px",
        DEFAULT: "3px",
        md: "4px",
        lg: "6px",
        xl: "8px",
        "2xl": "10px",
        "3xl": "12px",
        full: "9999px",
      },
      boxShadow: {
        card: "none",
        lift: "0 24px 60px rgba(17,19,21,0.16)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "seal-in": {
          "0%": { opacity: "0", transform: "scale(0.92) rotate(-3deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(-2deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        "seal-in": "seal-in 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};
