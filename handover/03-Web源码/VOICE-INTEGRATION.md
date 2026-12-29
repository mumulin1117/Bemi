# Connecting real voice

The visual and interaction contract is implemented. The current `PrototypeProvider` in `src/Prototype.tsx` deliberately owns all simulated runtime state so it can be replaced without rebuilding the screens.

## Replace the simulation boundary

| Existing action/state | Real implementation responsibility |
| --- | --- |
| `enter(channelId)` / `leave()` | Authenticate membership, connect/disconnect the selected media room, subscribe/unsubscribe incoming tracks |
| `connection` / `reconnect()` | Consume actual transport state and rejoin with bounded retry; release transmit ownership on any failure |
| `startTalk()` | Request microphone permission from a direct user action, acquire server-authoritative speaker ownership, then publish/unmute the local track |
| `stopTalk()` | Immediately mute/unpublish locally, release ownership, clear acquisition timers; be idempotent |
| `speaker` / `listening` | Subscribe to presence and speaking events; remove the preview simulator controls from production |
| `pause(true)` | Stop transmitting and suppress incoming playback while retaining membership |
| `preferences.muted` | Apply per-participant playback mute |
| `preferences.blocked` | Enforce policy at the backend as well as hiding participants locally |
| Invite lookup / channel edits | Replace local lookup with authenticated, permission-checked server operations |

## Preserve the PTT behavior

1. Joining is receive-only; joining must never publish microphone audio automatically.
2. Holding starts an acquisition phase. Show “You’re on air” only after actual transmit ownership and publication succeed.
3. A release during acquisition invalidates the request. A late grant must not start transmission after release.
4. Keep a single authoritative speaker per channel. On a competing speaker, remain in listening state.
5. Release ownership on pointer/key release, cancellation, app inactivity, connection loss, timeout or navigation that ends the session.
6. Keep the 30-second client limit and enforce an independent server lease expiry. The browser timer alone is not a reliable concurrency mechanism.
7. Quiet mode applies when entering; it should not be silently bypassed during reconnect.

## Native iOS phase

Choose the native client and media stack, then add authentication, membership, real presence, microphone permissions, audio routing, interruption handling, lock-screen/background behavior, push delivery and device testing. Validate those choices against current Apple documentation during implementation. This repository currently targets a browser simulator and does not include Swift, an Xcode project, entitlements or App Store submission assets.

Acceptance should include two physical devices, simultaneous press contention, Bluetooth/headphone changes, phone-call interruption, app suspension, network handoff, permission denial/revocation, reconnect races and invitation/member authorization. Do not infer production privacy or transport guarantees from the demo's local state.
