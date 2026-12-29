import { Bell, CircleArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { GetVersion } from "../../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import { useCheckForUpdates } from "../../hooks/useCheckForUpdates";
import { useDefaultConfig } from "../../hooks/useDefaultConfig";
import { useSettings } from "../../hooks/useSettings";
import { withNotifyUpdates } from "../../lib/behaviorPatch";
import { Button, SettingsCard, Toggle } from "../ui";
import UpdateBanner from "../UpdateBanner";

// The Updates section: the running version, the manual check, the install
// banner, and whether to be told about new versions.
export function UpdatesScreen() {
  const { cfg, error, applyPatch } = useSettings();
  const defaults = useDefaultConfig();
  const [version, setVersion] = useState("");
  const { checking, result: checkResult, check: handleCheck } = useCheckForUpdates();

  useEffect(() => {
    GetVersion().then(setVersion).catch(() => {});
  }, []);

  if (!cfg) {
    return <p className="text-muted text-sm">Loading settings…</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Updates</h1>
      {error && <p className="text-danger text-sm">{error}</p>}

      <UpdateBanner />

      <SettingsCard
        icon={CircleArrowUp}
        title="Your version"
        description={version ? `You're running v${version}.` : "Loading version…"}
        action={
          <>
            {checkResult && <span className="text-muted text-sm">{checkResult}</span>}
            <Button variant="secondary" onClick={handleCheck} disabled={checking}>
              {checking ? "Checking…" : "Check for updates"}
            </Button>
          </>
        }
      />

      <SettingsCard
        icon={Bell}
        title="Update notifications"
        description="Get notified when a new version is ready to install, so a Valorant patch never leaves you behind on a broken build. New releases are also announced in the Discord server."
        badge="Recommended"
        highlighted
        onReset={defaults ? () => void applyPatch(withNotifyUpdates(cfg, defaults.behavior.notify_updates)) : undefined}
        isDefault={!defaults || cfg.behavior.notify_updates === defaults.behavior.notify_updates}
        action={
          <Toggle
            id="notify-updates"
            checked={cfg.behavior.notify_updates}
            onCheckedChange={(v) => void applyPatch(withNotifyUpdates(cfg, v))}
            label="Update notifications"
          />
        }
      />
    </div>
  );
}
