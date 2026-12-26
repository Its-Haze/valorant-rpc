# Valorant RPC website

Next.js 16, the same setup as aionrpc.app and haze.sh.

    npm install
    npm run dev

- Text lives in `src/content` and `src/app/page.tsx`, agents, maps and choices in `src/lib/presence.ts`.
- The download button asks GitHub for the latest release and links straight to its `-setup.exe`. Without a release it opens the releases page.
- The GitHub and Discord icons show total stars and server members on hover. If a lookup fails, only the icon shows.
- The site's address, https://valorantrpc.app, is set in `src/content/site.ts`. Share links and the sitemap use it.
- `GITHUB_TOKEN` is optional and only raises GitHub's rate limit.
- On Vercel, set the root directory to `website`.

`PRODUCT.md` and `DESIGN.md` say who the site is for and what to keep when changing it.
