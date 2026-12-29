import { Inter, Plus_Jakarta_Sans } from "next/font/google";

/**
 * Shared font definitions. Imported by the root layout and by `global-error`,
 * which renders its own document outside the root layout.
 */
export const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const fontHeading = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});
