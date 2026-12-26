// What the app would send to Discord, for the demo on the front page.
// Follows internal/discord/presence.go and internal/presence/template in the app.
export type Situation = "in-lobby" | "in-queue" | "agent-select" | "in-match";
export type Line = "details" | "state";
export type Part = "large" | "small" | Line;
export type Templates = Record<Situation, Record<Line, string>>;
export type Picture = { src: string; alt: string };
export type Match = { agent: string; headline: string; flips: string; map: string; score: string; seconds: number; icon: string; portrait: string; splash: string };
export type Look = { matchImage: "agent" | "card"; showRank: boolean };

const MEDIA = "https://media.valorant-api.com";

// Hotlinked like in the app, see docs/adr/0005-hotlink-presence-art.md.
const match = (agent: string, headline: string, flips: string, agentId: string, map: string, mapId: string, score: string, seconds: number): Match => ({
  agent,
  headline,
  flips,
  map,
  score,
  seconds,
  icon: `${MEDIA}/agents/${agentId}/displayicon.png`,
  portrait: `${MEDIA}/agents/${agentId}/fullportrait.png`,
  splash: `${MEDIA}/maps/${mapId}/splash.png`,
});

// The headline reads as one sentence with the agent, like "Staying warm with Phoenix", so each one suits its agent.
// The word after it is the one whose letters flip into rank emblems.
export const matches: Match[] = [
  match("Clove", "Chasing butterflies", "butterflies", "1dbf2edd-4729-0984-3115-daa5eed44993", "Abyss", "224b0a95-48b9-f703-1bd8-67aca101a61f", "8-8", 27 * 60 + 5),
  match("Jett", "Floating through ranked", "ranked", "add6443a-41bd-e414-f6ad-e58d267f4e95", "Ascent", "7eaecc1b-4337-bbf6-6ab9-04b8f06b3319", "7-4", 18 * 60 + 41),
  match("Sage", "Healing hearts", "hearts", "569fdd95-4d10-43ab-ca70-79becc718b46", "Icebox", "e2ad5c54-4114-a870-9641-8ea21279579a", "5-2", 11 * 60 + 36),
  match("Killjoy", "Cozy nights in", "Cozy", "1e58de9c-4950-5125-93e9-a0aee9f98746", "Lotus", "2fe4ed3a-450a-948b-6d6b-e89a78e680a9", "3-1", 6 * 60 + 52),
  match("Phoenix", "Staying warm", "warm", "eb93336a-449b-9c1b-0a54-a891f7921d69", "Sunset", "92584fbe-486a-b1b2-9faa-39b0f486b498", "10-9", 30 * 60 + 14),
  match("Gekko", "Cuddling Wingman", "Wingman", "e370fa57-4757-3604-3648-499e1f642d3f", "Split", "d960549e-485c-e861-8d71-aa9d1aed12a2", "6-3", 15 * 60 + 48),
  match("Omen", "Stargazing", "Stargazing", "8e253930-4c05-31dd-1b6c-968525494517", "Haven", "2bee0dc9-4ffe-519b-1cbd-7fbe763a6047", "12-11", 37 * 60 + 20),
  match("Reyna", "Stealing hearts", "hearts", "a3bfb853-43b2-7238-a4f1-ad90e9e46bcc", "Pearl", "fd267378-4d1d-484f-ff52-77821ed10dc2", "9-5", 22 * 60 + 8),
];

export const rangeSplash = `${MEDIA}/maps/ee613ee9-28b7-4beb-9666-08db13bb2244/splash.png`;

const tierIcon = (tier: number) => `${MEDIA}/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/${tier}/largeicon.png`;

// One emblem for each rank, Iron to Radiant.
export const rankEmblems = [5, 8, 11, 14, 17, 20, 23, 26, 27].map(tierIcon);

const rank: Picture = { src: tierIcon(25), alt: "Immortal 2" };
const logo: Picture = { src: "/art/mark.png", alt: "Valorant RPC" };

// Real player cards people know from the game, shown one after another.
const playerCard = (name: string, id: string): Picture => ({ src: `${MEDIA}/playercards/${id}/displayicon.png`, alt: `Player card: ${name}` });

export const playerCards: Picture[] = [
  playerCard("Playzilla Tactibunny", "a78feb94-4e1f-e845-c253-c182d92db9ef"),
  playerCard("Be Mine: Jett", "bb6ae873-43ec-efb4-3ea6-93ac00a82d4e"),
  playerCard("Dreamwing Lunari", "a02c5c2c-477f-a672-f634-b6b76d352853"),
  playerCard("Caffeine Dreams", "59cb1a87-456b-9b1e-acef-3ca613286339"),
  playerCard("Crying Sage", "a60742e6-418c-365a-9133-7c8e08720bfa"),
  playerCard("Mystbloom", "bc813b8f-497b-db60-13ce-1f818cbdb865"),
];

export const situations: { value: Situation; label: string; seconds: number }[] = [
  { value: "in-lobby", label: "Lobby", seconds: 95 },
  { value: "in-queue", label: "Queue", seconds: 42 },
  { value: "agent-select", label: "Agent select", seconds: 12 },
  { value: "in-match", label: "Match", seconds: 0 },
];

// The app's own defaults, from internal/presence/template/contexts.go.
export const defaults: Templates = {
  "in-lobby": { details: "{mode}", state: "In lobby · {party}" },
  "in-queue": { details: "{mode}", state: "In queue · {party}" },
  "agent-select": { details: "{mode} · {map}", state: "Agent select · {party}" },
  "in-match": { details: "{mode}", state: "In a match · {score}" },
};

export const ideas: Record<Situation, string[]> = {
  "in-lobby": ["{mode}", "In lobby · {party}", "{rank} · Level {account_level}", "Looking for more {party}"],
  "in-queue": ["{mode}", "In queue · {party}", "{rank} · {mode}", "Queueing as {riot_id}"],
  "agent-select": ["{mode} · {map}", "Agent select · {party}", "{rank} · {map}", "Locking in on {map}"],
  "in-match": ["{mode}", "In a match · {score}", "{agent} on {map}", "{rank} · {score}"],
};

export const partNames: Record<Part, string> = {
  large: "Picture during a match",
  small: "Small image",
  details: "First line",
  state: "Second line",
};

export const largeChoices: { value: Look["matchImage"]; label: string }[] = [
  { value: "agent", label: "Agent you're playing" },
  { value: "card", label: "Your player card" },
];

export const smallChoices: { value: boolean; label: string }[] = [
  { value: true, label: "Your rank" },
  { value: false, label: "App logo" },
];

// Hiding the rank takes it out of the text as well, as in the app.
export function tokensFor(situation: Situation, now: Match, look: Look): Record<string, string> {
  const tokens: Record<string, string> = { mode: "Competitive", party: "(2/5)", party_size: "2", max_party_size: "5", riot_id: "Haze", account_level: "312", availability: "Online", idle: "" };
  tokens.rank = look.showRank ? rank.alt : "";
  if (situation === "agent-select" || situation === "in-match") tokens.map = now.map;
  if (situation === "in-match") {
    const [ally, enemy] = now.score.split("-");
    Object.assign(tokens, { agent: now.agent, score: now.score, score_ally: ally, score_enemy: enemy, kills: "" });
  }
  return tokens;
}

// A known token without a value takes its separator with it. An unknown one stays as typed.
export function renderLine(template: string, tokens: Record<string, string>): string {
  return template
    .replace(/\{([a-z]\w*)\}/gi, (typed, key: string) => (key in tokens ? tokens[key] || "\0" : typed))
    .replace(/\s*\0\s*/g, " ")
    .replace(/([-|•·])(?:\s*[-|•·])+/g, "$1")
    .replace(/^[\s\-|•·]+|[\s\-|•·]+$/g, "");
}

export function largePicture(choice: Look["matchImage"], now: Match, card: Picture): Picture {
  return choice === "agent" ? { src: now.icon, alt: now.agent } : card;
}

export function smallPicture(showRank: boolean): Picture {
  return showRank ? rank : logo;
}

export function buildPresence(templates: Templates, situation: Situation, now: Match, look: Look, card: Picture) {
  const tokens = tokensFor(situation, now, look);
  const line = (l: Line) => renderLine(templates[situation][l] || defaults[situation][l], tokens);
  return {
    details: line("details"),
    state: line("state"),
    large: largePicture(situation === "in-match" ? look.matchImage : "card", now, card),
    small: smallPicture(look.showRank),
  };
}
