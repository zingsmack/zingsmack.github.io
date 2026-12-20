# Chorus Tarot · Phase 1

[Open the controller](https://leonliii.com/tech/chorustarot/control.html) in desktop Chrome or Edge. Try **Activate**, then **Reset** during a flip. Until Firebase is configured and a session is selected, these controls only animate the controller preview. The [plain overlay](https://leonliii.com/tech/chorustarot/index.html) shows a static card. For live control use the private URL generated below.

This is a static GitHub Pages project. The controller page source is public. Only the designated signed-in Firebase user can operate a live session. No server installation, TikTok credentials, PHP or native app is required. The same card back turns through 360° in 2.2 seconds. No cards are drawn.

## Firebase setup

1. In the [Firebase console](https://console.firebase.google.com/) create a dedicated project. Under Build → Realtime Database, create a database in locked mode. Copy its exact HTTPS database URL, including any regional suffix.
2. Under Authentication → Sign-in method enable **Email/Password** and **Anonymous**. In Authentication → Users add your controller email and a strong unique password. Copy that user's **UID**. Under Authentication → Settings → Authorized domains add `leonliii.com` if missing.
3. Open [database.rules.json](database.rules.json). Replace **every** occurrence of `REPLACE_CONTROLLER_UID` in a copy with the controller UID. Paste the complete resulting JSON into Realtime Database → Rules and publish. This replaces rules for the whole database, so use the dedicated database. Keep the default denies. Other authenticated users cannot become controllers.
4. In Project settings → General register a Web app (no Firebase Hosting needed). Copy the public Web app values into the five fields in [config.js](config.js), including the database URL from step 1. Keep the export and field names. Commit just that configuration change to the site's main branch and wait for GitHub Pages to deploy. Never add account passwords, ID tokens, private keys, Admin SDK files or session URLs. [Firebase Web configuration](https://firebase.google.com/docs/web/setup) is public by design.
5. Reload the controller and sign in. Click **New pairing**, then **Copy overlay URL**. Treat this link as private. The first anonymous Firebase identity to open it claims the session. Paste it directly into the intended source, without testing it in a different browser first. The fragment after # must be retained. Do not stream the controller window.
6. If the source loses browser storage, someone else claims the URL, or you change machines, use **New pairing** and replace the source URL. This revokes the old session. Use one active overlay source and one controller tab. Sign out after use. To retire an installation, revoke the controller account and remove obsolete records in the dedicated database.

## LIVE Studio

In your scene choose Add source → Link (called Browser in some versions). Paste the copied HTTPS URL including its fragment. Set the browser viewport to **1080 × 1920** where available, fit to a 9:16 scene, and keep the source background transparent. Place it above your camera. If the browser source offers a shutdown-when-hidden option, keep it active while testing. No camera or microphone permission is needed for this source.

Wait for **Overlay connected**. Press Activate and check for an acknowledgement. If the card stays still, check the full URL, sign-in providers, rules UID, database URL and internet connection. A static card alone does not confirm pairing. If the source strips fragments or blocks Firebase storage, use a compatible browser source with persistent storage. The controller preview is for rehearsal only.

## Akai MPD18

Connect the MPD18 by USB before opening the controller. Click **Connect**, allow MIDI access for this HTTPS site, then choose the MPD18. Click **MIDI Learn** and strike C♯1 once. That hit only teaches the assignment. Check the displayed number and channel, then strike again to activate. Octave labels vary between devices. The actual note number, channel and selected port are what matter. The assignment is saved in this browser. Relearn if your device ID changes.

If no input appears, close other apps holding the port, reconnect USB, check the browser's site permissions for MIDI, then refresh the input list. Manual activation works without MIDI. No SysEx permission is requested. See [Web MIDI permissions](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess).

## Relay and recovery

The controller uses session persistence and the overlay uses a separate anonymous login with local persistence. Only the controller can read or set /pair. The random pairing ID selects /live/{id}. The paired UID can read that active session and write only its membership, heartbeat and acknowledgements. The controller alone writes commands. The database validates field types, timestamps, connection IDs and command IDs. The SDK is pinned in common.js.

Every four seconds the overlay sends a heartbeat. A 12-second lapse disables live controls. Each overlay connection gets a new random epoch. Controller connections register a random lease removed on disconnect. Commands carry both values and a unique ID. Commands older than five seconds or over one second in the future are refused. The controller uses Firebase server time offset. An acknowledgement follows completion or reset. Reset supersedes an active flip. After nine seconds without acknowledgement the controller releases its lock. Check the source before triggering again. Reconnection never intentionally replays a previous flip. Keep device clocks synchronised.

See [Firebase rules](https://firebase.google.com/docs/database/security/rules-conditions), [connection handling](https://firebase.google.com/docs/database/web/offline-capabilities) and the [test checklist](TESTING.md).
