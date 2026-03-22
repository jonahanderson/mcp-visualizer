import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        border: "hsl(var(--border))",
        ring: "hsl(var(--ring))",
        primary: "hsl(var(--primary))",
        "primary-foreground": "hsl(var(--primary-foreground))",
        secondary: "hsl(var(--secondary))",
        "secondary-foreground": "hsl(var(--secondary-foreground))",
        accent: "hsl(var(--accent))",
        "accent-foreground": "hsl(var(--accent-foreground))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        danger: "hsl(var(--danger))",
      },
      boxShadow: {
        glow: "0 16px 60px -24px rgba(11, 20, 37, 0.35)",
      },
      backgroundImage: {
        grid:
          "linear-gradient(to right, color-mix(in srgb, hsl(var(--border)) 38%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, hsl(var(--border)) 38%, transparent) 1px, transparent 1px)",
      },
      fontFamily: {
        sans: [
          "\"Avenir Next\"",
          "\"Segoe UI\"",
          "\"Trebuchet MS\"",
          "sans-serif",
        ],
        display: [
          "\"Iowan Old Style\"",
          "\"Palatino Linotype\"",
          "Palatino",
          "\"Book Antiqua\"",
          "serif",
        ],
        mono: ["\"IBM Plex Mono\"", "\"SFMono-Regular\"", "monospace"],
      },
      animation: {
        float: "float 10s ease-in-out infinite",
        fadeIn: "fadeIn 0.5s ease-out",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
