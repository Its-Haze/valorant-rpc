import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DownloadButton } from "@/components/download-button";
import { guide, links } from "@/content/site";

const title = "How to Show Valorant and Your Rank on Discord";
const description = "How to show Valorant on your Discord status, add your agent and rank, and fix a status that isn't showing up.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: guide },
  openGraph: { siteName: "Valorant RPC", type: "article", locale: "en_US", url: guide, title, description, images: "/opengraph-image.png" },
};

const shots = [
  { src: "/suite/before.png", width: 478, height: 165, alt: "Valorant's own Discord status during a match", caption: "Valorant's own status" },
  { src: "/suite/after.png", width: 470, height: 163, alt: "The same match with Valorant RPC, showing Phoenix and a rank emblem", caption: "The same match with Valorant RPC" },
];

export default function Guide() {
  return (
    <article className="guide" id="top">
      <h1 className="display">How to show Valorant on Discord</h1>
      <p>
        Discord can show that you&apos;re playing Valorant without any extra app. If you want your agent and rank there too, Valorant
        RPC adds them for free.
      </p>
      <div className="guide-shots">
        {shots.map(({ caption, ...s }) => (
          <figure key={s.src}>
            <Image {...s} alt={s.alt} unoptimized />
            <figcaption>{caption}</figcaption>
          </figure>
        ))}
      </div>

      <h2>Turn on your Discord status</h2>
      <ol>
        <li>Open the Discord desktop app on your PC. The browser version can&apos;t see your games.</li>
        <li>
          Go to <b>User Settings</b>, then <b>Activity Privacy</b>.
        </li>
        <li>
          Turn on <b>Share my activity</b>.
        </li>
        <li>Start Valorant. It shows up under your name.</li>
      </ol>

      <h2>Show your agent and rank</h2>
      <ol>
        <li>Download Valorant RPC and run the installer.</li>
        <li>
          If Windows warns you, click <b>More info</b>, then <b>Run anyway</b>. The app isn&apos;t code-signed, because a certificate costs
          $100 a year.
        </li>
        <li>Open Valorant and Discord, in any order.</li>
      </ol>
      <p>
        Your player card shows in the lobby, and your agent takes its place once the match starts. In Competitive, your rank sits in the
        corner of the picture. You can hide your rank if you&apos;d rather keep it to yourself.
      </p>
      <DownloadButton className="glass-btn--ink" />

      <h2>Valorant isn&apos;t showing on Discord</h2>
      <ul>
        <li>
          <b>You&apos;re set to Invisible.</b> Discord hides your games too. Switch to Online.
        </li>
        <li>
          <b>Activity sharing is off.</b> Check <b>Share my activity</b> again. Discord also has a switch for each server.
        </li>
        <li>
          <b>You&apos;re using Discord in a browser.</b> Use the desktop app.
        </li>
        <li>
          <b>Valorant RPC is paused.</b> Pause is on the app&apos;s Behavior page.
        </li>
        <li>
          <b>The game is closed.</b> Valorant RPC clears your status until you open Valorant again.
        </li>
      </ul>
      <p>
        Still nothing? Ask on <a href={links.discord}>my Discord server</a> and I&apos;ll help.
      </p>

      <h2>Do I need to link my Riot account?</h2>
      <p>
        Not for Valorant RPC. It has no accounts and never asks for your Riot login. Linking Riot and Discord is a separate thing that adds{" "}
        <a href="https://support.riotgames.com/en-us/valorant/account/valorant-discord-account-linking">
          a shared friend list and lobby invites
        </a>
        .
      </p>

      <h2>Can I get banned for it?</h2>
      <p>
        Valorant RPC never touches the game. It only reads what the Riot Client already publishes on your own PC and Valorant&apos;s log
        file. I can&apos;t speak for Riot, but there&apos;s <Link href="/#faq">more about that in the FAQ</Link>, and{" "}
        <a href={links.repo}>the code is public</a>.
      </p>
    </article>
  );
}
