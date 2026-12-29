# Updater owns debounce, heartbeat, and reclaim as one goroutine

**Status**: accepted

Discord lets another client overwrite our Rich Presence if we stop sending updates. The Riot Client publishes a Valorant presence of its own while the Riot account is linked to Discord, the Discord client itself still drops a presence that goes quiet, and a user running a second RPC tool is a real case. Holding a presence requires three behaviours working together: an initial debounced send, a periodic heartbeat resend so ours stays current, and a faster "reclaim burst" right after any real change, all serialized so they never race each other on the same Discord connection.

All of that lives in `discord.Updater` (`internal/discord/updater.go`), which debounces `State` changes behind a mutex. The debounce timer is a repeating ticker rather than a one-shot: after the first real send, `Updater` keeps resending the current presence on a heartbeat cadence, with a shorter interval for a few cycles right after a real change, until the next real change resets it.

`discord.Client.UpdatePresence`/`ClearPresence` must only ever be called through `Updater`. No separate goroutine touches the Discord connection directly, so `Updater`'s existing `sync.Mutex` is enough to serialize debounce, heartbeat, and reclaim against each other.

Running debounce, heartbeat, and reclaim as separate goroutines, each owning its own timer, was considered for a cleaner separation of concerns. Rejected: a single goroutine driven by one ticker covers all three with one clock and one lock, and splitting them apart would only add coordination between goroutines that all touch the same connection anyway.

This decision is inherited from league-rpc.

## Amendment: Discord 2.0 forces a slow cadence (2026-12-29)

The Discord 2.0 desktop client drops the images from a `SET_ACTIVITY` when calls arrive too fast. It still accepts the activity, so the profile shows the app icon in place of our image. league-rpc measured this and fixed it in v4.1.0; the numbers are in its own ADR-0001. This app had the same 2-second heartbeat and 8-step reclaim burst, and takes the same fix.

The cadence is now a 15-second heartbeat with the reclaim burst off. The single goroutine, the debounce and the zero-width-space resend stay as decided above. `Client.setActivity` reads Discord's reply and resends, up to three attempts in total, when images we sent are missing from it.

Trade-off: a competing presence stays up until our next send. The one that matters is Riot's, which the Riot Client sends over its own connection to Discord while the Riot account is linked. We cannot filter it, so Home shows how to remove the link while `/platform-ui/v1/discord-link` reports one.
