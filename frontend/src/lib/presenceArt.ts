import logo from "../../../assets/valorant-logo.png";
import logoBorderless from "../../../assets/valorant-logo-borderless.png";
import logoIdle from "../../../assets/valorant-logo-idle.png";

// Discord needs a public link for the logo, so the daemon gives one to GitHub,
// which is slow to answer and never cached. The app draws its own copy.
const BUNDLED: Record<string, string> = {
  "valorant-logo.png": logo,
  "valorant-logo-borderless.png": logoBorderless,
  "valorant-logo-idle.png": logoIdle,
};

/** Where to load an image of the status from when drawing it in the app. */
export function artSrc(url: string): string {
  const file = /^https:\/\/github\.com\/Its-Haze\/valorant-rpc\/blob\/main\/assets\/([^/?]+)/.exec(url)?.[1];
  return (file && BUNDLED[file]) || url;
}
