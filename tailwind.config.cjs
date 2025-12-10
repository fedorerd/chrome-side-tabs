/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "media",
  content: ["./src/**/*.{ts,tsx,html}"],
  theme: {
    extend: {
      colors: {
        panel: "var(--panel)",
        "panel-border": "var(--panel-border)",
        "text-base": "var(--text)",
        accent: "var(--accent)",
        muted: "var(--muted)",
        row: "var(--row)",
        "row-hover": "var(--row-hover)",
        card: "var(--card)",
      },
      borderRadius: {
        sm: "0.25rem",
        DEFAULT: "0.375rem",
        md: "0.5rem",
        lg: "0.625rem",
      },
    },
  },
  plugins: [],
};
