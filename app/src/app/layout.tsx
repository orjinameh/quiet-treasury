import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quiet Treasury — private BNB Chain payouts",
  description:
    "Route-attested BEP-20 treasury payouts with Nym mixnet enforcement and pre-send CSP blocking.",
};

const themeScript = `(function(){try{var s=localStorage.getItem('qt-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=s==='dark'||s==='light'?s:(d?'dark':'light');}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
