import Image from "next/image";
import { DownloadButton } from "@/components/download-button";
import { Features } from "@/components/features";
import { ArrowUpRight, DiscordIcon, GitHubIcon } from "@/components/icons";
import { Reveal, RevealWords } from "@/components/reveal";
import { StatusDemo } from "@/components/status-demo";
import { faq } from "@/content/faq";
import { links } from "@/content/site";
import { rangeSplash } from "@/lib/presence";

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
      <StatusDemo>
        <p className="lede rise rise-2">
          Valorant RPC is a free Windows app that puts your agent, rank and score on your Discord profile.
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
        <RevealWords text="Fair questions" className="display" />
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
