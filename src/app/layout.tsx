import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter-tight";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Laser Plasma Accelerator — Electron beams for biomedical waste treatment",
  description:
    "Laser Plasma Accelerator is a research-stage deep-tech company developing LPA-powered electron-beam technology for biomedical waste treatment and environmental remediation.",
};

export const viewport: Viewport = {
  themeColor: "#040506",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
