import { DownloadIcon, WindowsIcon } from "@/components/icons";
import { links } from "@/content/site";
import { getRelease } from "@/lib/github";

// Downloads the newest installer. Without a release it opens the releases page.
export async function DownloadButton({ size, className = "" }: { size?: "sm" | "lg"; className?: string }) {
  const release = await getRelease();
  const small = size === "sm";
  return (
    <a href={release?.url ?? links.releases} className={`glass-btn download ${size ? `glass-btn--${size}` : ""} ${className}`}>
      {small ? <DownloadIcon /> : <WindowsIcon />}
      {small ? "Download" : "Download for Windows"}
      {!small && release ? <span className="count">{release.version}</span> : null}
    </a>
  );
}
