import localFont from "next/font/local";

export const Chocolate = localFont({
  src: [
    {
      path: "./fonts/ChocolateClassicalSans-Regular.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-chocolate",
  adjustFontFallback: false,
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    "Inter",
    "Segoe UI",
    "Roboto",
    "sans-serif",
    "Apple Color Emoji",
    "Segoe UI Emoji",
    "Segoe UI Symbol",
    "Noto Color Emoji",
  ],
});