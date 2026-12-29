import { CircleSlash } from "lucide-react";
import { useEffect, useState } from "react";
import {
  GetStatus,
  SetPaused,
} from "../../../../bindings/github.com/its-haze/valorant-rpc/cmd/valorant-rpc-gui/guiservice";
import { useStatus } from "../../../hooks/useStatus";
import { SettingsCard, Toggle } from "../../ui";

// Clears the presence and keeps it off until switched back.
export function PauseCard() {
  const status = useStatus();
  const [paused, setPaused] = useState(false);

  // Local override wins until the daemon's own status:changed catches up, so
  // the toggle reflects the click immediately rather than the next broadcast.
  useEffect(() => {
    if (status) setPaused(status.paused);
  }, [status?.paused]);

  async function togglePaused(next: boolean) {
    setPaused(next);
    try {
      await SetPaused(next);
    } catch {
      // Re-sync from the daemon rather than assuming !next: a status:changed
      // broadcast may have already landed while this call was in flight.
      GetStatus()
        .then((s) => setPaused(s.paused))
        .catch(() => setPaused(!next));
    }
  }

  return (
    <SettingsCard
      icon={CircleSlash}
      title="Pause presence"
      description="Stops updating your Discord status and clears it right away. Turn it back off whenever you like, and a restart unpauses it too."
      action={
        <Toggle
          id="pause-presence"
          checked={paused}
          onCheckedChange={togglePaused}
          label="Pause presence"
        />
      }
    />
  );
}
