# Phase 1 test checklist

Use a private rehearsal scene before broadcasting.

- [ ] Open control.html in Chrome or Edge. With no Firebase configured, Activate flips the preview once. Reset immediately restores the initial size and orientation.
- [ ] Load index.html over moving video at 1080 × 1920. Only the centred back is visible. Check the edges during enlargement and verify that the background stays transparent.
- [ ] Deny MIDI permission. Manual control still works. Allow permission and select the MPD18. Learn C♯1. Learning does not activate the card.
- [ ] Test a different pad, channel, device, Note Off and Note On with velocity zero. None should activate. One assigned positive hit should flip once. Rapid repeat hits during the flip should be ignored.
- [ ] Disconnect and reconnect USB. Check status, refresh the input, confirm the assignment and relearn if needed.
- [ ] Sign in with the designated controller, create a pairing and paste it directly into LIVE Studio. Check connected status. Test both manual and MIDI activation and confirm acknowledgements.
- [ ] Reset mid-flip. Check that the old animation cannot finish over the reset. Trigger a new flip.
- [ ] Reload the source after a flip. Disconnect each side in turn and reconnect. Confirm there is no replay and a fresh activation works. A disconnected controller should not send a live trigger.
- [ ] In the Firebase Rules Playground or emulator, deny unauthenticated reads and writes, another password user's commands, another anonymous UID's session read or takeover, overlay command writes, wrong acknowledgement IDs, invalid leases, expired timestamps and unrecognised fields.
- [ ] Rotate the pairing. The old URL cannot receive new commands. If browser storage is cleared, pair again.
- [ ] Check the existing Wordfade page, card art and eye-open.png still load. Confirm the deployed diff only adds Phase 1 files.
