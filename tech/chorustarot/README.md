# Chorus Tarot · Three-card LIVE overlay

[Controller](https://leonliii.com/tech/chorustarot/control.html) · [Unpaired display](https://leonliii.com/tech/chorustarot/) · [Test checklist](TESTING.md)

## Before going live

The existing Chorus Tarot Firebase configuration, database rules, pairing URL and learned MIDI mapping still apply. Reload **both** the controller and the LIVE Studio source after upgrading. Do not replace working database rules with the placeholder template.

1. Sign in to the controller on a phone or desktop. Leave the full private URL in one visible browser source at 1080 × 1920. Wait for **Firebase connected**, **Overlay connected** and **Overlay hidden** on a fresh start. Press **New Reading** to begin. The phone needs no MIDI permission.
2. Use **Next** or the learned pad once per cue. The first three cues reveal the left, middle and right cards. Each holds at full size for three seconds, then returns. Pause as long as you like between cues.
3. The fourth cue stacks the spread, turns it over, spins the eyes twice, winks and dissolves to transparency. The fifth ends the reading and keeps the source clear. Further pad strikes do nothing until you choose **New Reading**.
4. **New Reading** deals a fresh random spread. **Reset** can interrupt an animation and asks for confirmation before clearing the overlay. **Emergency Hide** immediately clears the connected overlay without confirmation. If the network is down, hide the source in LIVE Studio itself.
5. The controller displays Roman numerals for revealed positions. The selected images stay on the overlay device. To practise before signing in, use **Open local rehearsal** on the controller. This uses an independent reading and sends no live commands.

## Timing and sound

**New Reading** plays the opening automatically. Gold sparkles gather into a large card back, which shrinks to the middle before two backs slide out to the left and right. The opening uses Visual delay, Gold dissolve and two Move & return intervals (3.9 seconds by default after loading). Wait for **Next · Reveal first card**. First load and Reset leave the source transparent until New Reading. Refreshing an active spread restores it without replaying the opening.

Expand **Animation timings**. Values are milliseconds, saved in this controller browser, and applied on the next cue. Visual delay postpones the start of a reveal or outro. It cannot compensate for a picture that is already late. In that case delay the sound in Ableton. The rest of the motion settings, card sizes, placement and particle count are in [settings.js](settings.js). Default reveal time is 6.3 seconds plus delay. Keep the source active to avoid browser frame throttling.

For parallel sound, enable the MPD18 as an input in Ableton Live and map the same note to the intended sound. The browser only listens and does no MIDI forwarding. Test both on the actual Mac and driver. Ignored repeat hits in the browser can still trigger Ableton independently.

## Adding artwork

Upload uniquely named PNG, JPG, JPEG or WebP files directly to [frontfaces](frontfaces/) on main. Preserve the filename case. Wait for Pages to deploy, then choose New Reading. The browser automatically generates a manifest from GitHub's public directory listing at deal time. There is no change to the site's deployment workflow. If the listing is unavailable or rate limited, it uses [deck.json](deck.json). Refresh this offline snapshot after adding artwork with `node tech/chorustarot/generate-deck.mjs` from the repository root and commit deck.json. Node is optional for ordinary uploads and never runs on the broadcast machine.

Each filename is one card. Do not upload copies of the same illustration under different names. Three distinct files are drawn without replacement. All must decode before the spread appears. Failed candidates are discarded. With fewer than three usable cards the screen stays clear and Next is locked. Restore the files and press New Reading. For recovery, a missing saved card blocks the spread instead of silently changing a reading.

## Firebase setup for a fresh installation

1. In the [Firebase console](https://console.firebase.google.com/) create a dedicated project. Under Build → Realtime Database, create a database in locked mode. Copy its exact HTTPS database URL, including any regional suffix.
2. Under Authentication → Sign-in method enable **Email/Password** and **Anonymous**. In Authentication → Users add your controller email and a strong unique password. Copy that user's **UID**. Under Authentication → Settings → Authorized domains add `leonliii.com` if missing.
3. Open [database.rules.json](database.rules.json). Replace **every** occurrence of `REPLACE_CONTROLLER_UID` in a copy with the controller UID. Paste the complete resulting JSON into Realtime Database → Rules and publish. This replaces rules for the whole database, so use the dedicated database. Keep the default denies. Other authenticated users cannot become controllers.
4. In Project settings → General register a Web app (no Firebase Hosting needed). Copy the public Web app values into the fields in [config.js](config.js), including the database URL from step 1. Keep the export and field names. Commit just that configuration change to the site's main branch and wait for GitHub Pages to deploy. Never add account passwords, ID tokens, private keys, Admin SDK files or session URLs. [Firebase Web configuration](https://firebase.google.com/docs/web/setup) is public by design.
5. Reload the controller and sign in. Click **New pairing**, then **Copy overlay URL**. Treat this link as private. The first anonymous Firebase identity to open it claims the session. Paste it directly into the intended source, without testing it in a different browser first. The fragment after # must be retained. Do not stream the controller window.
6. If the source loses browser storage, someone else claims the URL, or you change machines, use **New pairing** and replace the source URL. This revokes the old session. Use one active overlay source and one controller tab. Sign out after use. To retire an installation, revoke the controller account and remove obsolete records in the dedicated database.

## LIVE Studio

In your scene choose Add source → Link (called Browser in some versions). Paste the copied HTTPS URL including its fragment. Set the browser viewport to **1080 × 1920** where available, fit to a 9:16 scene, and keep the source background transparent. Place it above your camera. If the browser source offers a shutdown-when-hidden option, keep it active while testing. No camera or microphone permission is needed for this source.

Wait for **Overlay connected**. Press Next and check for an acknowledgement. If the card stays still, check the full URL, sign-in providers, rules UID, database URL and internet connection. A static spread alone does not confirm pairing. If the source strips fragments or blocks Firebase storage, use a compatible browser source with persistent storage. The controller preview is for rehearsal only.

## Akai MPD18

Connect the MPD18 by USB before opening the controller. Click **Connect**, allow MIDI access for this HTTPS site, then choose the MPD18. Click **MIDI Learn** and strike C♯1 once. That hit only teaches the assignment. Check the displayed number and channel, then strike again to activate. Octave labels vary between devices. The actual note number, channel and selected port are what matter. The assignment is saved in this browser. Relearn if your device ID changes.

If no input appears, close other apps holding the port, reconnect USB, check the browser's site permissions for MIDI, then refresh the input list. Manual activation works without MIDI. No SysEx permission is requested. See [Web MIDI permissions](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess).

## Relay and recovery

The controller uses session persistence and the overlay uses a separate anonymous login with local persistence. Only the controller can read or set /pair. The random pairing ID selects /live/{id}. The paired UID can read that active session and write only its membership, heartbeat and acknowledgements. The controller alone writes commands. The database validates field types, timestamps, connection IDs and command IDs. The SDK is pinned in common.js.

The overlay sends a heartbeat every four seconds. Live controls expire after twelve seconds without a heartbeat. A fresh connection or completed stage changes the epoch. The 36-character epoch carries the stage and a random nonce. The command ID carries a cue, the bounded timing settings and a fresh random suffix. This fits the existing validated go/reset schema without adding database fields. Emergency Hide and redeal use the interruptible reset path. The controller lease expires on disconnect. Commands older than five seconds or more than one second in the future are rejected. Normal progression waits for the overlay to finish. Check the source if a 45-second acknowledgement timeout occurs.

The overlay stores the last completed stage and filenames in local storage scoped to the pairing. A brief interruption allows the current animation to finish. A refresh during a cue restores the last completed arrangement, so cue again if needed. Refreshing after the outro, end or hide stays clear. Changing source browser, erasing site data or rotating the pairing loses access to that local reading. Keep the original source and storage alive during a show.
