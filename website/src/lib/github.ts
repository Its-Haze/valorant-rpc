import { cacheLife } from "next/cache";

const API = "https://api.github.com";

function headers(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  return { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export type Release = { version: string; url: string };

// Null when there is no release yet or GitHub did not answer.
export async function getRelease(): Promise<Release | null> {
  "use cache";
  cacheLife("minutes");

  try {
    const res = await fetch(`${API}/repos/Its-Haze/valorant-rpc/releases/latest`, { headers: headers() });
    if (!res.ok) return null;
    const data = (await res.json()) as { tag_name: string; html_url: string; assets: { name: string; browser_download_url: string }[] };
    const setup = data.assets.find((a) => a.name.endsWith("-setup.exe"));
    return { version: data.tag_name, url: setup?.browser_download_url ?? data.html_url };
  } catch {
    return null;
  }
}

// Stars across all of a user's own repositories, the same number haze.sh shows.
export async function getTotalStars(user: string): Promise<number | null> {
  "use cache";
  cacheLife("hours");

  try {
    const res = await fetch(`${API}/users/${user}/repos?per_page=100&type=owner`, { headers: headers() });
    if (!res.ok) return null;
    const repos = (await res.json()) as { fork: boolean; stargazers_count: number }[];
    return repos.filter((r) => !r.fork).reduce((sum, r) => sum + r.stargazers_count, 0);
  } catch {
    return null;
  }
}

export function formatCompact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n).toLowerCase();
}
