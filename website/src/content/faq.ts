// Shortened from the README and the FAQ in the app (frontend/src/lib/faq.ts). Change them together.
// The first answer carries the most weight on the page, so it says plainly what the app never touches.
export const faq = [
  {
    q: "Does it touch the game? Can I get banned?",
    a: "It never touches the game. It doesn't read game memory, inject anything or change a file, and it never sends anything back to Riot. It only reads what the Riot Client already publishes on your own PC and the log file Valorant writes, and the code is public, so you can check. I can't speak for Riot, but I built the app to give Vanguard no reason to care.",
  },
  {
    q: "What leaves my PC?",
    a: "Your status goes to Discord. The app gets agent, map and rank names from valorant-api.com, and asks GitHub for updates. It only reads your own details, never those of the other players in your match. There are no accounts and no tracking.",
  },
  {
    q: "Why is my agent only there once the match starts?",
    a: "It comes from Valorant's log file, and that doesn't name your agent until you've loaded in. Until then your status shows your player card. You can keep the card during the match too, if you like it better.",
  },
  {
    q: "Why is the score behind?",
    a: "Riot updates it on a timer, not when a round ends, so it can be 60 to 90 seconds old. Nothing the app does can speed that up.",
  },
  {
    q: "Discord shows nothing. What now?",
    a: "Valorant RPC only talks to Discord while Valorant is running, so an empty status is normal when the game is closed. Check that you're using the Discord desktop app, because the browser version has no Rich Presence.",
  },
  {
    q: "Is it made by Riot?",
    a: "No. It's an independent open-source project, not affiliated with Riot Games. The Valorant artwork belongs to them.",
  },
];
