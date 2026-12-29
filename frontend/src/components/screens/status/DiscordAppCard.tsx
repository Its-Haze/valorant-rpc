import { AppWindow } from "lucide-react";
import { useState } from "react";
import { useDefaultConfig } from "../../../hooks/useDefaultConfig";
import { useDiscordAppName } from "../../../hooks/useDiscordAppName";
import { useSettings } from "../../../hooks/useSettings";
import { DISCORD_DEVELOPER_PORTAL_URL, openExternal } from "../../../lib/links";
import { DebouncedTextField, Field, Select, SettingsCard } from "../../ui";

// The two ways the presence can appear on a profile. Custom is a UI mode
// rather than a stored value; the config only ever holds an application ID.
const APP_ID_DEFAULT = "default";
const APP_ID_CUSTOM = "custom";

const APP_ID_OPTIONS = [
  { value: APP_ID_DEFAULT, label: "Valorant" },
  { value: APP_ID_CUSTOM, label: "My own Discord app" },
];

// Which Discord application the presence appears under.
export function DiscordAppCard() {
  const { cfg, applyPatch } = useSettings();
  const defaults = useDefaultConfig();
  // null means "untouched this session"; once the user types, even an empty
  // string sticks, so clearing the field to retype it doesn't snap back.
  const [draftAppId, setDraftAppId] = useState<string | null>(null);
  // Sticky once chosen, so selecting Custom does not snap back to Valorant
  // while the id still equals the default.
  const [customAppId, setCustomAppId] = useState(false);

  // Every hook must run before the "still loading" early return below, so
  // this falls back to a blank value until cfg resolves.
  const appId = draftAppId ?? cfg?.discord_app_id ?? "";
  const resolvedName = useDiscordAppName(appId.trim());

  if (!cfg) return null;

  const appIdInvalid = appId.trim() === "";
  // Custom is a UI mode, not a stored setting: an id that is not the built-in
  // default is custom by definition, and picking Custom keeps the field open
  // while the user types even before it differs.
  const isCustomAppId = customAppId || (!!defaults && cfg.discord_app_id !== defaults.discord_app_id);

  function handleAppIdMode(mode: string) {
    if (mode === APP_ID_CUSTOM) {
      setCustomAppId(true);
      return;
    }
    setCustomAppId(false);
    handleAppIdReset();
  }

  function handleAppIdCommit(value: string) {
    setDraftAppId(value);
    if (value.trim() !== "") void applyPatch({ discord_app_id: value.trim() });
  }

  function handleAppIdReset() {
    if (!defaults) return;
    setDraftAppId(defaults.discord_app_id);
    if (defaults.discord_app_id !== cfg!.discord_app_id) void applyPatch({ discord_app_id: defaults.discord_app_id });
  }

  return (
    <SettingsCard
      icon={AppWindow}
      title="Discord application"
      description="Which app your presence appears under, including its name and icon on your profile."
    >
      <Field
        id="app-id-mode"
        label="Appears as"
        hint="Leave this on Valorant unless you want your presence to appear under your own Discord app"
        onReset={defaults && isCustomAppId ? () => handleAppIdMode(APP_ID_DEFAULT) : undefined}
        isDefault={!isCustomAppId}
      >
        <Select
          value={isCustomAppId ? APP_ID_CUSTOM : APP_ID_DEFAULT}
          onValueChange={handleAppIdMode}
          options={APP_ID_OPTIONS}
          aria-label="Appears as"
        />
      </Field>
      {isCustomAppId && (
        <>
          <Field id="app-id" label="Application ID" hint="The ID from your own Discord application">
            <DebouncedTextField
              id="app-id"
              value={appId}
              onCommit={handleAppIdCommit}
              className="border-border bg-surface-raised text-text rounded-sm border px-3 py-1.5 text-sm"
              aria-invalid={appIdInvalid}
            />
          </Field>
          {resolvedName && (
            <p className="text-muted text-right text-xs">
              Resolves to <span className="text-text font-medium">{resolvedName}</span>
            </p>
          )}
          {appIdInvalid && <p className="text-danger text-xs">Discord Application ID must not be empty.</p>}
          <CustomAppIdTutorial />
        </>
      )}
    </SettingsCard>
  );
}

// A collapsed-by-default walkthrough for getting a custom Discord
// Application ID, for users who don't already have one lying around.
function CustomAppIdTutorial() {
  return (
    <details className="text-muted text-xs">
      <summary className="text-muted hover:text-text select-none font-medium">
        How do I get a custom Application ID?
      </summary>
      <ol className="mt-2 list-decimal space-y-1 pl-4">
        <li>
          Open the{" "}
          <a
            href={DISCORD_DEVELOPER_PORTAL_URL}
            onClick={(e) => {
              e.preventDefault();
              openExternal(DISCORD_DEVELOPER_PORTAL_URL);
            }}
            className="text-accent underline"
          >
            Discord Developer Portal
          </a>{" "}
          and sign in with your Discord account.
        </li>
        <li>Click "New Application", give it a name, and create it.</li>
        <li>On the app's "General Information" page, copy the "Application ID".</li>
        <li>Paste that ID into the field above.</li>
      </ol>
    </details>
  );
}
