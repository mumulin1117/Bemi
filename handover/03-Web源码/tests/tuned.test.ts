import test from "node:test";
import assert from "node:assert/strict";
import {
  appendDirectMessage,
  coinWallet,
  useVoiceEffect,
  currentVoiceEffect,
  voiceEffectCatalog,
  expireVoiceEffect,
  addDemoCoins,
  topUpPacks,
  previewTopUp,
  sendSoundSticker,
  EFFECT_DURATION,
  initialStore,
  publicChannels,
  publicJoinError,
  channelListenerCount,
  joinPublicChannel,
  suggestedPeople,
  sampleStore,
  groupDemoStore,
  friendsDemoStore,
  changeFriend,
  friendship,
  finishOnboarding,
  resolveInvite,
  addChannel,
  listeningMembers,
  talkGate,
  restoreStore,
} from "../src/domain.ts";

test("profile photo survives restoration and rejects external or malformed values", () => {
  const avatarDataUrl = "data:image/jpeg;base64,/9j/2Q==";
  const store = { ...initialStore(), name: "Avery", avatarDataUrl };
  assert.equal(restoreStore(JSON.stringify(store)).avatarDataUrl, avatarDataUrl);
  for (const invalid of ["https://example.com/photo.jpg", "data:image/svg+xml;base64,PHN2Zz4=", 42, "data:image/jpeg;base64," + "A".repeat(300001)]) {
    const restored = restoreStore(JSON.stringify({ ...store, avatarDataUrl: invalid }));
    assert.equal(restored.avatarDataUrl, undefined);
    assert.equal(restored.name, "Avery");
  }
  assert.equal(restoreStore(JSON.stringify(initialStore())).avatarDataUrl, undefined);
});

test("group preview retains all five peers across restoration and filters blocked listeners", () => {
  const group = groupDemoStore();
  const restored = restoreStore(JSON.stringify(group));
  assert.deepEqual(restored.friends, ["mia", "alex", "leo", "noah", "zoe"]);
  assert.deepEqual(
    listeningMembers(restored.channels[0], []),
    restored.friends,
  );
  const blocked = changeFriend(restored, "zoe", "block");
  assert.deepEqual(
    listeningMembers(blocked.channels[0], blocked.preferences.blocked),
    ["mia", "alex", "leo", "noah"],
  );
  assert.equal(initialStore().channels.length, 0);
  assert.equal(sampleStore().channels[0].members.length, 5);
  const request = changeFriend(initialStore(), "noah", "receive");
  assert.equal(
    friendship(restoreStore(JSON.stringify(request)), "noah"),
    "incoming",
  );
});

test("reset invites reject the previous code and accept the new one", () => {
  const channels = sampleStore().channels.map((c) =>
    c.id === "night" ? { ...c, code: "NEW123" } : c,
  );
  assert.equal(resolveInvite("NIGHT01", channels), null);
  assert.equal(resolveInvite(" new-123 ", channels)?.id, "night");
});
test("invite lookup handles normalized input, invalid codes and repeat joins", () => {
  const channels = sampleStore().channels;
  const found = resolveInvite(" crew-42 ", channels)!;
  assert.equal(found.name, "Study Break");
  assert.equal(resolveInvite("NOTREAL", channels), null);
  const added = addChannel(channels, found);
  assert.equal(added.length, 4);
  assert.equal(addChannel(added, found).length, 4);
  assert.equal(added[3].number, 4);
});
test("blocked friends cannot count as listeners; no listeners prevents transmitting", () => {
  const c = sampleStore().channels[0];
  assert.deepEqual(listeningMembers(c, ["mia"]), ["alex", "leo", "noah", "zoe"]);
  const listeners = listeningMembers(c, c.members).length;
  assert.equal(
    talkGate({
      online: true,
      connecting: false,
      paused: false,
      microphone: true,
      occupied: false,
      listeners,
    }),
    "empty",
  );
});
test("connection, privacy, microphone and occupied channel each gate transmitting", () => {
  const base = {
    online: true,
    connecting: false,
    paused: false,
    microphone: true,
    occupied: false,
    listeners: 2,
  };
  assert.equal(talkGate(base), null);
  for (const [patch, expected] of [
    [{ online: false }, "offline"],
    [{ connecting: true }, "connecting"],
    [{ paused: true }, "paused"],
    [{ microphone: false }, "microphone"],
    [{ occupied: true }, "occupied"],
  ] as const)
    assert.equal(talkGate({ ...base, ...patch }), expected);
  assert.equal(
    talkGate({ ...base, online: false, paused: true, occupied: true }),
    "offline",
  );
});
test("browser data survives restoration and broken data recovers safely", () => {
  const store = initialStore();
  store.name = "Taylor";
  store.channels = [];
  store.preferences.blocked = ["mia"];
  assert.deepEqual(restoreStore(JSON.stringify(store)), store);
  for (const bad of [
    null,
    "no-json",
    "{}",
    "null",
    JSON.stringify({ ...store, name: null }),
    JSON.stringify({ ...store, preferences: { blocked: null } }),
    JSON.stringify({ ...store, channels: [{ id: "bad" }] }),
  ])
    assert.deepEqual(restoreStore(bad), initialStore());
});

test("new accounts have no manufactured friends or channels, even after onboarding", () => {
  const s = initialStore();
  assert.equal(s.signedIn, false);
  assert.equal(s.onboarding, "welcome");
  const ready = finishOnboarding(s);
  assert.deepEqual(ready.friends, []);
  assert.deepEqual(ready.requests, []);
  assert.deepEqual(ready.channels, []);
  assert.equal(ready.onboarding, "ready");
});
test("friend requests require the right direction to accept and cannot duplicate", () => {
  let s = changeFriend(initialStore(), "mia", "send");
  s = changeFriend(s, "mia", "send");
  assert.equal(s.requests.length, 1);
  assert.equal(friendship(changeFriend(s, "mia", "accept"), "mia"), "outgoing");
  assert.equal(changeFriend(s, "mia", "receive").requests.length, 1);
  s = changeFriend(s, "mia", "peer-accept");
  assert.equal(friendship(s, "mia"), "friends");
  assert.equal(s.requests.length, 0);
  s = changeFriend(s, "mia", "remove");
  s = changeFriend(s, "mia", "receive");
  s = changeFriend(s, "mia", "accept");
  assert.deepEqual(s.friends, ["mia"]);
});
test("declining and cancelling clear requests; blocking cleans relations and prevents new requests", () => {
  let s = changeFriend(initialStore(), "mia", "receive");
  assert.equal(changeFriend(s, "mia", "decline").requests.length, 0);
  assert.equal(
    changeFriend(changeFriend(initialStore(), "alex", "send"), "alex", "cancel")
      .requests.length,
    0,
  );
  s = changeFriend(s, "mia", "block");
  assert.equal(s.requests.length, 0);
  assert.deepEqual(changeFriend(s, "mia", "receive"), s);
  s = changeFriend(s, "mia", "unblock");
  assert.equal(friendship(s, "mia"), "none");
  assert.deepEqual(changeFriend(s, "jamie", "send"), s);
});
test("friendship removal keeps channel memberships; joining a channel does not auto-friend members", () => {
  const s = sampleStore();
  assert.deepEqual(changeFriend(s, "mia", "remove").channels, s.channels);
  const fresh = initialStore();
  fresh.channels = addChannel(fresh.channels, resolveInvite("CREW42", [])!);
  assert.deepEqual(fresh.friends, []);
});
test("relationships and onboarding restore, and legacy sample data migrates without reviving blocked friends", () => {
  const s = changeFriend(
    {
      ...initialStore(),
      onboarding: "notifications" as const,
      pendingInvite: "CREW42",
    },
    "mia",
    "receive",
  );
  assert.deepEqual(restoreStore(JSON.stringify(s)), s);
  const legacy: any = sampleStore();
  delete legacy.friends;
  delete legacy.requests;
  delete legacy.onboarding;
  delete legacy.signedIn;
  legacy.preferences.blocked = ["mia"];
  const migrated = restoreStore(JSON.stringify(legacy));
  assert.deepEqual(migrated.friends, ["alex", "leo", "noah", "zoe"]);
  assert.equal(migrated.onboarding, "ready");
  const malformed = restoreStore(
    JSON.stringify({
      ...s,
      friends: ["mia", "mia", "jamie", "unknown"],
      requests: [
        null,
        { personId: "mia", direction: "incoming" },
        { personId: "alex", direction: "incoming" },
        { personId: "alex", direction: "outgoing" },
      ],
    }),
  );
  assert.deepEqual(malformed.friends, ["mia"]);
  assert.deepEqual(malformed.requests, [
    { personId: "alex", direction: "incoming" },
  ]);
});

test("public joining respects capacity, keeps friendship explicit and leaves private numbering alone", () => {
  const initial = sampleStore();
  const joined = joinPublicChannel(initial, 72);
  assert.equal(
    joined.channels.find((c) => c.id === "public-72")?.visibility,
    "public",
  );
  assert.deepEqual(joined.friends, initial.friends);
  assert.equal(
    joinPublicChannel(joined, 72).channels.filter((c) => c.id === "public-72")
      .length,
    1,
  );
  assert.equal(joinPublicChannel(initial, 73), initial);
  assert.ok(publicChannels.every((channel) => channel.capacity === 10));
  assert.equal(channelListenerCount(publicChannels.find((channel) => channel.number === 73)!), 10);
  assert.equal(joinPublicChannel(initial, 74), initial);
  assert.equal(joinPublicChannel(initial, 99), initial);
  assert.match(
    publicJoinError(publicChannels.find((c) => c.number === 73))!,
    /full/,
  );
  assert.equal(
    publicJoinError(publicChannels.find((c) => c.number === 70)),
    null,
  );
  const blocked = changeFriend(joined, "zoe", "block");
  assert(
    !listeningMembers(
      blocked.channels.find((c) => c.id === "public-72")!,
      blocked.preferences.blocked,
    ).includes("zoe"),
  );
  assert.equal(resolveInvite("", joined.channels), null);
  assert.equal(
    addChannel(joined.channels, { ...initial.channels[0], id: "new" }).at(-1)
      ?.number,
    4,
  );
});

test("suggestions exclude self, accepted friends, requests and blocks; theme restores safely", () => {
  let store = sampleStore();
  assert.deepEqual(suggestedPeople(store), ["leo", "noah", "zoe"]);
  store = changeFriend(store, "leo", "send");
  store = changeFriend(store, "noah", "receive");
  store = changeFriend(store, "zoe", "block");
  assert.deepEqual(suggestedPeople(store), []);
  assert(suggestedPeople(changeFriend(store, "leo", "cancel")).includes("leo"));
  assert.equal(
    restoreStore(
      JSON.stringify({
        ...store,
        preferences: { ...store.preferences, theme: "mint" },
      }),
    ).preferences.theme,
    "mint",
  );
  assert.equal(
    restoreStore(
      JSON.stringify({
        ...store,
        preferences: { ...store.preferences, theme: "invalid" },
      }),
    ).preferences.theme,
    "lavender",
  );
});


test("private messages require accepted friendship, survive restoration and reject duplicate sends", () => {
  const message = { id: "m1", from: "self" as const, text: "  Hello Mia  ", time: 1234, kind: "text" as const };
  const fresh = initialStore();
  assert.equal(appendDirectMessage(fresh, "mia", message), fresh);
  const pending = changeFriend(fresh, "mia", "send");
  assert.equal(appendDirectMessage(pending, "mia", message), pending);
  const friends = sampleStore();
  const sent = appendDirectMessage(friends, "mia", message);
  assert.equal(sent.messages?.mia?.[0].text, "Hello Mia");
  assert.equal(appendDirectMessage(sent, "mia", message), sent);
  assert.deepEqual(restoreStore(JSON.stringify(sent)).messages, sent.messages);
  assert.equal(appendDirectMessage(sent, "jamie", message), sent);
  const blocked = changeFriend(sent, "mia", "block");
  assert.equal(appendDirectMessage(blocked, "mia", { ...message, id: "m2" }), blocked);
  const removed = changeFriend(sent, "mia", "remove");
  assert.equal(appendDirectMessage(removed, "mia", { ...message, id: "m2" }), removed);
  assert.equal(initialStore().messages, undefined);
});
test("private history sanitizes malformed records and preserves video outcomes", () => {
  const s = appendDirectMessage(sampleStore(), "mia", { id: "call1", from: "self", text: "Call ended · 01:25", time: 1234, kind: "call" });
  const dirty = { ...s, messages: { mia: [...s.messages!.mia!, null, { id: "bad", text: {}, time: 0 }], unknown: [] } };
  const restored = restoreStore(JSON.stringify(dirty));
  assert.deepEqual(restored.messages, s.messages);
  const whitespace = appendDirectMessage(s, "mia", { id: "empty", from: "self", text: "   ", time: 1234, kind: "text" });
  assert.equal(whitespace, s);
});

test("multimedia chat restores valid media and rejects malformed photos and durations", () => {
  const base = sampleStore();
  let sent = appendDirectMessage(base, "mia", { id: "photo", from: "self", kind: "image", text: "Shared photo", photo: "jamie", time: 1 });
  const albumPhoto = { id: "album-photo", from: "self", kind: "image", text: "Shared photo", photoDataUrl: "data:image/jpeg;base64,/9j/2Q==", time: 2 } as const;
  sent = appendDirectMessage(sent, "mia", albumPhoto);
  assert.equal(sent.messages?.mia?.at(-1)?.photoDataUrl, albumPhoto.photoDataUrl);
  sent = appendDirectMessage(sent, "mia", { id: "voice", from: "self", kind: "voice", text: "Voice preview", duration: 8, time: 2 });
  sent = appendDirectMessage(sent, "mia", { id: "emoji", from: "self", kind: "emoji", text: "💜", time: 3 });
  assert.deepEqual(restoreStore(JSON.stringify(sent)).messages, sent.messages);
  assert.equal(appendDirectMessage(sent, "mia", { ...albumPhoto, id: "remote-photo", photoDataUrl: "https://example.com/photo.jpg" }), sent);
  for (const duration of [0, 61, NaN, 1.5]) {
    assert.equal(appendDirectMessage(sent, "mia", { id: "bad", from: "self", kind: "voice", text: "Voice", duration, time: 4 }), sent);
  }
  const malformed = { ...sent, messages: { mia: [...sent.messages!.mia!, { id: "invalid-photo", from: "self", kind: "image", text: "Photo", photo: "unknown", time: 5 }, { id: "invalid-voice", from: "self", kind: "voice", text: "Voice", duration: -1, time: 6 }] } };
  assert.deepEqual(restoreStore(JSON.stringify(malformed)).messages, sent.messages);
  const blocked = changeFriend(sent, "mia", "block");
  assert.equal(appendDirectMessage(blocked, "mia", { id: "blocked-photo", from: "self", kind: "image", text: "Photo", photo: "mia", time: 7 }), blocked);
  assert.equal(initialStore().messages, undefined);
  assert.deepEqual(new Set(groupDemoStore().messages!.mia!.map((m) => m.kind)), new Set(["text", "image", "emoji", "voice"]));
});


test("paid effects require explicit confirmation and debit once; valid passes resume free", () => {
  const base = sampleStore(), now = 100000;
  assert.equal(useVoiceEffect(base, "robot", "tx", now), base);
  const used = useVoiceEffect(base, "robot", "tx", now, true);
  assert.equal(coinWallet(used).balance, 80);
  assert.equal(currentVoiceEffect(used, now), "robot");
  assert.equal(used.voiceEffects?.passes.robot, now + EFFECT_DURATION);
  assert.equal(coinWallet(useVoiceEffect(used, "robot", "tx", now + 1, true)).balance, 80);
  const original = useVoiceEffect(used, "original", "free", now + 2);
  assert.equal(currentVoiceEffect(original, now + 2), "original");
  const resumed = useVoiceEffect(original, "robot", "resume", now + 3);
  assert.equal(currentVoiceEffect(resumed, now + 3), "robot");
  assert.equal(coinWallet(resumed).balance, 80);
  assert.deepEqual(restoreStore(JSON.stringify(resumed)).wallet, resumed.wallet);
  assert.deepEqual(restoreStore(JSON.stringify(resumed)).voiceEffects, resumed.voiceEffects);
});
test("expiry never renews or silently charges, including expiry between selection and apply", () => {
  const base = useVoiceEffect(sampleStore(), "robot", "tx", 100000, true);
  const expiredAt = 100000 + EFFECT_DURATION;
  assert.equal(currentVoiceEffect(base, expiredAt - 1), "robot");
  assert.equal(currentVoiceEffect(base, expiredAt), "original");
  assert.equal(coinWallet(expireVoiceEffect(base, expiredAt)).balance, 80);
  assert.equal(useVoiceEffect(base, "robot", "late-resume", expiredAt), base);
  const renewed = useVoiceEffect(expireVoiceEffect(base, expiredAt), "robot", "renew", expiredAt, true);
  assert.equal(coinWallet(renewed).balance, 60);
  assert.equal(renewed.voiceEffects?.passes.robot, expiredAt + EFFECT_DURATION);
});
test("insufficient funds never activate paid effects; demo credits are isolated and idempotent", () => {
  const empty = initialStore();
  assert.equal(coinWallet(empty).balance, 0);
  assert.equal(useVoiceEffect(empty, "space", "tx", 100, true), empty);
  assert.equal(currentVoiceEffect(empty, 100), "original");
  const credited = addDemoCoins(empty, "credit", 100);
  assert.equal(coinWallet(credited).balance, 100);
  assert.equal(addDemoCoins(credited, "credit", 100), credited);
  assert.equal(coinWallet(empty).balance, 0);
  const corrupt = restoreStore(JSON.stringify({ ...sampleStore(), wallet: { balance: -10, history: [null] }, voiceEffects: { current: "unknown", passes: { robot: "bad" } } }));
  assert.equal(coinWallet(corrupt).balance, 0);
  assert.equal(currentVoiceEffect(corrupt), "original");
});

test("all voice effect passes survive restore and switch without a second charge", () => {
  let store: ReturnType<typeof sampleStore> = { ...sampleStore(), wallet: { balance: 200, history: [] } };
  const now = 1000;
  for (const effect of voiceEffectCatalog.filter((item) => item.id !== "original")) {
    store = useVoiceEffect(store, effect.id, `buy-${effect.id}`, now, true);
    const restored = restoreStore(JSON.stringify(store));
    assert.equal(currentVoiceEffect(restored, now + 1), effect.id);
    assert.equal(restored.voiceEffects?.passes[effect.id], now + EFFECT_DURATION);
    const reused = useVoiceEffect(restored, effect.id, `reuse-${effect.id}`, now + 1);
    assert.equal(coinWallet(reused).balance, coinWallet(store).balance);
    assert.equal(currentVoiceEffect(expireVoiceEffect(reused, now + EFFECT_DURATION), now + EFFECT_DURATION), "original");
  }
});

test("sound stickers charge once only after confirmation and keep wallet history", () => {
  const base = sampleStore();
  assert.equal(sendSoundSticker(base, "night", "heart", "sticker-1"), base);
  const sent = sendSoundSticker(base, "night", "heart", "sticker-1", true, 100);
  assert.equal(coinWallet(sent).balance, 95);
  assert.equal(coinWallet(sent).history[0].label, "Sound sticker · Love it");
  assert.equal(sendSoundSticker(sent, "night", "heart", "sticker-1", true), sent);
  assert.equal(coinWallet(restoreStore(JSON.stringify(sent))).balance, 95);
  assert.equal(coinWallet(sendSoundSticker(sent, "night", "heart", "sticker-2", true)).balance, 90);
});
test("sound stickers reject empty, unavailable and missing channels, invalid stickers and insufficient funds", () => {
  const base = sampleStore();
  const empty = { ...base, channels: base.channels.map((c) => ({ ...c, listening: [] })) };
  assert.equal(sendSoundSticker(empty, "night", "laugh", "x", true), empty);
  assert.equal(sendSoundSticker(base, "missing", "laugh", "x", true), base);
  const poor = { ...base, wallet: { balance: 4, history: [] } };
  assert.equal(sendSoundSticker(poor, "night", "laugh", "x", true), poor);
  const blocked = { ...base, preferences: { ...base.preferences, blocked: [...base.channels[0].members] } };
  assert.equal(sendSoundSticker(blocked, "night", "laugh", "x", true), blocked);
  assert.equal(sendSoundSticker(base, "night", "unknown" as any, "x", true), base);
  assert.equal(sendSoundSticker(base, "night", "laugh", "x", true, NaN), base);
});

test("populated friend preview keeps relationship states separate and supports request transitions", () => {
  const demo = friendsDemoStore();
  assert.deepEqual(suggestedPeople(demo), ["leo", "zoe"]);
  assert.equal(friendship(demo, "alex"), "incoming");
  assert.equal(friendship(demo, "noah"), "outgoing");
  const sent = changeFriend(demo, "leo", "send");
  assert.deepEqual(suggestedPeople(sent), ["zoe"]);
  assert.equal(friendship(sent, "leo"), "outgoing");
  const accepted = changeFriend(sent, "alex", "accept");
  assert.equal(friendship(accepted, "alex"), "friends");
  assert.equal(friendship(changeFriend(accepted, "noah", "cancel"), "noah"), "none");
  assert.equal(friendship(changeFriend(demo, "alex", "decline"), "alex"), "none");
  assert.equal(initialStore().requests.length, 0);
  assert.equal(groupDemoStore().friends.length, 5);
});

test("demo top-up requires confirmation and credits the selected pack plus bonus once", () => {
 const store = initialStore();
 for (const pack of topUpPacks) {
  assert.equal(previewTopUp(store, pack.id, "pack-test"), store);
  const credited = previewTopUp(store, pack.id, "pack-test", true);
  assert.equal(coinWallet(credited).balance, pack.amount + pack.bonus);
  assert.equal(coinWallet(credited).history[0].amount, pack.amount + pack.bonus);
  assert.equal(previewTopUp(credited, pack.id, "pack-test", true), credited);
  assert.equal(coinWallet(restoreStore(JSON.stringify(credited))).balance, pack.amount + pack.bonus);
 }
 assert.equal(previewTopUp(store, "invalid" as any, "x", true), store);
 assert.equal(previewTopUp(store, "p100", "", true), store);
});
