# Design

Part of the same family as haze.sh, odyle.app and aionrpc.app. It started as a copy of the aionrpc.app website, so a fix to a shared part usually belongs in both.

## Shared with the family

- Mona Sans, headings at weight 600, 110% width and -0.04em.
- White page (near-black at night), floating glass header, glass buttons with a rainbow halo on hover.
- A headline with one changing word in a pill. Letters both words share glide across.
- Headline letters turn into objects under the pointer. Here they are the nine rank emblems, Iron to Radiant.
- Tinted cards, one 7 columns wide and one 5.
- The stage: the headline, the art and the card always agree, and clicking a part of the card changes it.

## Only here

- **The agent stands on their map**, and the status card overlaps them. The map is 16:9 and shown whole. The agent is sized so the card covers them from the chest down.
- The switch under the card picks the situation (lobby, queue, agent select, match), because the app has a template for each. Aion's switch is for privacy, which this app doesn't have.
- The status starts on the app's own default text. A line offers a few finished texts to pick from. Never show the app's `{tokens}` or a text field here, because they make the app look complicated to someone who hasn't downloaded it yet.
- Agents only show during a match, so the headline stops changing in the other situations.
- The whole headline changes with the agent, like "Staying warm with Phoenix". Keep the lines cute, short and true to that agent. Jett comes first. Letters turn into emblems on their own only once, on "ranked" when the page opens. Never on long words, and never when the agent changes. The line under it says plainly what the app does.
- Outside a match the status shows a player card, and it moves through six real ones. Pick cards that are cute and well known in the game.
- Red marks what you can pick on the card. The page itself has no colour of its own.
- The wide feature card compares Valorant's own status with this one, using real screenshots.
- Art is hotlinked from valorant-api.com through Next's image optimizer, for the reasons in `../docs/adr/0005-hotlink-presence-art.md`.

## Keep

- One solid button per view, and it downloads the app. Everything beside it is quiet.
- The Discord card keeps Discord's dark colours in both themes. The theme follows the system until someone uses the toggle.
- Motion stops under `prefers-reduced-motion`, and the stage waits while the pointer is on it or a menu is open.
- Helper text only where something needs explaining.
