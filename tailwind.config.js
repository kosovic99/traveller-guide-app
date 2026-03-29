/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",        //
    // "./projects/**/*.{html,ts}", //
  ],
  theme: {
    extend: {
      screens: {
        s900: "900px",
        s1200: "1200px",
        s1500: "1500px",
        s1800: "1800px",
      },
    },
    fontFamily: {
      mono: ["Monaco", "Menlo", "Consolas", "Liberation Mono", "monospace"],

    },
  },
  darkMode: "class",
  plugins: [],
};
