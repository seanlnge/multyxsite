import localFont from "next/font/local";

export const ChakraPetch = localFont({
  src: [
    {
      path: "./fonts/ChakraPetch-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/ChakraPetch-LightItalic.ttf",
      weight: "300",
      style: "italic",
    },
    {
      path: "./fonts/ChakraPetch-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/ChakraPetch-Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/ChakraPetch-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/ChakraPetch-MediumItalic.ttf",
      weight: "500",
      style: "italic",
    },
    {
      path: "./fonts/ChakraPetch-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/ChakraPetch-SemiBoldItalic.ttf",
      weight: "600",
      style: "italic",
    },
    {
      path: "./fonts/ChakraPetch-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/ChakraPetch-BoldItalic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-chakra-petch",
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