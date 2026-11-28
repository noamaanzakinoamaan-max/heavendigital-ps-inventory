import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0f",
        panel: "#111118",
        panel2: "#17171f",
        panel3: "#1e1e28",
        line: "#22222e",
        brand: "#e50914",
        branddark: "#b80710",
        brandsoft: "rgba(229,9,20,0.12)",
        muted: "#8a8a99",
        good: "#22c55e",
        warn: "#f59e0b",
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(229,9,20,0.25)",
      },
    },
  },
  plugins: [],
} satisfies Config;
