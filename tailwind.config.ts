import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 20px 60px rgba(22, 33, 29, 0.12)",
      },
      colors: {
        ink: "var(--ink)",
        surface: "var(--surface)",
        accent: "var(--accent)",
        sage: "var(--sage)",
        coral: "var(--coral)",
      },
      fontFamily: {
        heading: ["\"Avenir Next\"", "\"Trebuchet MS\"", "ui-sans-serif", "sans-serif"],
        body: ["\"Segoe UI\"", "\"Trebuchet MS\"", "ui-sans-serif", "sans-serif"],
        editorial: ["Iowan Old Style", "Palatino Linotype", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
