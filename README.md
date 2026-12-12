# APWEM-BSWS
Asynchronous Persistent WebRTC Mesh with Ephemeral Key Regeneration and Background Service Worker Survival Layer

## Local WebRTC prototype

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory.
Open `http://127.0.0.1:8000/` in two or more tabs in the same browser
profile and click **Join** in each. Once the peer count changes, send a
message. **Renew keys** closes the old connections and negotiates new
WebRTC sessions with a new peer ID. **Leave** disconnects the tab.

Signaling uses BroadcastChannel, so this demo is restricted to one browser
origin and storage partition. Use a dedicated local origin. Peer IDs are
ephemeral labels, not verified identities. There is no remote rendezvous,
STUN or TURN service. The service worker caches only the application shell.
It does not keep connections alive after the tab closes or persist messages.

Run `node --test mesh.test.mjs` with Node 22+ for fake-channel tests.
Browser ICE negotiation and offline reload require a separate manual check.
