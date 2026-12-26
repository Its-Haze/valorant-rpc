import type { Metadata } from "next";
import Image from "next/image";
import { DownloadButton } from "@/components/download-button";
import { Features } from "@/components/features";
import { ArrowUpRight, DiscordIcon, GitHubIcon } from "@/components/icons";
import { Reveal, RevealWords } from "@/components/reveal";
import { StatusDemo } from "@/components/status-demo";
import { faq } from "@/content/faq";
import { guide, links } from "@/content/site";
import { rangeSplash } from "@/lib/presence";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { siteName: "Valorant RPC", type: "website", locale: "en_US", url: "/" },
};

// Tells Google the site's name and what the app is. Only facts, so no rating.
const about = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: "Valorant RPC", alternateName: ["ValorantRPC", "valorantrpc.app"], url: `${links.site}/` },
    {
      "@type": "SoftwareApplication",
      name: "Valorant RPC",
      description: "Discord Rich Presence for Valorant. Shows your agent, rank, map and score on your Discord status.",
      url: `${links.site}/`,
      image: `${links.site}/art/mark.png`,
      downloadUrl: links.releases,
      sameAs: links.repo,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Windows",
      license: `${links.repo}/blob/main/LICENSE`,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      author: { "@type": "Person", name: "Haze", url: links.haze },
    },
  ],
};

const steps = [
  { title: "Run the installer", text: "Download the setup file from GitHub and open it." },
  {
    title: "Get past the Windows warning",
    text: "The app isn't code-signed, because a certificate costs $100 a year. Click More info, then Run anyway.",
  },
  { title: "Open Valorant and Discord", text: "In any order. Your status shows up once the game is running." },
];

const suite = [
  {
    name: "Aion RPC",
    text: "Your character, class and dungeon.",
    href: links.aionRpc,
    tone: "aion",
    shot: { src: "/suite/aion-status.png", width: 470, height: 163, alt: "Aion RPC on a Discord profile" },
  },
  {
    name: "League RPC",
    text: "Your skin, rank, KDA and queue.",
    href: links.leagueRpc,
    tone: "league",
    shot: { src: "/suite/league-in_client_icon_1.png", width: 263, height: 133, alt: "League RPC on a Discord profile" },
  },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, "\\u003c") }} />
      <StatusDemo>
        <p className="lede rise rise-2">
          Valorant RPC is a free Discord Rich Presence app for Windows. It shows your agent, rank and score on your Discord status.
        </p>
        <div className="actions rise rise-2">
          <DownloadButton size="lg" className="glass-btn--ink" />
          <a href={links.repo} className="quiet-btn">
            <GitHubIcon />
            See the code
          </a>
        </div>
      </StatusDemo>

      <section id="features" className="block">
        <RevealWords text="The little things" className="display" />
        <Features />
      </section>

      <section id="install" className="block install">
        <div>
          <RevealWords text="Up and running" className="display" />
          <p className="section-note">For Windows, with the Discord desktop app.</p>
          <DownloadButton className="glass-btn--ink" />
        </div>
        <ol>
          {steps.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="block">
        <RevealWords text="Play something else too?" className="display" />
        <p className="section-note">Valorant RPC&apos;s siblings work the same way, and all three run side by side.</p>
        <div className="suite">
          {suite.map((s, i) => (
            <Reveal key={s.name} variant="tilt" delay={i * 90}>
              <a href={s.href} className="suite-card" data-tone={s.tone}>
                <span className="suite-shot">
                  <Image {...s.shot} alt={s.shot.alt} unoptimized />
                </span>
                <h3>
                  {s.name}
                  <ArrowUpRight />
                </h3>
                <p>{s.text}</p>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="faq" className="block faq">
        <div>
          <RevealWords text="Fair questions" className="display" />
          <p className="section-note">
            Is your status not showing up? <a href={guide}>Here&apos;s how to show Valorant on Discord.</a>
          </p>
        </div>
        <div>
          {faq.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="block">
        <Reveal variant="scale" className="cta">
          <Image src={rangeSplash} alt="" fill sizes="(min-width: 1160px) 1120px, 100vw" />
          <div>
            <h2 className="display">See you in queue.</h2>
            <p>Releases, help and feature requests all happen on my Discord server.</p>
            <div className="actions">
              <DownloadButton className="glass-btn--light" />
              <a href={links.discord} className="glass-btn glass-btn--ghost">
                <DiscordIcon />
                Join the Discord
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
