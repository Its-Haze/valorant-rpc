import { cacheLife } from "next/cache";

// Null when Discord does not answer, so the page hides the number instead of guessing.
export async function getMemberCount(inviteCode: string): Promise<number | null> {
  "use cache";
  cacheLife("hours");

  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`);
    if (!res.ok) return null;
    const data = (await res.json()) as { approximate_member_count?: number };
    return data.approximate_member_count ?? null;
  } catch {
    return null;
  }
}
