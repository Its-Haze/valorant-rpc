import type { Metadata, Viewport } from "next";
import "@fontsource-variable/mona-sans/wdth.css";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { links } from "@/content/site";

const description = "A free Windows app that shows your Valorant agent, rank and score on your Discord profile.";

export const metadata: Metadata = {
  metadataBase: new URL(links.site),
  title: "Valorant RPC: Discord Rich Presence for Valorant",
  description,
  authors: [{ name: "Haze", url: "https://haze.sh" }],
  alternates: { canonical: "/" },
  openGraph: { siteName: "Valorant RPC", type: "website", locale: "en_US", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

// Follows the system until someone uses the toggle. Runs before the first paint, so dark never flashes white.
const theme = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
