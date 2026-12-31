import { ArrowRight, Globe, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { GetVersion } from "../../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import {
  AUTHOR_WEBSITE_URL,
  DISCORD_COMMUNITY_URL,
  GITHUB_PROFILE_URL,
  openExternal,
} from "../../lib/links";
import { DiscordIcon, GitHubIcon, ValorantRpcMark } from "../icons";

// The About section, told in pictures: what the app does, that it's safe with
// Vanguard, and who made it. The FAQ has the long answers.
export function AboutScreen() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    GetVersion().then(setVersion).catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">About</h1>

      <section className="border-border bg-surface flex flex-col items-center gap-6 rounded-lg border px-6 py-10 text-center">
        <div aria-hidden className="flex items-center gap-5">
          <span className="bg-brand grid size-20 place-items-center rounded-lg text-white">
            <ValorantRpcMark className="size-12" />
          </span>
          <ArrowRight className="text-muted size-6" />
          <span className="bg-discord grid size-20 place-items-center rounded-lg text-white">
            <DiscordIcon className="size-12" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <h2 className="text-lg font-semibold">Valorant RPC</h2>
          <p className="text-muted text-sm">Your matches, on your Discord profile</p>
          {/* A dev build's version is a phrase, not a number, so it takes no "v". */}
          {version && (
            <p className="text-muted text-xs">{/^\d/.test(version) ? `v${version}` : version}</p>
          )}
        </div>
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="border-border bg-surface flex flex-col items-center gap-4 rounded-lg border p-6 text-center">
          <ShieldCheck aria-hidden className="text-ok size-14" strokeWidth={1.5} />
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold">Vanguard safe</h2>
            <p className="text-muted text-sm">Never touches your game files</p>
          </div>
        </section>

        <section className="border-border bg-surface flex flex-col items-center justify-between gap-4 rounded-lg border p-6 text-center">
          <h2 className="text-base font-semibold">Made by haze</h2>
          <div className="flex gap-2">
            <AboutLink href={AUTHOR_WEBSITE_URL} icon={<Globe className="size-7" />}>
              haze.sh
            </AboutLink>
            <AboutLink href={GITHUB_PROFILE_URL} icon={<GitHubIcon className="size-7" />}>
              GitHub
            </AboutLink>
            <AboutLink href={DISCORD_COMMUNITY_URL} icon={<DiscordIcon className="size-7" />}>
              Discord
            </AboutLink>
          </div>
        </section>
      </div>
    </div>
  );
}

function AboutLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        openExternal(href);
      }}
      className="text-muted hover:bg-surface-raised hover:text-text press flex w-20 flex-col items-center gap-2 rounded-md py-3 text-sm font-medium"
    >
      {icon}
      {children}
    </a>
  );
}
