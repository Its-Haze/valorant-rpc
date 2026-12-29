// Hides a picture that fails to load, so it leaves a gap and no broken icon.
export function hideBroken(e: { currentTarget: HTMLImageElement }): void {
  e.currentTarget.style.visibility = "hidden";
}
