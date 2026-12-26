import Image from "next/image";
import Link from "next/link";
import { DownloadButton } from "@/components/download-button";
import { DiscordIcon, GitHubIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { links, nav } from "@/content/site";
import { getMemberCount } from "@/lib/discord";
import { formatCompact, getTotalStars } from "@/lib/github";

export async function SiteHeader() {
  const [stars, members] = await Promise.all([getTotalStars("Its-Haze"), getMemberCount(links.discordInvite)]);

  return (
    <header className="site-header">
      <div className="nav-pill">
        <Link href="/#top" className="brand">
          <Image src="/art/mark.png" alt="" width={32} height={32} priority />
          Valorant RPC
        </Link>
        <nav className="nav-main" aria-label="Main">
          {nav.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="nav-side">
          <a href={links.github} aria-label={stars ? `GitHub, ${stars} stars` : "GitHub"} className="social-pill nav-github">
            <GitHubIcon />
            {stars ? <span className="social-count" aria-hidden>{formatCompact(stars)}</span> : null}
          </a>
          <a href={links.discord} aria-label={members ? `Discord server, ${members} members` : "Discord server"} className="social-pill">
            <DiscordIcon />
            {members ? <span className="social-count" aria-hidden>{formatCompact(members)}</span> : null}
          </a>
          <ThemeToggle />
          <DownloadButton size="sm" className="glass-btn--ink" />
        </div>
      </div>
    </header>
  );
}
