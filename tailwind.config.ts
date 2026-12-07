import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: {
      ink: "#17151f", muted: "#777483", line: "#eeeaf2",
      purple: { 50: "#faf3ff", 100: "#f2ddff", 500: "#a100c8", 600: "#8500a7", 700: "#650080" }
    },
    boxShadow: { soft: "0 12px 35px rgba(33, 15, 45, .06)" }
  }},
  plugins: []
};
export default config;
