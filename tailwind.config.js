/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // shadcn primitives keep their HSL-channel variables
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "sb-sm": "6px",
        sb: "8px",
        "sb-md": "10px",
        "sb-lg": "14px",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      fontSize: {
        13: ["13px", { lineHeight: "1.45" }],
        14: ["14px", { lineHeight: "1.45" }],
        16: ["16px", { lineHeight: "1.45" }],
        22: ["22px", { lineHeight: "1.3", letterSpacing: "-0.01em" }],
      },
      boxShadow: {
        "elev-1": "var(--sb-elev-1)",
        "elev-2": "var(--sb-elev-2)",
        "elev-3": "var(--sb-elev-3)",
      },
      colors: {
        // shadcn semantic — preserved
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",

        // SheetBoard utilities — direct CSS variables
        bg: "var(--sb-bg)",
        surface: {
          DEFAULT: "var(--sb-surface)",
          2: "var(--sb-surface-2)",
          hover: "var(--sb-surface-hover)",
        },
        "sb-border": {
          DEFAULT: "var(--sb-border)",
          strong: "var(--sb-border-strong)",
        },
        overlay: "var(--sb-overlay)",
        text: {
          DEFAULT: "var(--sb-text)",
          2: "var(--sb-text-2)",
          3: "var(--sb-text-3)",
        },
        brand: {
          DEFAULT: "var(--sb-brand)",
          hover: "var(--sb-brand-hover)",
          soft: "var(--sb-brand-soft)",
          ring: "var(--sb-brand-ring)",
          fg: "var(--sb-on-brand)",
        },
        backlog: {
          DEFAULT: "var(--sb-sem-backlog)",
          soft: "var(--sb-sem-backlog-soft)",
        },
        progress: {
          DEFAULT: "var(--sb-sem-progress)",
          soft: "var(--sb-sem-progress-soft)",
        },
        done: {
          DEFAULT: "var(--sb-sem-done)",
          soft: "var(--sb-sem-done-soft)",
        },
      },
      transitionDuration: {
        150: "150ms",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
