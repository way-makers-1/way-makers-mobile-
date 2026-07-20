import type { Config } from "tailwindcss";

/**
 * Way Makers design tokens.
 * Each hub gets its own accent color (see `hub` key) so sections feel visually
 * distinct while sharing the same underlying component library.
 */
const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Neutral surface palette
        surface: {
          DEFAULT: "var(--surface)",
          subtle: "var(--surface-subtle)",
          raised: "var(--surface-raised)",
          border: "var(--surface-border)",
        },
        // Foreground text tones
        ink: {
          DEFAULT: "var(--ink)",
          muted: "var(--ink-muted)",
          subtle: "var(--ink-subtle)",
          inverted: "var(--ink-inverted)",
        },
        // Brand + hub accents
        brand: {
          DEFAULT: "var(--brand)",
          fg: "var(--brand-fg)",
          hover: "var(--brand-hover)",
        },
        hub: {
          dashboard: "var(--hub-dashboard)",
          learning: "var(--hub-learning)",
          english: "var(--hub-english)",
          tasks: "var(--hub-tasks)",
          community: "var(--hub-community)",
          meetings: "var(--hub-meetings)",
          profile: "var(--hub-profile)",
          notifications: "var(--hub-notifications)",
          marketplace: "var(--hub-marketplace)",
          knowledge: "var(--hub-knowledge)",
          help: "var(--hub-help)",
          admin: "var(--hub-admin)",
          teams: "var(--hub-teams)",
          files: "var(--hub-files)",
        },
        // States
        success: {
          DEFAULT: "var(--success)",
          fg: "var(--success-fg)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          fg: "var(--warning-fg)",
        },
        danger: {
          DEFAULT: "var(--danger)",
          fg: "var(--danger-fg)",
        },
        info: {
          DEFAULT: "var(--info)",
          fg: "var(--info-fg)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.25rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)",
        raised:
          "0 4px 12px rgba(15, 23, 42, 0.08), 0 2px 4px rgba(15, 23, 42, 0.04)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        "slide-in": "slide-in 0.25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
