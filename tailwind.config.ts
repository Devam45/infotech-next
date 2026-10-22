import type { Config } from "tailwindcss";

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
        // "Daylight showroom" palette (globals.css): ground, white cards,
        // slate ink, ISS blue with cyan and violet companions. All are
        // theme-aware tokens, so light/dark swap together.
        stone: "rgb(var(--c-bg) / <alpha-value>)",
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        sheet: "rgb(var(--c-sheet) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
        },
        line: "rgb(var(--c-line) / <alpha-value>)",
        ok: "rgb(var(--c-ok) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        // WhatsApp's own dark green: white text on it passes AA (7:1).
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
        // Legacy alias kept so untouched screens still compile.
        "brand-accent": {
          DEFAULT: "rgb(var(--c-accent-3) / <alpha-value>)",
          light: "rgb(var(--c-accent-3) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--shadow-color) / 0.05), 0 12px 32px -12px rgb(var(--shadow-color) / 0.18)",
        lift: "0 2px 4px rgb(var(--shadow-color) / 0.06), 0 28px 56px -18px rgb(var(--shadow-color) / 0.30)",
        glow: "0 10px 30px -8px rgb(var(--c-accent) / 0.55)",
      },
      borderRadius: {
        "4xl": "2rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // Apple-style weights: "extrabold" headings render at 700, never 800.
      fontWeight: {
        extrabold: "700",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-deva)", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "var(--font-deva)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "gradient-x": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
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
        // INF-056 atmosphere animations
        "mesh-drift-1": {
          "0%, 100%": { transform: "translate(0%, 0%) scale(1)" },
          "33%": { transform: "translate(8%, -5%) scale(1.1)" },
          "66%": { transform: "translate(-4%, 8%) scale(0.95)" },
        },
        "mesh-drift-2": {
          "0%, 100%": { transform: "translate(0%, 0%) scale(1)" },
          "50%": { transform: "translate(-7%, 6%) scale(1.05)" },
        },
        "mesh-drift-3": {
          "0%, 100%": { transform: "translate(0%, 0%) scale(0.9)" },
          "40%": { transform: "translate(5%, 4%) scale(1.1)" },
          "80%": { transform: "translate(-3%, -6%) scale(1)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.7", transform: "scale(1.15)" },
        },
        "drift-up": {
          "0%": { transform: "translateY(100vh) translateX(0)", opacity: "0" },
          "10%": { opacity: "0.12" },
          "90%": { opacity: "0.12" },
          "100%": { transform: "translateY(-20vh) translateX(20px)", opacity: "0" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "bounce-attention": {
          "0%, 100%": { transform: "translateY(0)" },
          "40%": { transform: "translateY(-12px)" },
          "60%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        "gradient-x": "gradient-x 6s ease infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "mesh-drift-1": "mesh-drift-1 22s ease-in-out infinite",
        "mesh-drift-2": "mesh-drift-2 28s ease-in-out infinite",
        "mesh-drift-3": "mesh-drift-3 35s ease-in-out infinite",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        "bounce-attention": "bounce-attention 0.8s ease-in-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
