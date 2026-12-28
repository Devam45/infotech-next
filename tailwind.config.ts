import type { Config } from "tailwindcss";
import { WIDE } from "./src/lib/wide";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "rgb(var(--border) / <alpha-value>)",
        input: "rgb(var(--input) / <alpha-value>)",
        ring: "rgb(var(--ring) / <alpha-value>)",
        background: "rgb(var(--background) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--primary) / <alpha-value>)",
          foreground: "rgb(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary) / <alpha-value>)",
          foreground: "rgb(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: "rgb(var(--destructive) / <alpha-value>)",
        muted: {
          DEFAULT: "rgb(var(--muted) / <alpha-value>)",
          foreground: "rgb(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          foreground: "rgb(var(--accent-foreground) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "rgb(var(--popover) / <alpha-value>)",
          foreground: "rgb(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "rgb(var(--card) / <alpha-value>)",
          foreground: "rgb(var(--card-foreground) / <alpha-value>)",
        },
        chart: {
          "1": "rgb(var(--chart-1) / <alpha-value>)",
          "2": "rgb(var(--chart-2) / <alpha-value>)",
          "3": "rgb(var(--chart-3) / <alpha-value>)",
          "4": "rgb(var(--chart-4) / <alpha-value>)",
          "5": "rgb(var(--chart-5) / <alpha-value>)",
        },
        sidebar: {
          DEFAULT: "rgb(var(--sidebar) / <alpha-value>)",
          foreground: "rgb(var(--sidebar-foreground) / <alpha-value>)",
          primary: "rgb(var(--sidebar-primary) / <alpha-value>)",
          "primary-foreground": "rgb(var(--sidebar-primary-foreground) / <alpha-value>)",
          accent: "rgb(var(--sidebar-accent) / <alpha-value>)",
          "accent-foreground": "rgb(var(--sidebar-accent-foreground) / <alpha-value>)",
          border: "rgb(var(--sidebar-border) / <alpha-value>)",
          ring: "rgb(var(--sidebar-ring) / <alpha-value>)",
        },
        // Palette tokens (globals.css, DESIGN.md), theme-aware, so day and
        // night swap together.
        stone: "rgb(var(--c-bg) / <alpha-value>)",
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        sheet: "rgb(var(--c-sheet) / <alpha-value>)",
        mist: "rgb(var(--c-mist) / <alpha-value>)",
        haze: "rgb(var(--c-haze) / <alpha-value>)",
        sand: "rgb(var(--c-sand) / <alpha-value>)",
        glow: "rgb(var(--c-glow) / <alpha-value>)",
        lamp: "rgb(var(--c-lamp) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
        },
        line: "rgb(var(--c-line) / <alpha-value>)",
        ok: "rgb(var(--c-ok) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        // WhatsApp's green, deepened so white text on it passes AA.
        wa: "rgb(var(--c-wa) / <alpha-value>)",
        brand: {
          DEFAULT: "rgb(var(--c-accent) / <alpha-value>)",
          ink: "rgb(var(--c-accent-ink) / <alpha-value>)",
          // Legacy alias, same blue.
          light: "rgb(var(--c-accent) / <alpha-value>)",
        },
        aqua: "rgb(var(--c-accent-2) / <alpha-value>)",
        iris: "rgb(var(--c-accent-3) / <alpha-value>)",
        warm: "rgb(var(--c-warm) / <alpha-value>)",
        // Fixed paint: the same by day and by night.
        coal: "#121c30",
        // Legacy alias kept so untouched screens still compile.
        "brand-accent": {
          DEFAULT: "rgb(var(--c-accent-3) / <alpha-value>)",
          light: "rgb(var(--c-accent-3) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--shadow-color) / 0.05), 0 6px 16px -10px rgb(var(--shadow-color) / 0.14)",
        lift: "0 2px 6px -2px rgb(var(--shadow-color) / 0.1), 0 18px 40px -18px rgb(var(--shadow-color) / 0.3)",
        glow: "none",
      },
      borderRadius: {
        "4xl": "2rem",
        lg: "var(--radius)",
        md: "0.5rem",
        sm: "0.375rem",
      },
      // One emphasis weight for the whole site.
      fontWeight: { bold: "600" },
      transitionTimingFunction: { pop: "var(--pop)" },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    ({ addVariant }: { addVariant: (name: string, rule: string) => void }) => {
      addVariant("narrow", `@media not all and ${WIDE}`);
      addVariant("wide", `@media ${WIDE}`);
    },
  ],
};

export default config;
