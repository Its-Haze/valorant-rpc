import Image from "next/image";
import Link from "next/link";
import { guide, links, nav } from "@/content/site";

const columns = [
  { title: "Valorant RPC", items: [...nav, { label: "Show Valorant on Discord", href: guide }, { label: "Report a bug", href: links.issues }] },
  {
    title: "More from Haze",
    items: [
      { label: "Aion RPC", href: links.aionRpc },
      { label: "League RPC", href: links.leagueRpc },
      { label: "odyle.app", href: links.odyle },
      { label: "haze.sh", href: links.haze },
    ],
  },
  {
    title: "Community",
    items: [
      { label: "Discord server", href: links.discord },
      { label: "GitHub", href: links.repo },
      { label: "Ko-fi", href: links.kofi },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="foot-about">
        <Link href="/#top" className="brand">
          <Image src="/art/mark.png" alt="" width={32} height={32} />
          Valorant RPC
        </Link>
        <p>
          Made by <a href={links.haze}>Haze</a>, free and open source. It isn&apos;t affiliated with or endorsed by Riot Games, who own
          Valorant and its artwork.
        </p>
      </div>
      {columns.map((col) => (
        <nav key={col.title} aria-label={col.title}>
          <h2>{col.title}</h2>
          {col.items.map((item) => (
            <a key={item.label} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
      ))}
    </footer>
  );
}
