export type PersonId = "mia" | "alex" | "jamie" | "leo" | "noah" | "zoe";
export type Channel = {
  id: string;
  name: string;
  description: string;
  code: string;
  members: PersonId[];
  listening: PersonId[];
  owner: boolean;
  number: number;
  visibility?: "private" | "public";
  capacity?: number;
  /** Public directory total; listening contains the available profile previews. */
  listenerCount?: number;
  unavailable?: boolean;
};
export type Preferences = {
  chimes: boolean;
  haptics: boolean;
  dnd: boolean;
  notify: boolean;
  muted: PersonId[];
  blocked: PersonId[];
  theme?: "lavender" | "peach" | "mint" | "blue" | "pink";
};
export type Store = {
  version: 1;
  accountEmail?: string;
  avatarDataUrl?: string;
  name: string;
  bio: string;
  channels: Channel[];
  preferences: Preferences;
  friends: PersonId[];
  requests: { personId: PersonId; direction: "incoming" | "outgoing" }[];
  onboarding: "welcome" | "profile" | "microphone" | "notifications" | "ready";
  signedIn: boolean;
  microphoneAllowed: boolean;
  pendingInvite?: string;
  messages?: Partial<Record<PersonId, DirectMessage[]>>;
  wallet?: CoinWallet;
  voiceEffects?: VoiceEffectsState;
};
export const voiceEffectCatalog = [
  { id: "original", name: "Original", description: "Natural & clear", price: 0 },
  { id: "robot", name: "Robot", description: "Metallic & pulsing", price: 20 },
  { id: "retro", name: "Retro Radio", description: "Warm & crackly", price: 20 },
  { id: "space", name: "Space", description: "Wide, swirling echoes", price: 20 },
  { id: "chipmunk", name: "Chipmunk", description: "Bright & high-pitched", price: 20 },
  { id: "giant", name: "Giant", description: "Deep & rumbling", price: 20 },
  { id: "ghost", name: "Ghost", description: "Airy, haunting echoes", price: 20 },
  { id: "underwater", name: "Underwater", description: "Muffled & bubbling", price: 20 },
] as const;
export type VoiceEffectId = typeof voiceEffectCatalog[number]["id"];
export type CoinWallet = { balance: number; history: { id: string; label: string; amount: number; time: number }[] };
export type VoiceEffectsState = { current: VoiceEffectId; passes: Partial<Record<VoiceEffectId, number>> };
export const EFFECT_DURATION = 30 * 60 * 1000;
export function coinWallet(store: Store): CoinWallet { return store.wallet || { balance: 0, history: [] }; }
export function currentVoiceEffect(store: Store, now = Date.now()): VoiceEffectId {
  const id = store.voiceEffects?.current || "original";
  return id !== "original" && (store.voiceEffects?.passes[id] || 0) > now ? id : "original";
}
export function useVoiceEffect(store: Store, id: VoiceEffectId, transactionId: string, now = Date.now(), confirmedPurchase = false): Store {
  const effect = voiceEffectCatalog.find((item) => item.id === id);
  if (!effect || !Number.isFinite(now) || !transactionId) return store;
  const wallet = coinWallet(store), passes = store.voiceEffects?.passes || {};
  if (id === "original" || (passes[id] || 0) > now) return { ...store, voiceEffects: { current: id, passes } };
  if (!confirmedPurchase || wallet.balance < effect.price || wallet.history.some((entry) => entry.id === transactionId)) return store;
  return { ...store,
    wallet: { balance: wallet.balance - effect.price, history: [{ id: transactionId, label: effect.name + " · 30 min", amount: -effect.price, time: now }, ...wallet.history].slice(0, 100) },
    voiceEffects: { current: id, passes: { ...passes, [id]: now + EFFECT_DURATION } },
  };
}
export const soundStickerCatalog = [
  { id: "laugh", name: "Ha-ha!", emoji: "😂", price: 5 },
  { id: "clap", name: "Nice!", emoji: "👏", price: 5 },
  { id: "heart", name: "Love it", emoji: "💜", price: 5 },
  { id: "wow", name: "Wow!", emoji: "🤩", price: 5 },
  { id: "party", name: "Let’s go!", emoji: "🎉", price: 5 },
  { id: "hello", name: "Hey!", emoji: "👋", price: 5 },
  { id: "cool", name: "So cool", emoji: "😎", price: 5 },
  { id: "fire", name: "On fire!", emoji: "🔥", price: 5 },
  { id: "cry", name: "Nooo!", emoji: "😭", price: 5 },
  { id: "sleep", name: "Sleepy", emoji: "😴", price: 5 },
  { id: "kiss", name: "Mwah!", emoji: "😘", price: 5 },
  { id: "oops", name: "Oops!", emoji: "🙈", price: 5 },
] as const;
export type SoundStickerId = typeof soundStickerCatalog[number]["id"];
export function sendSoundSticker(store: Store, channelId: string, id: SoundStickerId, transactionId: string, confirmed = false, now = Date.now()): Store {
  const sticker = soundStickerCatalog.find((item) => item.id === id);
  const channel = store.channels.find((item) => item.id === channelId);
  const wallet = coinWallet(store);
  if (!confirmed || !sticker || !channel || channel.unavailable || !listeningMembers(channel, store.preferences.blocked).length || !transactionId || !Number.isFinite(now) || wallet.balance < sticker.price || wallet.history.some((item) => item.id === transactionId)) return store;
  return { ...store, wallet: { balance: wallet.balance - sticker.price, history: [{ id: transactionId, label: `Sound sticker · ${sticker.name}`, amount: -sticker.price, time: now }, ...wallet.history].slice(0, 100) } };
}
export function addDemoCoins(store: Store, transactionId: string, now = Date.now()): Store {
  const wallet = coinWallet(store);
  if (!transactionId || wallet.history.some((entry) => entry.id === transactionId)) return store;
  return { ...store, wallet: { balance: wallet.balance + 100, history: [{ id: transactionId, label: "Coins added", amount: 100, time: now }, ...wallet.history].slice(0, 100) } };
}
export const topUpPacks = [
  { id: "p100", amount: 100, bonus: 0, price: "$0.99", badge: "" },
  { id: "p300", amount: 300, bonus: 20, price: "$2.99", badge: "" },
  { id: "p600", amount: 600, bonus: 60, price: "$4.99", badge: "Popular" },
  { id: "p1200", amount: 1200, bonus: 180, price: "$9.99", badge: "" },
  { id: "p3000", amount: 3000, bonus: 500, price: "$24.99", badge: "" },
  { id: "p6500", amount: 6500, bonus: 1500, price: "$49.99", badge: "Best value" },
] as const;
export type TopUpPackId = typeof topUpPacks[number]["id"];
export function previewTopUp(store: Store, packId: TopUpPackId, transactionId: string, confirmed = false, now = Date.now()): Store {
  const pack = topUpPacks.find((item) => item.id === packId), wallet = coinWallet(store);
  if (!confirmed || !pack || !transactionId || !Number.isFinite(now) || wallet.history.some((entry) => entry.id === transactionId)) return store;
  const amount = pack.amount + pack.bonus;
  if (!Number.isSafeInteger(wallet.balance + amount)) return store;
  return { ...store, wallet: { balance: wallet.balance + amount, history: [{ id: transactionId, label: `Top-up · ${amount.toLocaleString("en-US")} coins`, amount, time: now }, ...wallet.history].slice(0, 100) } };
}
export function expireVoiceEffect(store: Store, now = Date.now()): Store {
  return store.voiceEffects && store.voiceEffects.current !== "original" && currentVoiceEffect(store, now) === "original"
    ? { ...store, voiceEffects: { ...store.voiceEffects, current: "original" } } : store;
}
function restoreEffects(value: Store): Pick<Store, "wallet" | "voiceEffects"> {
  const balance = value.wallet?.balance;
  const wallet: CoinWallet = {
    balance: typeof balance === "number" && Number.isSafeInteger(balance) && balance >= 0 ? balance : 0,
    history: Array.isArray(value.wallet?.history) ? value.wallet.history.filter((entry) => entry && typeof entry.id === "string" && typeof entry.label === "string" && Number.isSafeInteger(entry.amount) && Number.isFinite(entry.time)).slice(0, 100) : [],
  };
  const passes: VoiceEffectsState["passes"] = {};
  for (const item of voiceEffectCatalog) {
    const expiry = value.voiceEffects?.passes?.[item.id];
    if (item.id !== "original" && typeof expiry === "number" && Number.isFinite(expiry) && expiry > 0) passes[item.id] = expiry;
  }
  const current = voiceEffectCatalog.some((item) => item.id === value.voiceEffects?.current) ? value.voiceEffects!.current : "original";
  return { ...(value.wallet !== undefined ? { wallet } : {}), ...(value.voiceEffects !== undefined ? { voiceEffects: { current, passes } } : {}) };
}
export type DirectMessage = {
  id: string;
  from: "self" | "peer";
  text: string;
  time: number;
  kind: "text" | "call" | "image" | "emoji" | "voice";
  photo?: PersonId;
  photoDataUrl?: string;
  duration?: number;
};
export const CHAT_PHOTO_MAX_LENGTH = 150_000;
const CHAT_PHOTO_STORAGE_LIMIT = 900_000;

export function canStoreChatPhoto(store: Store, photoDataUrl: string): boolean {
  const storedLength = Object.values(store.messages ?? {}).reduce(
    (total, messages) => messages.reduce((sum, message) => sum + (message.photoDataUrl?.length ?? 0), total),
    0,
  );
  return storedLength + photoDataUrl.length <= CHAT_PHOTO_STORAGE_LIMIT;
}

function validMessageMedia(message: DirectMessage): boolean {
  if (message.kind === "image") {
    if (message.photoDataUrl !== undefined) {
      return typeof message.photoDataUrl === "string" &&
        message.photoDataUrl.length <= CHAT_PHOTO_MAX_LENGTH &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(message.photoDataUrl);
    }
    return typeof message.photo === "string" && Object.hasOwn(people, message.photo);
  }
  if (message.photoDataUrl !== undefined) return false;
  if (message.kind === "voice") return Number.isInteger(message.duration) && message.duration! >= 1 && message.duration! <= 60;
  return ["text", "call", "emoji"].includes(message.kind);
}
export function appendDirectMessage(store: Store, peer: PersonId, message: DirectMessage): Store {
  if (peer === "jamie" || friendship(store, peer) !== "friends" || !message.text.trim() || !validMessageMedia(message)) return store;
  if (message.photoDataUrl && !canStoreChatPhoto(store, message.photoDataUrl)) return store;
  const history = store.messages?.[peer] || [];
  if (history.some((item) => item.id === message.id)) return store;
  return { ...store, messages: { ...store.messages, [peer]: [...history, { ...message, text: message.text.trim().slice(0, 1000) }].slice(-200) } };
}
export const people = {
  mia: {
    id: "mia",
    name: "Mia",
    handle: "mia.waves",
    image: "/images/mia-portrait.jpg",
    bio: "Usually making coffee. Always up for a chat.",
  },
  alex: {
    id: "alex",
    name: "Alex",
    handle: "alex.fm",
    image: "/images/alex-portrait.jpg",
    bio: "Good music, late nights, better company.",
  },
  jamie: {
    id: "jamie",
    name: "Jamie",
    handle: "jamie",
    image: "/images/jamie-portrait.jpg",
    bio: "Here for the little moments.",
  },
  leo: {
    id: "leo",
    name: "Leo",
    handle: "leo.lowkey",
    image: "/images/leo-portrait.jpg",
    bio: "One more song before we go.",
  },
  noah: {
    id: "noah",
    name: "Noah",
    handle: "noah.outside",
    image: "/images/noah-portrait.jpg",
    bio: "A walk and a familiar voice.",
  },
  zoe: {
    id: "zoe",
    name: "Zoe",
    handle: "zoe.hello",
    image: "/images/zoe-portrait.jpg",
    bio: "Small stories. Big laughs.",
  },
} as const;
export const seedChannels: Channel[] = [
  {
    id: "night",
    name: "Night Owls",
    description: "Different plans. Same wavelength.",
    code: "NIGHT01",
    members: ["mia", "alex"],
    listening: ["mia", "alex"],
    owner: true,
    number: 1,
  },
  {
    id: "weekend",
    name: "Weekend Crew",
    description: "A little adventure, a lot of catching up.",
    code: "WEEKEND",
    members: ["mia", "alex"],
    listening: ["mia"],
    owner: false,
    number: 2,
  },
  {
    id: "after",
    name: "After Hours",
    description: "Leave the workday at the door.",
    code: "AFTER03",
    members: ["alex"],
    listening: [],
    owner: true,
    number: 3,
  },
];
export function initialStore(): Store {
  return {
    version: 1,
    name: "New friend",
    bio: "Here for the little moments.",
    channels: [],
    friends: [],
    requests: [],
    onboarding: "welcome",
    signedIn: false,
    microphoneAllowed: false,
    pendingInvite: undefined,
    preferences: {
      theme: "lavender",
      chimes: true,
      haptics: true,
      dnd: false,
      notify: true,
      muted: [],
      blocked: [],
    },
  };
}
// Public discovery is a separate demo directory, never injected into a new account.
export const publicChannels: Channel[] = [
  {
    number: 70,
    description: "A quiet frequency. Be the first hello.",
    members: [],
    listening: [],
  },
  {
    number: 71,
    description: "Coffee breaks & little stories.",
    members: ["mia", "leo"],
    listening: ["mia", "leo"],
  },
  {
    number: 72,
    description: "Good company, from everywhere.",
    members: ["mia", "alex", "leo", "noah", "zoe"],
    listening: ["mia", "alex", "leo", "noah", "zoe"],
  },
  {
    number: 73,
    description: "A full house. Try another frequency.",
    members: ["alex", "noah", "zoe"],
    listening: ["alex", "noah", "zoe"],
    listenerCount: 10,
  },
  {
    number: 74,
    description: "This frequency is temporarily unavailable.",
    members: [],
    listening: [],
    unavailable: true,
  },
].map(
  (c) =>
    ({
      ...c,
      id: `public-${c.number}`,
      name: `Channel ${c.number}`,
      code: "",
      owner: false,
      visibility: "public",
      capacity: 10,
    }) as Channel,
);

export function channelListenerCount(channel: Channel): number {
  return channel.listenerCount ?? channel.listening.length;
}

export function publicJoinError(channel: Channel | undefined): string | null {
  if (!channel || channel.unavailable)
    return "This channel is unavailable. Try another frequency.";
  if (channelListenerCount(channel) >= (channel.capacity || 10))
    return "This channel is full. Try another frequency.";
  return null;
}
export function joinPublicChannel(store: Store, number: number): Store {
  const channel = publicChannels.find((c) => c.number === number);
  if (!channel || publicJoinError(channel)) return store;
  return {
    ...store,
    channels: [
      ...store.channels.filter((c) => c.id !== channel.id),
      structuredClone(channel),
    ],
  };
}
export function suggestedPeople(store: Store): PersonId[] {
  return (Object.keys(people) as PersonId[]).filter(
    (id) => id !== "jamie" && friendship(store, id) === "none",
  );
}
export function sampleStore(): Store {
  return {
    ...initialStore(),
    name: "Jamie",
    wallet: { balance: 100, history: [{ id: "demo-credit", label: "Welcome coins", amount: 100, time: Date.now() }] },
    channels: structuredClone(seedChannels).map((channel) =>
      channel.id === "night"
        ? {
            ...channel,
            members: ["mia", "alex", "leo", "noah", "zoe"],
            listening: ["mia", "alex", "leo", "noah", "zoe"],
          }
        : channel,
    ),
    friends: ["mia", "alex"],
    onboarding: "ready",
    signedIn: true,
    microphoneAllowed: true,
  };
}
export function sampleConversation(): DirectMessage[] {
  const now = Date.now() - 8 * 60 * 1000;
  return [
    { id: "demo-hello", from: "peer", kind: "text", text: "Hey! Are you free this afternoon? ☀️", time: now },
    { id: "demo-text", from: "self", kind: "text", text: "Yes! Coffee and a catch-up?", time: now + 20000 },
    { id: "demo-photo", from: "peer", kind: "image", text: "A little sunshine today", photo: "mia", time: now + 40000 },
    { id: "demo-emoji", from: "self", kind: "emoji", text: "😍 ☕️", time: now + 60000 },
    { id: "demo-voice", from: "peer", kind: "voice", text: "Voice preview", duration: 8, time: now + 80000 },
    { id: "demo-plan", from: "self", kind: "text", text: "Perfect. See you at 3! 💜", time: now + 100000 },
  ];
}
export function groupDemoStore(): Store {
  const store = sampleStore();
  const members: PersonId[] = ["mia", "alex", "leo", "noah", "zoe"];
  return {
    ...store,
    friends: [...members],
    messages: { mia: sampleConversation() },
    channels: store.channels.map((c, i) =>
      i === 0 ? { ...c, members: [...members], listening: [...members] } : c,
    ),
  };
}
export function friendsDemoStore(): Store {
  return {
    ...sampleStore(),
    friends: ["mia"],
    requests: [
      { personId: "alex", direction: "incoming" },
      { personId: "noah", direction: "outgoing" },
    ],
    messages: { mia: sampleConversation() },
  };
}
export type FriendAction =
  | "send"
  | "receive"
  | "accept"
  | "decline"
  | "cancel"
  | "remove"
  | "block"
  | "unblock"
  | "peer-accept";
export function friendship(store: Store, id: PersonId) {
  if (store.preferences.blocked.includes(id)) return "blocked";
  if (store.friends.includes(id)) return "friends";
  return store.requests.find((r) => r.personId === id)?.direction || "none";
}
export function changeFriend(
  store: Store,
  id: PersonId,
  action: FriendAction,
): Store {
  if (id === "jamie") return store;
  const state = friendship(store, id);
  const without = store.requests.filter((r) => r.personId !== id);
  if (action === "block")
    return {
      ...store,
      friends: store.friends.filter((x) => x !== id),
      requests: without,
      preferences: {
        ...store.preferences,
        blocked: [...new Set([...store.preferences.blocked, id])],
      },
    };
  if (action === "unblock")
    return {
      ...store,
      preferences: {
        ...store.preferences,
        blocked: store.preferences.blocked.filter((x) => x !== id),
      },
    };
  if (state === "blocked") return store;
  if ((action === "send" || action === "receive") && state === "none")
    return {
      ...store,
      requests: [
        ...without,
        {
          personId: id,
          direction: action === "send" ? "outgoing" : "incoming",
        },
      ],
    };
  if (
    (action === "accept" && state === "incoming") ||
    (action === "peer-accept" && state === "outgoing")
  )
    return {
      ...store,
      friends: [...new Set([...store.friends, id])],
      requests: without,
    };
  if (
    (action === "decline" && state === "incoming") ||
    (action === "cancel" && state === "outgoing")
  )
    return { ...store, requests: without };
  if (action === "remove" && state === "friends")
    return { ...store, friends: store.friends.filter((x) => x !== id) };
  return store;
}
export function finishOnboarding(store: Store): Store {
  return { ...store, onboarding: "ready", signedIn: true };
}
export function validName(value: string) {
  const n = typeof value === "string" ? value.trim() : "";
  return n.length >= 2 && n.length <= 26;
}
export function normalizeCode(value: string) {
  return value.trim().toUpperCase().replace(/[\s-]/g, "");
}
export function resolveInvite(
  code: string,
  channels: Channel[],
): Channel | null {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  const existing = channels.find(
    (c) => c.visibility !== "public" && normalizeCode(c.code) === normalized,
  );
  if (existing) return existing;
  const seed = seedChannels.find((c) => c.code === normalized);
  if (seed && !channels.some((c) => c.id === seed.id))
    return structuredClone(seed);
  if (normalized === "CREW42")
    return {
      id: "study",
      name: "Study Break",
      description: "A little company between chapters.",
      code: "CREW42",
      members: ["mia", "alex"],
      listening: ["mia", "alex"],
      owner: false,
      number: 4,
    };
  if (normalized === "QUIET3")
    return {
      id: "quiet",
      name: "Quiet Corner",
      description: "A place to unwind together.",
      code: "QUIET3",
      members: ["mia"],
      listening: [],
      owner: false,
      number: 5,
    };
  return null;
}
export function addChannel(channels: Channel[], channel: Channel): Channel[] {
  return channels.some((c) => c.id === channel.id)
    ? channels
    : [
        ...channels,
        {
          ...channel,
          number:
            Math.max(
              0,
              ...channels
                .filter((c) => c.visibility !== "public")
                .map((c) => c.number),
            ) + 1,
        },
      ];
}
export function listeningMembers(channel: Channel, blocked: PersonId[]) {
  return channel.listening.filter((id) => !blocked.includes(id));
}
export function talkGate(input: {
  online: boolean;
  connecting: boolean;
  paused: boolean;
  microphone: boolean;
  occupied: boolean;
  listeners: number;
}): string | null {
  if (!input.online) return "offline";
  if (input.connecting) return "connecting";
  if (input.paused) return "paused";
  if (!input.microphone) return "microphone";
  if (input.occupied) return "occupied";
  if (input.listeners === 0) return "empty";
  return null;
}
export function restoreStore(raw: string | null): Store {
  if (!raw) return initialStore();
  try {
    const value = JSON.parse(raw);
    if (
      value.version !== 1 ||
      !Array.isArray(value.channels) ||
      !validName(value.name) ||
      !value.preferences
    )
      return initialStore();
    if (
      (value.accountEmail !== undefined &&
        typeof value.accountEmail !== "string") ||
      typeof value.bio !== "string" ||
      !["chimes", "haptics", "dnd", "notify"].every(
        (k) => typeof value.preferences[k] === "boolean",
      ) ||
      !["muted", "blocked"].every(
        (k) =>
          Array.isArray(value.preferences[k]) &&
          value.preferences[k].every((id: string) => id in people),
      )
    )
      return initialStore();
    if (
      !value.channels.every(
        (c: Channel) =>
          typeof c.id === "string" &&
          validName(c.name) &&
          typeof c.code === "string" &&
          typeof c.description === "string" &&
          typeof c.owner === "boolean" &&
          Number.isFinite(c.number) &&
          Array.isArray(c.members) &&
          Array.isArray(c.listening) &&
          c.members.every((id) => id in people) &&
          c.listening.every((id) => id in people),
      )
    )
      return initialStore();
    const peer = (id: unknown): id is PersonId =>
      typeof id === "string" && id !== "jamie" && Object.hasOwn(people, id);
    const friends: PersonId[] = Array.isArray(value.friends)
      ? [...new Set<PersonId>(value.friends.filter(peer))]
      : [
          ...new Set<PersonId>(
            value.channels.flatMap((c: Channel) => c.members).filter(peer),
          ),
        ];
    const requests: Store["requests"] = [];
    const messages: NonNullable<Store["messages"]> = {};
    for (const id of Object.keys(people) as PersonId[]) {
      if (id === "jamie" || !Array.isArray(value.messages?.[id])) continue;
      messages[id] = value.messages[id].filter((m: DirectMessage) =>
        m && typeof m.id === "string" && ["self", "peer"].includes(m.from) &&
        typeof m.text === "string" && m.text.trim().length > 0 && m.text.length <= 1000 &&
        Number.isFinite(m.time) && validMessageMedia(m)
      ).slice(-200);
    }
    for (const r of Array.isArray(value.requests) ? value.requests : []) {
      if (
        r &&
        peer(r.personId) &&
        ["incoming", "outgoing"].includes(r.direction) &&
        !friends.includes(r.personId) &&
        !value.preferences.blocked.includes(r.personId) &&
        !requests.some((x) => x.personId === r.personId)
      )
        requests.push(r);
    }
    if (!(typeof value.avatarDataUrl === "string" &&
      value.avatarDataUrl.length <= 300000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.avatarDataUrl))) delete value.avatarDataUrl;
    return {
      ...initialStore(),
      ...value,
      ...restoreEffects(value),
      ...(value.messages ? { messages } : {}),
      preferences: {
        ...initialStore().preferences,
        ...value.preferences,
        theme: ["lavender", "peach", "mint", "blue", "pink"].includes(
          value.preferences.theme,
        )
          ? value.preferences.theme
          : "lavender",
      },
      friends: friends.filter((id) => !value.preferences.blocked.includes(id)),
      requests,
      onboarding: [
        "welcome",
        "profile",
        "microphone",
        "notifications",
        "ready",
      ].includes(value.onboarding)
        ? value.onboarding
        : "ready",
      signedIn: typeof value.signedIn === "boolean" ? value.signedIn : true,
      microphoneAllowed:
        typeof value.microphoneAllowed === "boolean"
          ? value.microphoneAllowed
          : true,
      ...(typeof value.pendingInvite === "string"
        ? { pendingInvite: value.pendingInvite }
        : { pendingInvite: undefined }),
    };
  } catch {
    return initialStore();
  }
}
