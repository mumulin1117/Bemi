import { AtlasOverview, AtlasFrameReporter, atlasCase, atlasInitial, isAtlas, makeAtlasStore } from "./atlas";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  type ReactNode,
  type CSSProperties,
  type FormEvent,
  type ChangeEvent,
  type HTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import * as Dialog from "@radix-ui/react-dialog";
import {
  IconContext,
  ArrowLeft,
  ArrowRight,
  Plus,
  LockKey,
  Microphone,
  MicrophoneSlash,
  PauseCircle,
  PlayCircle,
  SignOut,
  UserPlus,
  Ticket,
  Copy,
  SpeakerHigh,
  SpeakerSlash,
  Waveform,
  WifiSlash,
  CaretRight,
  GearSix,
  Bell,
  Moon,
  ShieldCheck,
  Question,
  PencilSimple,
  Trash,
  UsersThree,
  HandWaving,
  ArrowClockwise,
  SlidersHorizontal,
  Radio,
  CheckCircle,
  Heart,
  Info,
  MagnifyingGlass,
  Clock,
  UserCircle,
  Broadcast,
  VideoCamera,
  Eye,
  X,
  DotsThree,
  Prohibit,
  Flag,
  ChatCircleDots,
  PaperPlaneRight,
  PhoneDisconnect,
  VideoCameraSlash,
  ImageSquare,
  Smiley,
  Keyboard,
  MagicWand,
  AppleLogo,
  EnvelopeSimple,
} from "@phosphor-icons/react";
import {
  FlowStack,
  useFlow,
  MobileScroll,
  Carousel,
  KeyboardInput,
  KeyboardTextarea,
  useKeyboard,
  useKeyboardInsets,
  useScreenPortal,
  BottomSheet as MobileBottomSheet,
  type FlowScreen,
} from "./mobile";
import {
  appendDirectMessage,
  canStoreChatPhoto,
  CHAT_PHOTO_MAX_LENGTH,
  coinWallet,
  currentVoiceEffect,
  useVoiceEffect as activateVoiceEffect,
  expireVoiceEffect,
  topUpPacks,
  previewTopUp,
  type TopUpPackId,
  voiceEffectCatalog,
  soundStickerCatalog,
  sendSoundSticker,
  type SoundStickerId,
  type VoiceEffectId,
  people,
  initialStore,
  sampleStore,
  groupDemoStore,
  friendsDemoStore,
  publicChannels,
  publicJoinError,
  channelListenerCount,
  joinPublicChannel,
  suggestedPeople,
  friendship,
  changeFriend,
  finishOnboarding,
  type FriendAction,
  type DirectMessage,
  restoreStore,
  validName,
  resolveInvite,
  addChannel,
  listeningMembers,
  talkGate,
  type Store,
  type Channel,
  type PersonId,
  type Preferences,
} from "./domain";
import "@fontsource/nunito-sans/latin-400.css";
import "@fontsource/nunito-sans/latin-600.css";
import "@fontsource/nunito-sans/latin-700.css";
import "@fontsource/nunito-sans/latin-800.css";
import "@fontsource/nunito-sans/latin-900.css";
import "@fontsource/nunito-sans/latin-900-italic.css";

type CommunicationAction = "answer" | "decline" | "no-answer" | "disconnect" | "remote-end" | "reply";
type Connection = "connected" | "connecting" | "offline";
type AppValue = {
  communicationSignal: { token: number; action: CommunicationAction } | null;
  simulateCommunication: (action: CommunicationAction) => void;
  navEpoch: number;
  newUserPreview: boolean;
  previewNewUser: (fromStart?: boolean) => void;
  previewGroup: () => void;
  authenticate: (email: string, mode: AuthMode | "apple") => string | null;
  forgetAccount: () => void;
  friendAction: (id: PersonId, action: FriendAction) => void;
  exitNewUserPreview: () => void;
  rootWelcome: boolean;
  goWelcome: () => void;
  goHome: () => void;
  store: Store;
  update: (fn: (s: Store) => Store) => void;
  notify: (s: string) => void;
  activeId: string | null;
  enter: (id: string) => void;
  leave: () => void;
  paused: boolean;
  pause: (v: boolean) => void;
  connection: Connection;
  setConnection: (s: Connection) => void;
  reconnect: () => void;
  microphone: boolean;
  setMicrophone: (v: boolean) => void;
  speaker: PersonId | null;
  simulateFriend: (id?: PersonId) => void;
  talking: boolean;
  acquiring: boolean;
  seconds: number;
  startTalk: () => void;
  stopTalk: () => void;
  reset: () => void;
};
const AppContext = createContext<AppValue>(null!);
const useApp = () => useContext(AppContext);
const STORAGE_KEY = "tuned-prototype-v1";
const ACCOUNTS_KEY = "tuned-preview-accounts-v1";
function createScreen() {
  return screen("create", "Create a channel", () => <CreateChannel />);
}
function CreateChannel() {
  const a = useApp(),
    flow = useFlow(),
    keyboard = useKeyboard();
  const [name, setName] = useState(atlasInitial("channelName", "")),
    [description, setDescription] = useState(atlasInitial("description", "")),
    [touched, setTouched] = useState(atlasInitial("touched", false));
  const create = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!validName(name)) return;
    keyboard.hide();
    const id = crypto.randomUUID(),
      code = crypto.randomUUID().slice(0, 6).toUpperCase();
    const channel: Channel = {
      id,
      name: name.trim(),
      description: description.trim() || "Your people. Your frequency.",
      code,
      members: [],
      listening: [],
      owner: true,
      number:
        Math.max(
          0,
          ...a.store.channels
            .filter((c) => c.visibility !== "public")
            .map((c) => c.number),
        ) + 1,
    };
    a.update((s) => ({ ...s, channels: [...s.channels, channel] }));
    a.notify("Your channel is ready.");
    flow.replace(inviteScreen(id, true));
  };
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>
          A little closer,
          {" "}
          one channel at a time.
        </SingleLineHeading>
      </div>
      <form onSubmit={create}>
        <Field
          label="Channel name"
          placeholder="e.g. The usual suspects"
          value={name}
          onChange={setName}
          error={
            touched && !validName(name) ? "Use 2–26 characters." : undefined
          }
        />
        <Field
          label="A little about this channel"
          placeholder="Late-night chats, weekend plans…"
          value={description}
          onChange={setDescription}
          multiline
          maxLength={90}
        />
        <div className="private-note">
          <LockKey size={23} weight="fill" />
          <div>
            <strong>Just your people.</strong>
            <p>Private by default. Only people with your invite can join.</p>
          </div>
        </div>
        <div className="form-actions">
          <Primary type="submit">
            Create channel 
          </Primary>
        </div>
      </form>
    </Page>
  );
}
function joinScreen(code = "") {
  return screen("join", "Join a channel", () => (
    <JoinChannel initialCode={code} />
  ));
}
function JoinChannel({ initialCode }: { initialCode: string }) {
  const a = useApp(),
    flow = useFlow(),
    keyboard = useKeyboard();
  const [code, setCode] = useState(atlasInitial("inviteCode", initialCode)),
    [error, setError] = useState(atlasInitial("joinError", "")),
    [found, setFound] = useState<Channel | null>(() =>
      atlasInitial("found", false) ? a.store.channels[0] : initialCode ? resolveInvite(initialCode, a.store.channels) : null,
    );
  const find = (e: FormEvent) => {
    e.preventDefault();
    keyboard.hide();
    const c = resolveInvite(code, a.store.channels);
    if (!c) {
      setFound(null);
      setError("That code doesn’t match a channel. Check it and try again.");
      return;
    }
    setError("");
    setFound(c);
  };
  return (
    <Page>
      <div className="page-intro">
        <div className="page-symbol">
          <Ticket size={36} />
        </div>
        <SingleLineHeading>
          Your people
          {" "}
          saved you a spot.
        </SingleLineHeading>
        <p>Enter the invite code they shared with you.</p>
      </div>
      <form onSubmit={find}>
        <Field
          label="Invite code"
          value={code}
          onChange={(v) => {
            setCode(v.toUpperCase());
            setFound(null);
            setError("");
          }}
          placeholder="Enter code"
          maxLength={12}
          autoCapitalize="characters"
          error={error}
        />
        <Primary type="submit" disabled={!code.trim()}>
          Find channel 
        </Primary>
      </form>
      {found && (
        <div className="join-preview">
          <div className="card-meta">
            <span>
              <LockKey size={17} weight="fill" />
              Private
            </span>
            <Digits value={found.number} />
          </div>
          <SingleLineHeading level={2}>{found.name}</SingleLineHeading>
          <p>{found.description}</p>
          <div className="avatar-stack">
            {found.members.map((id) => (
              <Avatar id={id} key={id} size={42} />
            ))}
            <span>{found.listening.length} friends listening</span>
          </div>
          <Primary
            onClick={() => {
              if (!a.store.signedIn || a.store.onboarding !== "ready") {
                a.update((s) => ({ ...s, pendingInvite: code }));
                if (a.store.signedIn) a.goHome();
                else flow.push(authScreen("signup"));
                return;
              }
              a.update((s) => ({
                ...s,
                pendingInvite: undefined,
                channels: addChannel(s.channels, found),
              }));
              a.enter(found.id);
              flow.replace(roomScreen(found.id));
            }}
          >
            {!a.store.signedIn
              ? "Continue"
              : a.store.channels.some((c) => c.id === found.id)
                ? "Open"
                : "Join"}
            
          </Primary>
        </div>
      )}
      <div className="quiet-note">
        <ShieldCheck size={20} />
        <p>You’ll see who’s here before you join. You choose when to speak.</p>
      </div>
    </Page>
  );
}
function inviteScreen(id: string, created = false) {
  return screen(
    `invite-${id}`,
    created ? "Your channel is ready" : "Invite friends",
    () => <Invite id={id} created={created} />,
  );
}
function Invite({ id, created }: { id: string; created: boolean }) {
  const a = useApp(),
    flow = useFlow();
  const c = a.store.channels.find((c) => c.id === id);
  const [copied, setCopied] = useState(atlasInitial("copied", false));
  if (!c)
    return (
      <Page>
        <p>Channel not found.</p>
      </Page>
    );
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      a.notify("Copied. Send it to your people.");
    } catch {
      a.notify(`Your invite code is ${c.code}`);
    }
  };
  return (
    <Page>
      <div className="invite-hero">
        <div className="invite-icon">
          {created ? (
            <CheckCircle size={43} weight="fill" />
          ) : (
            <UserPlus size={43} weight="fill" />
          )}
        </div>
        <SingleLineHeading>
          {created
            ? "Your frequency.\nYour friends."
            : "Good company\nis one invite away."}
        </SingleLineHeading>
        <p>
          Bring your people to <b>{c.name}</b>.
        </p>
      </div>
      <div className="invite-ticket">
        <span className="eyebrow">PRIVATE CHANNEL INVITE</span>
        <SingleLineHeading level={2}>{c.name}</SingleLineHeading>
        <div className="invite-code">{c.code}</div>
        <p>Share this code with your friends.</p>
        <Primary onClick={() => copy(c.code)}>
          <Copy size={21} />{" "}
          {copied ? "Code copied" : "Copy code"}
        </Primary>
      </div>
      <button
        className="outline-button full-width"
        onClick={() => copy(`${location.origin}/?invite=${c.code}`)}
      >
        <Copy size={19} />
        Copy link
      </button>
      <div className="private-note">
        <LockKey size={21} />
        <p>Anyone with this invite can join. Share it with people you know.</p>
      </div>
      {created && (
        <Primary
          className="black-button"
          onClick={() => {
            a.enter(id);
            flow.replace(roomScreen(id));
          }}
        >
          Enter 
        </Primary>
      )}
    </Page>
  );
}
function detailsScreen(id: string) {
  return screen(`details-${id}`, "Channel details", () => (
    <ChannelDetails id={id} />
  ));
}
function ChannelDetails({ id }: { id: string }) {
  const a = useApp(),
    flow = useFlow();
  const c = a.store.channels.find((c) => c.id === id);
  const [confirm, setConfirm] = useState(atlasInitial("leaveConfirm", false)),
    [person, setPerson] = useState<PersonId | null>(null);
  if (c?.visibility === "public") return <PublicDetails channel={c} />;
  if (!c)
    return (
      <Page>
        <p>This channel is no longer available.</p>
      </Page>
    );
  return (
    <Page>
      <div className="channel-details-hero">
        <Digits value={c.number} />
        <SingleLineHeading>{c.name}</SingleLineHeading>
        <p>{c.description}</p>
        <span className="small-pill">
          <LockKey size={13} weight="fill" />
          Private channel
        </span>
      </div>
      <div className="section-heading">
        <h3>People</h3>
        <span>{c.members.length + 1}</span>
      </div>
      <div className="settings-group">
        <div className="person-row">
          <Avatar id="jamie" />
          <span>
            <strong>
              {a.store.name} <small>(you)</small>
            </strong>
            <small>{c.owner ? "Channel owner" : "Member"}</small>
          </span>
          <span className="mini-label">YOU</span>
        </div>
        {c.members
          .filter((id) => !a.store.preferences.blocked.includes(id))
          .map((pid) => (
            <button
              className="person-row"
              key={pid}
              onClick={() => setPerson(pid)}
            >
              <Avatar id={pid} />
              <span>
                <strong>{people[pid].name}</strong>
                <small>
                  {c.listening.includes(pid)
                    ? "Listening now"
                    : "Not here right now"}
                </small>
              </span>
              <CaretRight className="setting-chevron" size={20} aria-hidden="true" />
            </button>
          ))}
        <SettingRow navigation
          icon={<UserPlus size={23} />}
          title="Invite friends"
          onClick={() => flow.push(inviteScreen(id))}
        />
      </div>
      {c.owner && (
        <div className="settings-group">
          <SettingRow navigation
            icon={<PencilSimple size={23} />}
            title="Edit channel"
            onClick={() => flow.push(editChannelScreen(id))}
          />
          <SettingRow
            icon={<Ticket size={23} />}
            title="Reset invite code"
            navigation={false}
            actionLabel="Reset"
            detail="Your old code will stop working."
            onClick={() => {
              const code = crypto.randomUUID().slice(0, 6).toUpperCase();
              a.update((s) => ({
                ...s,
                channels: s.channels.map((x) =>
                  x.id === id ? { ...x, code } : x,
                ),
              }));
              a.notify("Invite code reset. Your members stay.");
            }}
          />
        </div>
      )}
      <button
        className="channel-destructive-action"
        onClick={() => setConfirm(true)}
      >
        {c.owner ? <Trash size={23} /> : <SignOut size={23} />}{" "}
        {c.owner ? "Delete channel" : "Leave channel"}
      </button>
      <p className="fine-print">
        {c.owner
          ? "You’re the owner of this private space."
          : "You can rejoin later with an invite code."}
      </p>
      <PersonSheet id={person} onClose={() => setPerson(null)} />
      <BottomSheet
        open={confirm}
        onOpenChange={setConfirm}
        title={c.owner ? "Delete this channel?" : "Leave this channel?"}
        description={
          c.owner
            ? "This removes the channel from this prototype on this device."
            : "You’ll need its invite code to join again."
        }
        snap={0.44}
      >
        <div className="sheet-actions">
          <Primary
            className="danger-button"
            onClick={() => {
              a.update((s) => ({
                ...s,
                channels: s.channels.filter((x) => x.id !== id),
              }));
              if (a.activeId === id) a.leave();
              setConfirm(false);
              a.goHome();
              a.notify(c.owner ? "Channel deleted." : "You left the channel.");
            }}
          >
            {c.owner ? "Delete channel" : "Leave channel"}
          </Primary>
          <button
            className="outline-button full-width"
            onClick={() => setConfirm(false)}
          >
            Cancel
          </button>
        </div>
      </BottomSheet>
    </Page>
  );
}
function editChannelScreen(id: string) {
  return screen(`edit-${id}`, "Edit channel", () => <EditChannel id={id} />);
}
function EditChannel({ id }: { id: string }) {
  const a = useApp(),
    flow = useFlow();
  const c = a.store.channels.find((c) => c.id === id)!;
  const [name, setName] = useState(atlasInitial("editChannelName", c.name)),
    [description, setDescription] = useState(c.description);
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>Make it yours.</SingleLineHeading>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!validName(name)) return;
          a.update((s) => ({
            ...s,
            channels: s.channels.map((x) =>
              x.id === id
                ? { ...x, name: name.trim(), description: description.trim() }
                : x,
            ),
          }));
          a.notify("Channel updated.");
          flow.pop();
        }}
      >
        <Field
          label="Channel name"
          placeholder="Channel name"
          value={name}
          onChange={setName}
        />
        <Field
          label="About this channel"
          placeholder="A few words for your friends"
          value={description}
          onChange={setDescription}
          multiline
          maxLength={90}
        />
        <Primary type="submit" disabled={!validName(name)}>
          Save
        </Primary>
      </form>
    </Page>
  );
}
function PersonSheet({
  id,
  onClose,
}: {
  id: PersonId | null;
  onClose: () => void;
}) {
  const a = useApp(),
    flow = useFlow();
  const [confirmBlock, setConfirmBlock] = useState(atlasInitial("memberBlock", false));
  useEffect(() => { if (!atlasCase) setConfirmBlock(false); }, [id]);
  const person = id ? people[id] : null;
  const muted = id ? a.store.preferences.muted.includes(id) : false;
  return (
    <BottomSheet
      open={!!id}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title={person?.name || "Friend"}
      description={
        confirmBlock
          ? "They’ll be hidden from your channels on this device."
          : person?.bio
      }
      snap={confirmBlock ? 0.48 : 0.68}
    >
      {person && (
        <>
          <div className="friend-sheet-photo">
            <Avatar id={person.id} size={95} />
          </div>
          {confirmBlock ? (
            <div className="sheet-actions">
              <Primary
                className="danger-button"
                onClick={() => {
                  a.stopTalk();
                  a.friendAction(person.id, "block");
                  a.notify(`${person.name} blocked. Manage this in Privacy.`);
                  onClose();
                }}
              >
                Block {person.name}
              </Primary>
              <button
                className="outline-button full-width"
                onClick={() => setConfirmBlock(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <SettingRow
                icon={<UserPlus size={22} />}
                title={
                  a.store.friends.includes(person.id)
                    ? "View friend profile"
                    : "View profile & add friend"
                }
                onClick={() => {
                  onClose();
                  flow.push(friendProfileScreen(person.id));
                }}
              />
              <ToggleRow
                icon={
                  muted ? <SpeakerSlash size={23} /> : <SpeakerHigh size={23} />
                }
                title={`Mute ${person.name}`}
                detail="Stay together, with their audio off."
                value={muted}
                onChange={(v) => {
                  a.update((s) => ({
                    ...s,
                    preferences: {
                      ...s.preferences,
                      muted: v
                        ? [...s.preferences.muted, person.id]
                        : s.preferences.muted.filter((x) => x !== person.id),
                    },
                  }));
                  a.notify(
                    v ? `${person.name} muted.` : `${person.name} unmuted.`,
                  );
                }}
              />
              <SettingRow
                icon={<ShieldCheck size={22} />}
                title="Block this person"
                onClick={() => setConfirmBlock(true)}
              />
              <SettingRow
                icon={<Question size={22} />}
                title="Report a concern"
                onClick={() => {
                  onClose();
                  flow.push(reportScreen(person.name));
                }}
              />
              <button className="outline-button full-width" onClick={onClose}>
                Done
              </button>
            </>
          )}
        </>
      )}
    </BottomSheet>
  );
}
function profileScreen() {
  return screen("profile", "Your space", () => <Profile />);
}
function Profile() {
  const a = useApp(),
    flow = useFlow();
  return (
    <Page>
      <div className="profile-hero">
        <Avatar id="jamie" size={100} />
        <SingleLineHeading>{a.store.name}</SingleLineHeading>
        <button
          className="small-edit"
          onClick={() => flow.push(editProfileScreen())}
        >
          <PencilSimple size={15} />
          Edit profile
          <CaretRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="settings-group">
        <SettingRow navigation icon={<DiamondIcon size={23} />} title="My coins" detail={`${coinWallet(a.store).balance} coins`} onClick={() => flow.push(coinsScreen())} />
        <SettingRow navigation
          icon={<SlidersHorizontal size={23} />}
          title="Sound & feel"
          onClick={() => flow.push(audioScreen())}
        />
        <SettingRow navigation
          icon={<ShieldCheck size={23} />}
          title="Privacy & quiet time"
          onClick={() => flow.push(privacyScreen())}
        />
      </div>
      <div className="settings-group">
        <SettingRow navigation
          icon={<Question size={23} />}
          title="A little help"
          onClick={() => flow.push(helpScreen())}
        />
        <SettingRow navigation
          icon={<Info size={23} />}
          title="About Bemi"
          onClick={() => flow.push(aboutScreen())}
        />
      </div>
      <div className="settings-group">
        <SettingRow navigation
          icon={<LockKey size={23} />}
          title="Account & access"
          onClick={() => flow.push(accountScreen())}
        />
        <SettingRow navigation
          icon={<Microphone size={23} />}
          title="App permissions"
          detail="Microphone & notifications"
          onClick={() => flow.push(permissionsScreen())}
        />
        <SettingRow navigation
          icon={<ShieldCheck size={23} />}
          title="Privacy policy"
          onClick={() => flow.push(legalScreen("privacy"))}
        />
        <SettingRow navigation
          icon={<Info size={23} />}
          title="Terms of use"
          onClick={() => flow.push(legalScreen("terms"))}
        />
      </div>
    </Page>
  );
}
function editProfileScreen() {
  return screen("edit-profile", "Edit profile", () => <EditProfile />);
}
function EditProfile() {
  const a = useApp(),
    flow = useFlow();
  const [name, setName] = useState(a.store.name),
    [bio, setBio] = useState(a.store.bio);
  return (
    <Page>
      <div className="edit-profile-photo">
        <ProfilePhotoPicker />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!validName(name)) return;
          a.update((s) => ({ ...s, name: name.trim(), bio: bio.trim() }));
          a.notify("Looking good. Profile saved.");
          flow.pop();
        }}
      >
        <Field
          label="Your name"
          value={name}
          onChange={setName}
          placeholder="What do your friends call you?"
        />
        <Field
          label="A little about you"
          value={bio}
          onChange={setBio}
          placeholder="Here for the little moments."
          multiline
          maxLength={90}
        />
        <Primary type="submit" disabled={!validName(name)}>
          Save
        </Primary>
      </form>
    </Page>
  );
}
function friendsScreen(
  initialTab: "friends" | "suggestions" | "requests" = "friends",
) {
  return screen("friends", "Your people", () => (
    <Friends initialTab={initialTab} />
  ));
}
function Friends({
  initialTab,
}: {
  initialTab: "friends" | "suggestions" | "requests";
}) {
  const a = useApp(),
    flow = useFlow();
  const [tab, setTab] = useState(initialTab);
  const incoming = a.store.requests.filter((r) => r.direction === "incoming");
  const outgoing = a.store.requests.filter((r) => r.direction === "outgoing");
  return (
    <Page className="people-page">
      <button
        className="find-people-button"
        onClick={() => flow.push(findFriendsScreen())}
      >
        <MagnifyingGlass size={22} />
        <span>Find friends</span>
        <Plus size={22} />
      </button>
      <div className="people-tabs" role="tablist" aria-label="Your people">
        <button
          role="tab"
          aria-selected={tab === "friends"}
          onClick={() => setTab("friends")}
        >
          Friends <span>{a.store.friends.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "suggestions"}
          onClick={() => setTab("suggestions")}
        >
          Suggestions
        </button>
        <button
          role="tab"
          aria-selected={tab === "requests"}
          onClick={() => setTab("requests")}
        >
          Requests <span>{a.store.requests.length}</span>
        </button>
      </div>
      {tab === "suggestions" ? (
        <Suggestions />
      ) : tab === "friends" ? (
        <section role="tabpanel" aria-label="Friends">
          {a.store.friends.length ? (
            <>
              <div className="settings-group">
                {a.store.friends.map((id) => (
                  <FriendRow
                    key={id}
                    id={id}
                    detail={
                      a.store.preferences.muted.includes(id)
                        ? "Muted · still in your circle"
                        : "In your circle"
                    }
                    onClick={() => flow.push(directChatScreen(id))}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="people-empty-card">
              <div className="people-empty-top">

                <Digits value="00" />
              </div>
              <div className="people-empty-symbol">
                <UsersThree size={73} weight="fill" />
                <Heart className="people-heart" size={30} weight="fill" />
              </div>
              <SingleLineHeading level={2}>
                One hello.
                {" "}A little less far apart.
              </SingleLineHeading>
              <p>
                No friends yet. Find someone you know
                <br />
                and send a little hello.
              </p>
              <Primary onClick={() => flow.push(findFriendsScreen())}>
                Find friends 
              </Primary>
              {incoming.length > 0 && (
                <button
                  className="text-button full-width"
                  onClick={() => setTab("requests")}
                >
                  {incoming.length} hello
                  {incoming.length === 1 ? " is" : "s are"} waiting
                </button>
              )}
            </div>
          )}
        </section>
      ) : (
        <section role="tabpanel" aria-label="Friend requests">
          {!a.store.requests.length ? (
            <div className="request-empty">
              <div className="page-symbol">
                <HandWaving size={39} />
              </div>
              <SingleLineHeading level={2}>No hellos waiting.</SingleLineHeading>
              <p>New requests and the ones you send will appear here.</p>
              <button
                className="outline-button full-width"
                onClick={() => flow.push(findFriendsScreen())}
              >
                Find friends 
              </button>
            </div>
          ) : (
            <>
              <div className="section-heading">
                <h3>Received</h3>
                <span>{incoming.length}</span>
              </div>
              {incoming.length ? (
                incoming.map((r) => (
                  <div className="request-card" key={r.personId}>
                    <FriendRow
                      id={r.personId}
                      detail="Wants to join your circle"
                      onClick={() => flow.push(friendProfileScreen(r.personId))}
                    />
                    <div className="request-actions">
                      <Primary
                        onClick={() => {
                          a.friendAction(r.personId, "accept");
                          a.notify(
                            `${people[r.personId].name} is now in your circle.`,
                          );
                        }}
                      >
                        Accept
                      </Primary>
                      <button
                        className="outline-button"
                        aria-label={`Decline ${people[r.personId].name}'s request`}
                        onClick={() => {
                          a.friendAction(r.personId, "decline");
                          a.notify("Request declined.");
                        }}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted-text">No incoming requests right now.</p>
              )}
              <div className="section-heading">
                <h3>Sent</h3>
                <span>{outgoing.length}</span>
              </div>
              {outgoing.length ? (
                outgoing.map((r) => (
                  <div className="request-card" key={r.personId}>
                    <FriendRow
                      id={r.personId}
                      detail="Waiting for a hello back"
                      onClick={() => flow.push(friendProfileScreen(r.personId))}
                    />
                    <button
                      className="cancel-request"
                      aria-label={`Cancel request to ${people[r.personId].name}`}
                      onClick={() => {
                        a.friendAction(r.personId, "cancel");
                        a.notify("Friend request cancelled.");
                      }}
                    >
                      <Clock size={17} />
                      Request sent <span>Cancel</span>
                    </button>
                  </div>
                ))
              ) : (
                <p className="muted-text">You haven’t sent any requests.</p>
              )}
            </>
          )}
        </section>
      )}
    </Page>
  );
}
function FriendRow({
  id,
  detail,
  onClick,
}: {
  id: PersonId;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button className="person-row" onClick={onClick}>
      <Avatar id={id} size={52} />
      <span>
        <strong>{people[id].name}</strong>
        <small>{detail}</small>
      </span>
      <CaretRight className="setting-chevron" size={20} aria-hidden="true" />
    </button>
  );
}
function findFriendsScreen() {
  return screen("find-friends", "Find friends", () => <FindFriends />);
}
function FindFriends() {
  const a = useApp(),
    flow = useFlow();
  const [query, setQuery] = useState(atlasInitial("query", ""));
  const normalized = query.trim().toLowerCase().replace(/^@/, "");
  const results = (Object.keys(people) as PersonId[])
    .filter((id) => id !== "jamie")
    .filter(
      (id) =>
        !a.store.preferences.blocked.includes(id) &&
        normalized &&
        `${people[id].name} ${people[id].handle}`
          .toLowerCase()
          .includes(normalized),
    );
  return (
    <Page className="people-page">
      <div className="page-intro">
        <SingleLineHeading>
          Who’s on
          {" "}
          your frequency?
        </SingleLineHeading>
      </div>
      <Field
        label="Name or handle"
        value={query}
        onChange={setQuery}
        placeholder="Search a name or @handle"
        maxLength={40}
        autoCapitalize="none"
        caption="Only accepted requests add someone to your circle."
      />
      {!normalized ? (
        <div className="search-intro">
          <MagnifyingGlass size={45} />
          <SingleLineHeading level={2}>Start with someone you know.</SingleLineHeading>
        </div>
      ) : (
        <>
          <div className="section-heading" aria-live="polite">
            <h3>{results.length ? "People" : "No matches"}</h3>
            <span>{results.length}</span>
          </div>
          {results.length ? (
            results.map((id) => (
              <div className="search-person-card" key={id}>
                <FriendRow
                  id={id}
                  detail={`@${people[id].handle}`}
                  onClick={() => flow.push(friendProfileScreen(id))}
                />
                <div className="search-person-action">
                  {friendship(a.store, id) === "none" ? (
                    <Primary
                      onClick={() => {
                        a.friendAction(id, "send");
                        a.notify(
                          `Friend request to ${people[id].name} saved in this preview.`,
                        );
                      }}
                    >
                      <UserPlus size={20} />
                      Add friend
                    </Primary>
                  ) : (
                    <button
                      className="outline-button full-width"
                      onClick={() => flow.push(friendProfileScreen(id))}
                    >
                      {friendship(a.store, id) !== "friends" && <Clock size={19} />}
                      {friendship(a.store, id) === "friends"
                        ? "View friend"
                        : friendship(a.store, id) === "incoming"
                          ? "Review request"
                          : "Request sent"}
                      
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="request-empty">
              <MagnifyingGlass size={40} />
              <SingleLineHeading level={2}>No one on that frequency.</SingleLineHeading>
              <p>Check the spelling or try their exact handle.</p>
              <button
                className="outline-button full-width"
                onClick={() => setQuery("")}
              >
                Try again
              </button>
            </div>
          )}
        </>
      )}
    </Page>
  );
}
function friendProfileScreen(id: PersonId) {
  return {
    ...screen(`friend-${id}`, "Profile", () => <FriendProfile id={id} />),
    header: () => <Header title="Profile" action={<FriendMoreButton id={id} />} />,
  };
}
function FriendMoreButton({ id, showProfile = false }: { id: PersonId; showProfile?: boolean }) {
  const a = useApp(), flow = useFlow();
  const [panel, setPanel] = useState<"menu" | "block" | "remove" | null>(atlasInitial("friendPanel", null));
  const person = people[id], blocked = friendship(a.store, id) === "blocked";
  const canRemove = !showProfile && friendship(a.store, id) === "friends";
  return <>
    <IconButton label={`More options for ${person.name}`} onClick={() => setPanel("menu")}>
      <DotsThree size={27} weight="bold" />
    </IconButton>
    <BottomSheet open={panel !== null} onOpenChange={(open) => { if (!open) setPanel(null); }}
      title={panel === "remove" ? `Remove ${person.name}?` : panel === "block" ? `Block ${person.name}?` : person.name}
      description={panel === "remove" ? "They’ll leave your friend list. Your shared channel memberships stay the same." : panel === "block" ? "Remove them from your friends, cancel pending requests and hide their audio. You won’t be able to message or video call them. Shared channels stay in your list. Unblocking won’t restore the friendship." : undefined}
      snap={panel === "remove" ? 0.38 : panel === "block" ? 0.52 : showProfile || canRemove ? 0.46 : 0.36}>
      {panel === "remove" ? <div className="sheet-actions">
        <Primary className="danger-button" onClick={() => {
          a.friendAction(id, "remove"); setPanel(null); a.notify("Friend removed.");
        }}>Remove friend</Primary>
        <button className="outline-button full-width" onClick={() => setPanel("menu")}>Cancel</button>
      </div> : panel === "block" ? <div className="sheet-actions">
        <Primary className="danger-button" onClick={() => {
          a.stopTalk(); a.friendAction(id, "block"); setPanel(null); a.notify(`${person.name} blocked.`);
        }}>Block {person.name}</Primary>
        <button className="outline-button full-width" onClick={() => setPanel("menu")}>Cancel</button>
      </div> : <>
        <div className="settings-group friend-more-actions">
          {showProfile && <SettingRow navigation icon={<UserCircle size={23} />} title="View profile" onClick={() => {
            setPanel(null);
            if (flow.previous?.id === `friend-${id}`) flow.pop();
            else flow.push(friendProfileScreen(id));
          }} />}
          {canRemove && <SettingRow navigation danger icon={<Trash size={23} />} title="Remove friend" onClick={() => setPanel("remove")} />}
          <SettingRow navigation icon={<Prohibit size={23} />} title={blocked ? "Unblock user" : "Block user"} danger={!blocked}
            onClick={() => {
              if (blocked) { a.friendAction(id, "unblock"); setPanel(null); a.notify(`${person.name} unblocked.`); }
              else setPanel("block");
            }} />
          <SettingRow navigation icon={<Flag size={23} />} title="Report user"
            onClick={() => { setPanel(null); flow.push(reportScreen(person.name)); }} />
        </div>
        <button className="outline-button full-width" onClick={() => setPanel(null)}>Done</button>
      </>}
    </BottomSheet>
  </>;
}
function FriendProfile({ id }: { id: PersonId }) {
  const a = useApp(),
    flow = useFlow();
  const [invite, setInvite] = useState(atlasInitial("inviteFriend", false));
  const state = friendship(a.store, id),
    person = people[id];
  const privateChannels = a.store.channels.filter(
    (c) => c.visibility !== "public",
  );
  const shared = privateChannels.filter((c) => c.members.includes(id));
  return (
    <Page className="people-page friend-profile-page">
      <section className="friend-poster" aria-label={`${person.name}'s profile`}>
        <div className="friend-poster-identity">
          <SingleLineHeading>{person.name}</SingleLineHeading>
          <p className="friend-bio">{person.bio}</p>
        </div>
        <div className="friend-poster-photo"><Portrait id={id} /></div>
        <span className={`profile-relationship ${state === "blocked" ? "is-blocked" : ""}`}>
          {state === "friends" ? <CheckCircle size={20} weight="fill" /> : state === "blocked" ? <Prohibit size={20} /> : <UserPlus size={20} />}
          {state === "friends" ? "Friends" : state === "blocked" ? "Blocked" : state === "incoming" ? "Request received" : state === "outgoing" ? "Request sent" : "Not connected"}
        </span>
      </section>
      {state === "friends" && <div className="friend-contact-actions">
        <button className="friend-message-action" aria-label="Message" onClick={() => flow.push(directChatScreen(id))}>
          <ChatCircleDots size={32} weight="fill" aria-hidden="true" />
        </button>
        <button className="friend-video-action" aria-label="Video call" onClick={() => flow.push(videoCallScreen(id))}>
          <VideoCamera size={32} weight="fill" aria-hidden="true" />
        </button>
      </div>}
      {state === "none" && (
        <Primary
          onClick={() => {
            a.friendAction(id, "send");
            a.notify(`Friend request to ${person.name} saved in this preview.`);
          }}
        >
          <UserPlus size={20} />
          Add friend
        </Primary>
      )}
      {state === "incoming" && (
        <div className="request-actions">
          <Primary
            onClick={() => {
              a.friendAction(id, "accept");
              a.notify(`${person.name} is now in your circle.`);
            }}
          >
            Accept
          </Primary>
          <button
            className="outline-button"
            onClick={() => {
              a.friendAction(id, "decline");
              a.notify("Request declined.");
            }}
          >
            Decline
          </button>
        </div>
      )}
      {state === "outgoing" && (
        <>
          <button
            className="outline-button full-width"
            onClick={() => {
              a.friendAction(id, "cancel");
              a.notify("Friend request cancelled.");
            }}
          >
            Cancel request
          </button>
          <p className="fine-print">
            You’ll become friends when {person.name} accepts.
          </p>
        </>
      )}
      {state === "blocked" && (
        <Primary onClick={() => a.friendAction(id, "unblock")}>
          Unblock {person.name}
        </Primary>
      )}
      <div className="section-heading profile-shared-heading">
        <h3>Shared channels <span>{shared.length}</span></h3>
      </div>
      {shared.length ? (
        <div className="profile-channel-grid">
          {shared.map((c) => (
            <button className="profile-channel-ticket" key={c.id} onClick={() => openRoom(flow, a, c.id)} aria-label={`Open ${c.name}`}>
              <span className="profile-channel-ticket-top"><Digits value={c.number} /><Radio size={22} weight="fill" /></span>
              <strong>{c.name}</strong>
              <span className="profile-channel-presence"><Dot muted={!c.listening.includes(id)} />{c.listening.includes(id) ? "Listening now" : "Not listening"}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="shared-empty">
          <LockKey size={23} />
          <p>
            No shared channels yet.
            <br />
            An invitation is a good place to start.
          </p>
        </div>
      )}
      <BottomSheet
        open={invite}
        onOpenChange={setInvite}
        title="Pick a frequency"
        description={`Choose a channel, then share its invite with ${person.name}.`}
        snap={0.6}
      >
        <div className="friend-channel-list">
          {privateChannels.length ? (
            privateChannels.map((c) => (
              <SettingRow
                key={c.id}
                icon={<Radio size={22} />}
                title={c.name}
                detail={
                  c.members.includes(id)
                    ? "Already a member"
                    : "Share an invite"
                }
                onClick={() => {
                  setInvite(false);
                  if (c.members.includes(id)) openRoom(flow, a, c.id);
                  else flow.push(inviteScreen(c.id));
                }}
              />
            ))
          ) : (
            <p>No channels yet. Make a little space for the two of you.</p>
          )}
          <Primary
            onClick={() => {
              setInvite(false);
              flow.push(createScreen());
            }}
          >
            <Plus size={20} />
            Create channel
          </Primary>
        </div>
      </BottomSheet>
    </Page>
  );
}
function directChatScreen(id: PersonId): FlowScreen {
  return {
    ...screen(`direct-${id}`, people[id].name, () => <DirectChat id={id} />),
    header: () => <DirectChatHeader id={id} />,
    footerHeight: 118,
    footer: () => <MessageComposer id={id} />,
  };
}
function DirectChatHeader({ id }: { id: PersonId }) {
  const a = useApp(), flow = useFlow();
  return <Header title={people[id].name} className="direct-chat-toolbar" action={
    <div className="direct-chat-actions">
      {friendship(a.store, id) === "friends" && <IconButton label={`Video call ${people[id].name}`} onClick={() => flow.push(videoCallScreen(id))}>
        <VideoCamera size={25} weight="fill" />
      </IconButton>}
      <FriendMoreButton id={id} showProfile />
    </div>
  } />;
}
function DirectChat({ id }: { id: PersonId }) {
  const a = useApp(), flow = useFlow(), { bottomInset } = useKeyboardInsets();
  const messages = a.store.messages?.[id] || [];
  const end = useRef<HTMLDivElement>(null);
  const signalSeen = useRef(a.communicationSignal?.token);
  const allowed = friendship(a.store, id) === "friends";
  useEffect(() => {
    const signal = a.communicationSignal;
    if (!signal || signalSeen.current === signal.token) return;
    signalSeen.current = signal.token;
    if (signal.action === "reply" && flow.current.id === `direct-${id}` && allowed) {
      a.update((s) => appendDirectMessage(s, id, { id: crypto.randomUUID(), from: "peer", text: "Hey! Good to hear from you. Want to catch up?", time: Date.now(), kind: "text" }));
    }
  }, [a.communicationSignal, allowed, flow.current.id]);
  useLayoutEffect(() => {
    const scroll = end.current?.closest(".mobile-scroll");
    if (scroll && flow.current.id === `direct-${id}`) scroll.scrollTop = scroll.scrollHeight;
  }, [messages.length, bottomInset, flow.current.id]);
  useLayoutEffect(() => {
    const scroll = end.current?.closest(".mobile-scroll");
    if (!scroll || flow.current.id !== `direct-${id}`) return;
    // Keep the newest bubble above the composer as the keyboard resizes the viewport.
    const observer = new ResizeObserver(() => { scroll.scrollTop = scroll.scrollHeight; });
    observer.observe(scroll);
    return () => observer.disconnect();
  }, [flow.current.id, id]);
  return <Page className="direct-chat-page">
    <div className="chat-preview-note"><LockKey size={16} />Private chat · local preview</div>
    {!messages.length ? <div className="chat-empty">
      <div className="chat-intro-portrait"><Portrait id={id} /><span><ChatCircleDots size={28} weight="fill" /></span></div>
      <SingleLineHeading>Just you & {people[id].name}.</SingleLineHeading>
      <p>Send the first hello.</p>
    </div> : <div className="message-list" role="log" aria-label={`Messages with ${people[id].name}`} aria-live="polite">
      {messages.map((m, i) => {
        const photoSrc = m.kind === "image"
          ? m.photoDataUrl ?? (m.photo ? people[m.photo].image : undefined)
          : undefined;
        return <div key={m.id}>
          {(i === 0 || new Date(m.time).toDateString() !== new Date(messages[i - 1].time).toDateString()) && <p className="chat-date">{new Date(m.time).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>}
          <div className={`message-row ${m.from === "self" ? "from-self" : "from-peer"}`}>
            {m.from === "peer" && <Avatar id={id} size={36} />}
            <div className={`message-bubble ${m.kind}-message`}>
              {m.kind === "call" && <VideoCamera size={22} />}
              {photoSrc ? <img className={m.photoDataUrl ? "chat-photo chat-photo-uploaded" : "chat-photo"} src={photoSrc} alt={m.text} draggable={false} />
                : m.kind === "voice" ? <VoiceMessage message={m} /> : <p>{m.text}</p>}
              <span>{new Date(m.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}{m.from === "self" ? " · Saved" : " · Preview"}</span>
            </div>
          </div>
        </div>;
      })}
    </div>}
    {!allowed && <div className="chat-unavailable"><Prohibit size={22} /><p>Messaging is unavailable. You need to be friends to chat or call.</p><button className="outline-button full-width" onClick={() => flow.push(friendProfileScreen(id))}>View profile</button></div>}
    <div ref={end} />
  </Page>;
}
function VoiceMessage({ message }: { message: DirectMessage }) {
  const flow = useFlow();
  const [playing, setPlaying] = useState(false), [elapsed, setElapsed] = useState(0);
  const duration = message.duration || 1;
  const route = useRef(flow.current.key);
  useEffect(() => { if (flow.current.key !== route.current) { setPlaying(false); setElapsed(0); } }, [flow.current.key]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setElapsed((n) => Math.min(duration, n + 0.1)), 100);
    return () => clearInterval(timer);
  }, [playing, duration]);
  useEffect(() => { if (elapsed >= duration) { setPlaying(false); setElapsed(0); } }, [elapsed, duration]);
  return <button className={`chat-voice ${playing ? "is-playing" : ""}`} aria-label={playing ? "Pause voice preview" : "Play voice preview"} onClick={() => { setPlaying(!playing); }}>
    {playing ? <PauseCircle size={30} weight="fill" /> : <PlayCircle size={30} weight="fill" />}
    <span className="chat-wave" aria-hidden="true">{[9,17,26,13,31,20,12,25,34,18,27,14,22,10,29,17,24,12].map((height,i) => <i key={i} style={{ height, opacity: playing && i / 18 > elapsed / duration ? .3 : 1 }} />)}</span>
    <strong>{playing ? Math.ceil(duration - elapsed) : duration}″</strong>
    <small>Voice preview</small>
  </button>;
}
const chatEmojis = ["💜", "😂", "😍", "🥰", "👋", "🙌", "☕️", "🔥", "✨", "🥳", "😊", "🤍", "👍", "🫶", "🎧", "😎", "💬", "🌈", "😘", "🤗"];
function MessageComposer({ id }: { id: PersonId }) {
  const a = useApp(), keyboard = useKeyboard(), flow = useFlow();
  const [draft, setDraft] = useState(atlasInitial("draft", ""));
  const [panel, setPanel] = useState<"emoji" | "voice" | null>(atlasInitial("chatPanel", null));
  const [addingPhoto, setAddingPhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const currentChat = useRef({ app: a, route: flow.current.key });
  currentChat.current = { app: a, route: flow.current.key };
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [voiceMode, setVoiceMode] = useState(atlasInitial("voiceMode", false)), [recording, setRecording] = useState(atlasInitial("recording", false)), [seconds, setSeconds] = useState(0);
  const heldAt = useRef<number | null>(null), holdY = useRef(0), cancelHold = useRef(false);
  const [cancelling, setCancelling] = useState(atlasInitial("cancelling", false));
  const allowed = friendship(a.store, id) === "friends";
  const sendMessage = (message: Pick<DirectMessage, "kind" | "text" | "photoDataUrl" | "duration">) => {
    if (!allowed) return;
    a.update((s) => appendDirectMessage(s, id, { ...message, id: crypto.randomUUID(), from: "self", time: Date.now() }));
    keyboard.hide();
  };
  const sendSelectedPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !allowed || addingPhoto) return;
    const route = flow.current.key;
    const accountEmail = a.store.accountEmail;
    const isCurrentChat = () => mounted.current && currentChat.current.route === route &&
      currentChat.current.app.store.accountEmail === accountEmail;
    setAddingPhoto(true);
    try {
      const photoDataUrl = await readChatPhoto(file);
      const app = currentChat.current.app;
      if (!isCurrentChat() || friendship(app.store, id) !== "friends") return;
      if (!canStoreChatPhoto(app.store, photoDataUrl)) {
        app.notify("This preview is out of space for photos.");
        return;
      }
      const message: DirectMessage = {
        id: crypto.randomUUID(), from: "self", time: Date.now(), kind: "image",
        text: "Shared photo", photoDataUrl,
      };
      app.update((store) => appendDirectMessage(store, id, message));
    } catch (cause) {
      if (isCurrentChat()) currentChat.current.app.notify(cause instanceof Error && !(cause instanceof DOMException)
        ? cause.message : "This photo couldn’t be opened. Choose another image.");
    } finally {
      if (mounted.current) setAddingPhoto(false);
    }
  };
  const finishVoice = (cancel = false) => {
    if (heldAt.current === null) return;
    const duration = Math.max(1, Math.min(60, Math.ceil((Date.now() - heldAt.current) / 1000)));
    heldAt.current = null;
    setRecording(false); setCancelling(false);
    if (!cancel && !cancelHold.current && allowed) { setSeconds(duration); setPanel("voice"); }
  };
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      if (heldAt.current === null) return;
      const duration = Math.floor((Date.now() - heldAt.current) / 1000);
      setSeconds(Math.min(60, duration));
      if (duration >= 60) finishVoice();
    }, 100);
    const cancel = () => finishVoice(true);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => { clearInterval(timer); window.removeEventListener("blur", cancel); document.removeEventListener("visibilitychange", cancel); };
  }, [recording, allowed]);
  useEffect(() => { if (!allowed) { finishVoice(true); setPanel(null); } }, [allowed]);
  const beginVoice = () => {
    if (!allowed || heldAt.current !== null) return;
    keyboard.hide(); heldAt.current = Date.now(); cancelHold.current = false;
    setSeconds(0); setCancelling(false); setRecording(true);
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!allowed || !draft.trim()) return;
    sendMessage({ text: draft, kind: /^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u.test(draft.trim()) ? "emoji" : "text" });
    setDraft("");
  };
  return <>
    <form className="message-composer rich-composer" onSubmit={send}>
      {recording && <div className={`voice-recording-hint ${cancelling ? "is-cancelling" : ""}`} role="status"><Microphone size={26} /><strong>{cancelling ? "Release to cancel" : `Voice preview · ${seconds}s`}</strong><span>{cancelling ? "This clip won’t be sent." : "Slide up to cancel · release to review"}</span></div>}
      <div className="composer-entry">
        {voiceMode ? <button type="button" className={`hold-voice ${recording ? "is-recording" : ""}`} disabled={!allowed}
          onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); holdY.current = e.clientY; beginVoice(); }}
          onPointerMove={(e) => { if (heldAt.current === null) return; cancelHold.current = holdY.current - e.clientY > 55; setCancelling(cancelHold.current); }}
          onPointerUp={() => finishVoice()} onPointerCancel={() => finishVoice(true)} onLostPointerCapture={() => finishVoice(true)}
          onKeyDown={(e) => { if (e.key === "Escape") finishVoice(true); if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); beginVoice(); } }}
          onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); finishVoice(); } }} onBlur={() => finishVoice(true)}>
          <Microphone size={23} weight="fill" />{recording ? "Release to review" : "Hold to talk"}
        </button> : <KeyboardInput aria-label="Message" placeholder={allowed ? "Message…" : "Friends only"} value={draft} maxLength={1000} disabled={!allowed} enterKeyHint="send" onChange={(e) => setDraft(e.target.value)} onBlur={() => keyboard.hide()} />}
        {!voiceMode && <button type="submit" className="send-message" aria-label="Send message" disabled={!allowed || !draft.trim()}><PaperPlaneRight size={25} weight="fill" /></button>}
      </div>
      <div className="composer-tools">
        <input ref={photoInput} type="file" accept="image/*" hidden aria-label="Choose chat photo" onChange={sendSelectedPhoto} />
        <button type="button" aria-label={addingPhoto ? "Adding photo" : "Send a photo"} disabled={!allowed || addingPhoto} onClick={() => { keyboard.hide(); photoInput.current?.click(); }}><ImageSquare size={26} /></button>
        <button type="button" aria-label="Choose emoji" disabled={!allowed} onClick={() => { keyboard.hide(); setPanel("emoji"); }}><Smiley size={26} /></button>
        <button type="button" aria-label={voiceMode ? "Switch to text" : "Send a voice message"} aria-pressed={voiceMode} disabled={!allowed} onClick={() => { keyboard.hide(); setVoiceMode(!voiceMode); }}>{voiceMode ? <Keyboard size={26} /> : <Microphone size={26} />}</button>
      </div>
    </form>
    <BottomSheet open={panel === "emoji"} onOpenChange={(open) => { if (!open) setPanel(null); }} title="Say it with a feeling" snap={0.45}>
      <div className="chat-emoji-grid">{chatEmojis.map((emoji) => <button key={emoji} aria-label={`Add ${emoji}`} onClick={() => { setDraft((value) => (value + emoji).slice(0, 1000)); setVoiceMode(false); setPanel(null); }}>{emoji}</button>)}</div>
    </BottomSheet>
    <BottomSheet open={panel === "voice"} onOpenChange={(open) => { if (!open) setPanel(null); }} title="Your voice message" description="Voice preview · no audio is recorded or played." snap={0.43}>
      <div className="voice-review"><VoiceMessage message={{ id: "review", from: "self", kind: "voice", text: "Voice preview", time: 0, duration: seconds || 1 }} /></div>
      <div className="sheet-actions"><Primary onClick={() => { sendMessage({ kind: "voice", text: "Voice preview", duration: seconds || 1 }); setPanel(null); }}><PaperPlaneRight size={22} />Send</Primary><button className="outline-button full-width" onClick={() => setPanel(null)}>Discard</button></div>
    </BottomSheet>
  </>;
}
type VideoPhase = "setup" | "ringing" | "connected" | "ended";
function videoCallScreen(id: PersonId) {
  return screen(`video-${id}`, "Video call", () => <VideoCall id={id} />);
}
function callDuration(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
function VideoCall({ id }: { id: PersonId }) {
  const a = useApp(), flow = useFlow();
  const keyboard = useKeyboard(), { screenRef } = useScreenPortal();
  const [phase, setPhase] = useState<VideoPhase>(atlasInitial("videoPhase", "setup"));
  const [permissionDialog, setPermissionDialog] = useState(atlasInitial("videoPermissionDialog", atlasInitial("videoPhase", "setup") === "setup"));
  const [mic, setMic] = useState(atlasInitial("videoMic", true)), [camera, setCamera] = useState(atlasInitial("videoCamera", true));
  const [seconds, setSeconds] = useState(0), [outcome, setOutcome] = useState(atlasInitial("videoOutcome", ""));
  const signalSeen = useRef(a.communicationSignal?.token), startedAt = useRef(0), logged = useRef(false);
  const latest = useRef({ a, phase, seconds });
  latest.current = { a, phase, seconds };
  const allowed = friendship(a.store, id) === "friends";
  const record = (reason: string, duration: number) => {
    if (logged.current) return;
    logged.current = true;
    a.update((s) => appendDirectMessage(s, id, { id: crypto.randomUUID(), from: "self", kind: "call", text: `${reason}${duration ? ` · ${callDuration(duration)}` : ""}`, time: Date.now() }));
  };
  const finish = (reason: string) => {
    record(reason, seconds);
    setOutcome(reason);
    setPhase("ended");
  };
  const start = () => {
    if (!allowed) return;
    a.stopTalk();
    if (a.activeId) a.pause(true);
    logged.current = false;
    setSeconds(0);
    setOutcome("");
    setPhase("ringing");
  };
  useEffect(() => {
    if (atlasCase || phase !== "ringing") return;
    const timer = setTimeout(() => finish("No answer"), 45000);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (atlasCase || phase !== "connected") return;
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    const signal = a.communicationSignal;
    if (!signal || signalSeen.current === signal.token) return;
    signalSeen.current = signal.token;
    if (flow.current.id !== `video-${id}` || !allowed) return;
    if (phase === "ringing") {
      if (signal.action === "answer") { startedAt.current = Date.now(); setPhase("connected"); }
      if (signal.action === "decline") finish("Call declined");
      if (signal.action === "no-answer") finish("No answer");
    }
    if ((phase === "ringing" || phase === "connected") && signal.action === "disconnect") finish("Connection lost");
    if (phase === "connected" && signal.action === "remote-end") finish("Call ended");
  }, [a.communicationSignal, phase, allowed, flow.current.id]);
  useEffect(() => {
    if (!allowed && (phase === "ringing" || phase === "connected")) { setPhase("ended"); setOutcome("Call unavailable"); }
  }, [allowed, phase]);
  useEffect(() => () => {
    const current = latest.current;
    if (!logged.current && (current.phase === "ringing" || current.phase === "connected")) {
      logged.current = true;
      current.a.update((s) => appendDirectMessage(s, id, { id: crypto.randomUUID(), from: "self", kind: "call", text: current.phase === "ringing" ? "Call cancelled" : `Call ended · ${callDuration(current.seconds)}`, time: Date.now() }));
    }
  }, [id]);
  if (!allowed) return <Page><div className="chat-unavailable"><Prohibit size={40} /><SingleLineHeading>Friends only.</SingleLineHeading><p>You need to be friends to start a video call.</p><Primary onClick={() => flow.pop()}>Back</Primary></div></Page>;
  if (phase === "connected") return <section className="video-connected-fullscreen" aria-label={`Video call with ${people[id].name}`}>
    <Portrait id={id} />
    <div className="video-fullscreen-shade" aria-hidden="true" />
    <div className="video-self-tile">
      {camera ? <Avatar id="jamie" size={85} /> : <VideoCameraSlash size={32} />}
      <span>You{!mic ? " · Muted" : ""}</span>
    </div>
    <div className="video-connected-topbar">
      <div className="video-connected-heading">
        <Avatar id={id} size={36} />
        <div className="video-connected-details">
          <SingleLineHeading>{people[id].name}</SingleLineHeading>
          <span className="video-connected-time"><Dot />{callDuration(seconds)}<span className="video-connected-preview">Preview</span></span>
        </div>
      </div>
      <button className="video-report-button" aria-label={`Report ${people[id].name}`} onClick={() => flow.push(reportScreen(people[id].name))}><Flag size={22} /></button>
    </div>
    <div className="video-connected-bottom">
      <div className="video-call-controls">
        <button aria-label={mic ? "Mute microphone" : "Unmute microphone"} aria-pressed={!mic} onClick={() => setMic(!mic)}>{mic ? <Microphone size={27} /> : <MicrophoneSlash size={27} />}</button>
        <button className="hangup-control" aria-label="End call" onClick={() => finish("Call ended")}><PhoneDisconnect size={29} weight="fill" /></button>
        <button aria-label={camera ? "Turn camera off" : "Turn camera on"} aria-pressed={!camera} onClick={() => setCamera(!camera)}>{camera ? <VideoCamera size={27} /> : <VideoCameraSlash size={27} />}</button>
      </div>
      {a.activeId && <p className="call-channel-note">Channel listening is paused.</p>}
    </div>
  </section>;
  return <Dialog.Root open={permissionDialog} onOpenChange={(open) => {
    if (open) keyboard.hide();
    setPermissionDialog(open);
    if (!open && phase === "setup") {
      if (flow.previous) flow.pop();
      else flow.replace(directChatScreen(id));
    }
  }}>
  <Page className={`video-call-page video-${phase}`}>
    <div className="video-preview-tag"><VideoCamera size={16} />Video preview · no live camera</div>
    {phase === "ended" ? <div className="video-end-card">
      <Avatar id={id} size={102} />
      <span className="call-end-symbol"><PhoneDisconnect size={28} weight="fill" /></span>
      <SingleLineHeading>{outcome}</SingleLineHeading>
      <p>{seconds ? `${people[id].name} · ${callDuration(seconds)}` : `${people[id].name} isn’t on the call.`}</p>
      <Primary onClick={start}><VideoCamera size={22} weight="fill" />Call again</Primary>
      <button className="outline-button full-width" onClick={() => flow.previous?.id === `direct-${id}` ? flow.pop() : flow.replace(directChatScreen(id))}><ChatCircleDots size={22} />Message {people[id].name}</button>
      <button className="text-button full-width" onClick={() => flow.pop()}>Done</button>
    </div> : <>
      <div className={`video-stage ${phase === "ringing" ? "is-ringing" : ""}`}>
        <Portrait id={id} />
        <div className="video-stage-shade" />
        <div className="video-stage-top"><span><Dot />{phase === "ringing" ? "Calling…" : "Video call"}</span><LockKey size={19} /></div>
        <div className="call-ring-mark"><VideoCamera size={34} weight="fill" /></div>
        <div className="video-person-label"><SingleLineHeading>{people[id].name}</SingleLineHeading><p>{phase === "ringing" ? "Waiting for an answer" : `@${people[id].handle}`}</p></div>
      </div>
      {phase !== "setup" && <>
        <div className="video-call-controls">
          <button aria-label={mic ? "Mute microphone" : "Unmute microphone"} aria-pressed={!mic} onClick={() => setMic(!mic)}>{mic ? <Microphone size={27} /> : <MicrophoneSlash size={27} />}</button>
          <button className="hangup-control" aria-label={phase === "ringing" ? "Cancel call" : "End call"} onClick={() => finish(phase === "ringing" ? "Call cancelled" : "Call ended")}><PhoneDisconnect size={29} weight="fill" /></button>
          <button aria-label={camera ? "Turn camera off" : "Turn camera on"} aria-pressed={!camera} onClick={() => setCamera(!camera)}>{camera ? <VideoCamera size={27} /> : <VideoCameraSlash size={27} />}</button>
        </div>
        {a.activeId && <p className="call-channel-note">Channel listening is paused.</p>}
      </>}
    </>}
  </Page>
    <Dialog.Portal container={screenRef.current ?? undefined}>
      <Dialog.Overlay className="sheet-overlay" />
      <Dialog.Content className="video-permission-dialog">
        <Dialog.Close asChild><button type="button" className="modal-close" aria-label="Close"><X size={22} /></button></Dialog.Close>
        <div className="video-permission-icons" aria-hidden="true"><span className="permission-camera"><VideoCamera size={38} /></span><span className="permission-mic"><Microphone size={34} /></span></div>
        <div className="video-permission-copy">
          <Dialog.Title>Camera &amp; microphone</Dialog.Title>
          <Dialog.Description>See your friends. Let them hear you.</Dialog.Description>
        </div>
        <div className="video-permission-actions">
          <button type="button" className="primary-button" onClick={() => { setPermissionDialog(false); start(); }}>Allow</button>
          <Dialog.Close asChild>
            <button type="button" className="permission-later">Not now</button>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function friendSafetyScreen(id: PersonId) {
  return screen(`friend-safety-${id}`, "Privacy & safety", () => (
    <FriendSafety id={id} />
  ));
}
function FriendSafety({ id }: { id: PersonId }) {
  const a = useApp(),
    flow = useFlow();
  const [block, setBlock] = useState(atlasInitial("safetyBlock", false));
  const blocked = a.store.preferences.blocked.includes(id);
  return (
    <Page>
      <div className="page-intro">
        <Avatar id={id} size={80} />
        <SingleLineHeading>
          Your circle.
          {" "}
          Your comfort.
        </SingleLineHeading>
        <p>Choose how you connect with {people[id].name}.</p>
      </div>
      <div className="settings-group">
        <ToggleRow
          icon={<SpeakerSlash size={22} />}
          title={`Mute ${people[id].name}`}
          detail="Keep the connection, turn their audio off."
          value={a.store.preferences.muted.includes(id)}
          onChange={(v) =>
            a.update((s) => ({
              ...s,
              preferences: {
                ...s.preferences,
                muted: v
                  ? [...new Set([...s.preferences.muted, id])]
                  : s.preferences.muted.filter((x) => x !== id),
              },
            }))
          }
        />
        <SettingRow
          icon={<ShieldCheck size={22} />}
          title={blocked ? "Unblock this person" : "Block this person"}
          navigation={!blocked}
          actionLabel={blocked ? "Unblock" : undefined}
          onClick={() =>
            blocked ? a.friendAction(id, "unblock") : setBlock(true)
          }
        />
        <SettingRow
          icon={<Question size={22} />}
          title="Report a concern"
          onClick={() => flow.push(reportScreen(people[id].name))}
        />
      </div>
      <p className="fine-print">
        Blocking removes this friendship and pending requests in this preview.
        Unblocking won’t add them back.
      </p>
      <BottomSheet
        open={block}
        onOpenChange={setBlock}
        title={`Block ${people[id].name}?`}
        description="Remove them from your circle, cancel requests and hide their audio. Shared channels stay in your list."
        snap={0.4}
      >
        <div className="sheet-actions">
          <Primary
            className="danger-button"
            onClick={() => {
              a.stopTalk();
              a.friendAction(id, "block");
              setBlock(false);
              a.notify(`${people[id].name} blocked.`);
            }}
          >
            Block {people[id].name}
          </Primary>
          <button
            className="outline-button full-width"
            onClick={() => setBlock(false)}
          >
            Cancel
          </button>
        </div>
      </BottomSheet>
    </Page>
  );
}
function pref(a: AppValue, key: keyof Preferences, value: boolean) {
  a.update((s) => ({ ...s, preferences: { ...s.preferences, [key]: value } }));
}
function audioScreen() {
  return screen("audio", "Sound & feel", () => <AudioSettings />);
}
function AudioSettings() {
  const a = useApp(),
    flow = useFlow();
  return (
    <Page>
      <div className="page-intro">
        <div className="page-symbol">
          <SpeakerHigh size={34} />
        </div>
        <SingleLineHeading>Sound like you.</SingleLineHeading>
      </div>
      <div className="settings-group">
        <SettingRow navigation
          icon={<SlidersHorizontal size={23} />}
          title="Color theme"
          detail={
            themes.find((t) => t.id === a.store.preferences.theme)?.name ||
            "Lavender"
          }
          onClick={() => flow.push(themeScreen())}
        />
      </div>
      <div className="settings-group">
        <ToggleRow
          icon={<Bell size={23} />}
          title="Talk tones"
          detail="A soft cue when your turn starts and ends."
          value={a.store.preferences.chimes}
          onChange={(v) => pref(a, "chimes", v)}
        />
        <ToggleRow
          icon={<Waveform size={23} />}
          title="Haptic feedback"
          detail="A little tap when your mic is ready."
          value={a.store.preferences.haptics}
          onChange={(v) => pref(a, "haptics", v)}
        />
      </div>
      <div className="settings-group">
        <ToggleRow
          icon={<Bell size={23} />}
          title="Friend reminders"
          detail="Let your people know you’d like to talk."
          value={a.store.preferences.notify}
          onChange={(v) => pref(a, "notify", v)}
        />
      </div>
      <div className="quiet-note">
        <Microphone size={22} />
        <p>
          Your mic is only active while you hold the talk button. Let go and it
          stops.
        </p>
      </div>
    </Page>
  );
}
function privacyScreen() {
  return screen("privacy", "Privacy & quiet time", () => <Privacy />);
}
function Privacy() {
  const a = useApp();
  return (
    <Page>
      <div className="page-intro">
        <div className="page-symbol">
          <Moon size={34} />
        </div>
        <SingleLineHeading>Space is good, too.</SingleLineHeading>
      </div>
      <div className="settings-group">
        <ToggleRow
          icon={<Moon size={23} />}
          title="Quiet mode"
          detail="Join channels with listening paused."
          value={a.store.preferences.dnd}
          onChange={(v) => {
            pref(a, "dnd", v);
            if (v) a.pause(true);
          }}
        />
      </div>
      <div className="private-note">
        <LockKey size={25} weight="fill" />
        <div>
          <strong>Private from the start.</strong>
          <p>
            Channels are invite-only. Live conversations have no replay history.
          </p>
        </div>
      </div>
      <div className="section-heading">
        <h3>Blocked people</h3>
        <span>{a.store.preferences.blocked.length}</span>
      </div>
      {a.store.preferences.blocked.length ? (
        <div className="settings-group">
          {a.store.preferences.blocked.map((id) => (
            <div className="person-row" key={id}>
              <Avatar id={id} />
              <strong>{people[id].name}</strong>
              <button
                className="small-edit"
                onClick={() => {
                  a.friendAction(id, "unblock");
                  a.notify(`${people[id].name} unblocked.`);
                }}
              >
                Unblock
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted-text">
          No blocked people. Your circle is looking good.
        </p>
      )}
    </Page>
  );
}
function helpScreen() {
  return screen("help", "A little help", () => <Help />);
}
function Help() {
  const items = [
    [
      "How do I talk?",
      "Join a channel, wait until the mic is ready, then hold the yellow button. Release it when you’re finished. Each turn can be up to 30 seconds.",
    ],
    [
      "Can everyone talk at once?",
      "One person talks at a time. While a friend is talking, your button becomes a listening button. Hold it again once they finish.",
    ],
    [
      "Who can hear me?",
      "Only friends who are currently listening in your channel. The channel shows who is here before you speak.",
    ],
    [
      "What if I need some quiet?",
      "Tap Pause listening to stop incoming audio. You can stay in the channel and resume whenever you’re ready.",
    ],
    [
      "Are conversations saved?",
      "This product is designed for live moments, with no replay history. This prototype does not capture or transmit microphone audio.",
    ],
    [
      "How do I invite a friend?",
      "Open a channel and tap the person-plus button. Copy its invite code or link and share it with someone you know.",
    ],
  ];
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>Get in tune.</SingleLineHeading>
      </div>
      <div className="help-list">
        {items.map(([q, answer]) => (
          <details key={q} open={atlasInitial("helpExpanded", false) || undefined}>
            <summary>
              {q}
              <Plus size={18} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </Page>
  );
}
function aboutScreen() {
  return screen("about", "About Bemi", () => (
    <Page className="about-page">
      <div className="about-brand">
        <div className="about-app-logo" role="img" aria-label="Bemi app logo"><Radio size={64} weight="fill" /></div>
        <h1 className="about-app-name">Bemi</h1>
        <div className="about-description-card">
          <p>Bemi is a walkie-talkie app that brings your friends closer. Create a private channel, invite your people, and hold to talk whenever you have something to share.</p>
          <p>Keep the conversation going with direct messages, photos, voice messages, and video calls. Explore public channels and live streams, or add a playful touch with voice effects and sound stickers.</p>
          <p>Choose when to listen, manage your channels, and mute, block, or report when needed. Your people, on your frequency.</p>
        </div>
      </div>
    </Page>
  ));
}
function SheetHeaderClose({ onClose }: { onClose: () => void }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [header, setHeader] = useState<Element | null>(null);
  useEffect(() => {
    setHeader(anchor.current?.closest('.bottom-sheet')?.querySelector('.sheet-header') ?? null);
  }, []);
  return <><span ref={anchor} hidden />{header && createPortal(<button type="button" className="modal-close sheet-header-close" aria-label="Close" onClick={onClose}><X size={22} /></button>, header)}</>;
}

function BottomSheet({ children, ...props }: Parameters<typeof MobileBottomSheet>[0]) {
  return <MobileBottomSheet {...props}>
    <SheetHeaderClose onClose={() => props.onOpenChange(false)} />
    {children}
  </MobileBottomSheet>;
}

function SingleLineHeading({ level = 1, children, style, ...props }: HTMLAttributes<HTMLHeadingElement> & { level?: 1 | 2 }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const heading = ref.current;
    if (!heading) return;
    let disposed = false;
    let lastWidth = -1;
    const fit = () => {
      if (disposed || !heading.isConnected || heading.clientWidth === 0) return;
      heading.style.removeProperty("font-size");
      const computed = getComputedStyle(heading);
      let size = parseFloat(computed.fontSize);
      const available = heading.clientWidth;
      // Keep the CSS title size whenever it fits; reduce only overflowing text.
      for (let pass = 0; pass < 4 && heading.scrollWidth > available; pass++) {
        size = Math.floor(size * available / heading.scrollWidth * 100) / 100;
        heading.style.fontSize = `${size}px`;
      }
      lastWidth = heading.clientWidth;
    };
    const observer = new ResizeObserver(() => {
      if (heading.clientWidth !== lastWidth) fit();
    });
    observer.observe(heading);
    fit();
    void document.fonts.ready.then(fit);
    return () => { disposed = true; observer.disconnect(); };
  }, [children]);
  const Tag = level === 2 ? "h2" : "h1";
  return <Tag {...props} ref={ref} style={{ ...style, whiteSpace: "nowrap", maxWidth: "100%", minWidth: 0 }}>{children}</Tag>;
}

function welcomeScreen() {
  return {
    id: "welcome",
    render: () => (
      <>
        <Welcome />
        <PreviewControls />
      </>
    ),
  } as FlowScreen;
}
function Welcome() {
  const flow = useFlow();
  const [agreed, setAgreed] = useState(atlasInitial("agreed", false));
  return (
    <MobileScroll className="tuned-scroll">
      <main className="welcome-content">
        <span className="wordmark">Bemi</span>
        <img className="welcome-channel-art" src="/images/welcome-channel.svg" alt="A walkie-talkie surrounded by friends on a shared voice channel" draggable={false} />
        <SingleLineHeading>
          Your friends.
          {" "}
          Just a press away.
        </SingleLineHeading>
        <div className="auth-methods">
          <Primary className="apple-login-button" disabled={!agreed} onClick={() => flow.push(appleLoginScreen())}>
            <AppleLogo size={23} weight="fill" /> Continue with Apple
          </Primary>
          <Primary disabled={!agreed} onClick={() => flow.push(emailAuthScreen("login", agreed))}>
            <EnvelopeSimple size={23} /> Email login
          </Primary>
        </div>
        <AuthConsent agreed={agreed} onChange={setAgreed} />
        <button
          className="text-button welcome-signup"
          onClick={() => flow.push(authScreen("signup"))}
        >
          Sign up
        </button>
      </main>
    </MobileScroll>
  );
}
function setupScreen() {
  return screen("setup", "Your profile", () => <Setup />);
}
function Setup() {
  const a = useApp(),
    flow = useFlow();
  const [name, setName] = useState(atlasInitial("setupName", ""));
  useEffect(() => {
    if (!atlasInitial("setupPhoto", false)) return;
    let cancelled = false;
    // The ready review state uses the same decoding/cropping path as a chosen file.
    void fetch(people.jamie.image)
      .then(response => { if (!response.ok) throw new Error("Photo unavailable"); return response.blob(); })
      .then(blob => readProfilePhoto(new File([blob], "profile.jpg", { type: "image/jpeg" })))
      .then(avatarDataUrl => {
        if (!cancelled) a.update(s => s.avatarDataUrl ? s : { ...s, avatarDataUrl });
      })
      .catch(() => { /* Keep the upload control usable if the review asset cannot load. */ });
    return () => { cancelled = true; };
  }, []);
  return (
    <Page className="setup-page">
      <div className="setup-intro">
        <ProfilePhotoPicker />
        <SingleLineHeading>What should we{" "}call you?</SingleLineHeading>
        <p>A familiar name helps your friends find you.</p>
      </div>
      <form
        className="setup-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!validName(name)) return;
          a.update((s) => ({
            ...s,
            name: name.trim(),
            onboarding: "microphone",
          }));
          flow.replace(permissionScreen("microphone", true));
        }}
      >
        <Field
          label="Your name"
          value={name}
          onChange={setName}
          placeholder="Enter your name"
          autoCapitalize="words"
          caption={`${name.length}/26`}
        />
        <p className="setup-name-hint">Use 2–26 characters. You can change it later.</p>
        <Primary type="submit" disabled={!validName(name)}>
          Continue
        </Primary>
      </form>
    </Page>
  );
}
function PreviewControls() {
  const a = useApp(),
    flow = useFlow();
  const [expanded, setExpanded] = useState(false);
  const active = a.store.channels.find((c) => c.id === a.activeId),
    isRoom = flow.current.id.startsWith("room-");
  const currentElement = useRef<HTMLSpanElement>(null);
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    setOwner(!!currentElement.current?.closest('[data-flow-current="true"]'));
  }, [flow.current.key]);
  return (
    <>
      <span ref={currentElement} hidden />
      {owner && !atlasCase &&
        createPortal(
          <aside className={`preview-tools ${expanded ? "expanded" : ""}`}>
            <div className="preview-brand">
              Bemi<span>PRODUCT PREVIEW</span>
            </div>
            <SingleLineHeading level={2}>
              Your people.
              {" "}
              One frequency.
            </SingleLineHeading>
            <p className="preview-description">
              A private walkie-talkie for the small moments that bring friends
              closer.
            </p>
            <div className="preview-badge">
              <span />
              English · iPhone experience
            </div>
            <a className="text-button" href="?view=atlas">All screens & states · flat overview ↗</a>
              <div className="preview-rule" />
            <p className="preview-note">
              Explore the complete flow. Friends and voice states are simulated;
              no microphone audio is recorded or sent.
            </p>
            <button
              className="preview-expand"
              onClick={() => setExpanded((v) => !v)}
            >
              <SlidersHorizontal size={18} />
              Explore the prototype
              <CaretRight className={expanded ? "rotated" : ""} size={16} />
            </button>
            <div className="preview-extra">
              {isRoom && a.newUserPreview && <>
                <span className="preview-label">VOICE EFFECTS</span>
                <button onClick={() => a.update((s) => ({ ...s, voiceEffects: { current: "original", passes: {} } }))}>Expire voice effects</button>
                <button onClick={() => a.update((s) => ({ ...s, wallet: { balance: 0, history: [{ id: crypto.randomUUID(), label: "Balance adjustment", amount: -coinWallet(s).balance, time: Date.now() }, ...coinWallet(s).history].slice(0, 100) } }))}>Set balance to 0</button>
              </>}
              {(flow.current.id.startsWith("direct-") || flow.current.id.startsWith("video-")) && <>
                <span className="preview-label">PRIVATE CHAT & VIDEO</span>
                <p className="preview-note">Messages and calls are local previews. Photos stand in for video; no camera or microphone is used.</p>
                {flow.current.id.startsWith("direct-") ?
                  <button onClick={() => a.simulateCommunication("reply")}>Simulate friend reply</button> : <>
                    <button onClick={() => a.simulateCommunication("answer")}>Friend answers</button>
                    <button onClick={() => a.simulateCommunication("decline")}>Friend declines</button>
                    <button onClick={() => a.simulateCommunication("no-answer")}>No answer</button>
                    <button onClick={() => a.simulateCommunication("disconnect")}>Connection lost</button>
                    <button onClick={() => a.simulateCommunication("remote-end")}>Friend ends call</button>
                  </>}
              </>}
              <button
                onClick={() => {
                  a.previewNewUser(true);
                }}
              >
                <HandWaving size={18} />
                First-time experience
              </button>
              <button
                onClick={() => {
                  a.exitNewUserPreview();
                }}
              >
                <Radio size={18} />
                My channels
              </button>
              <button onClick={() => a.previewNewUser()}>
                <Radio size={18} />
                New user · no channels
              </button>
              <button onClick={a.previewGroup}>
                <UsersThree size={18} />
                Group channel · 5 online
              </button>
              {a.newUserPreview && (
                <p className="preview-note">
                  Preview sandbox. Creating or joining here won’t change your
                  saved channels. Choose My channels to return.
                </p>
              )}
              <button onClick={() => flow.push(mainScreen("public"))}>
                <Radio size={18} />
                Public channels · 70–74
              </button>
              <button onClick={() => flow.push(themeScreen())}>
                <SlidersHorizontal size={18} />
                Color theme
              </button>
              <button onClick={() => flow.push(createScreen())}>
                <Plus size={18} />
                Create channel
              </button>
              <button onClick={() => flow.push(joinScreen("CREW42"))}>
                <Ticket size={18} />
                Try an invite code
              </button>
              <button onClick={() => flow.push(friendsScreen())}>
                <UsersThree size={18} />
                Friends & requests
              </button>
              <button onClick={() => location.assign("?preview=friends")}>
                <UserPlus size={18} />
                Suggestions & requests · sample data
              </button>
              <button onClick={() => flow.push(findFriendsScreen())}>
                <MagnifyingGlass size={18} />
                Find friends
              </button>
              {a.store.signedIn && (
                <>
                  <span className="preview-label">
                    FRIEND REQUEST SIMULATION
                  </span>
                  {(["mia", "alex", "leo", "noah", "zoe"] as PersonId[]).map(
                    (id) => {
                      const status = friendship(a.store, id);
                      return (
                        <button
                          key={id}
                          disabled={
                            status === "friends" ||
                            status === "blocked" ||
                            status === "incoming"
                          }
                          onClick={() => {
                            a.friendAction(
                              id,
                              status === "outgoing" ? "peer-accept" : "receive",
                            );
                            a.notify(
                              status === "outgoing"
                                ? `${people[id].name} accepted · simulated.`
                                : `Request from ${people[id].name} · simulated.`,
                            );
                            if (status !== "outgoing")
                              flow.push(friendsScreen("requests"));
                          }}
                        >
                          <UserPlus size={18} />
                          {status === "outgoing"
                            ? `${people[id].name} accepts your request`
                            : status === "friends"
                              ? `${people[id].name} is your friend`
                              : status === "incoming"
                                ? `${people[id].name} request is waiting`
                                : status === "blocked"
                                  ? `${people[id].name} is blocked`
                                  : `Receive request from ${people[id].name}`}
                        </button>
                      );
                    },
                  )}
                </>
              )}
              <button onClick={() => flow.push(profileScreen())}>
                <GearSix size={18} />
                Profile & settings
              </button>
              <button onClick={() => flow.push(authScreen("login"))}>
                <LockKey size={18} />
                Log in & recovery
              </button>
              <button onClick={() => flow.push(permissionsScreen())}>
                <Microphone size={18} />
                Permission flows
              </button>
              <button onClick={() => flow.push(pageIndexScreen())}>
                <Info size={18} />
                All screens
              </button>
              <p className="preview-note">
                Account flows use code 123456. No emails or reports are
                sent; permissions are simulated.
              </p>
              {active && (
                <>
                  <a className="text-button" href="?view=atlas">All screens & states · flat overview ↗</a>
              <div className="preview-rule" />
                  <span className="preview-label">CHANNEL STATES</span>
                  <button
                    disabled={
                      !isRoom ||
                      a.paused ||
                      a.talking ||
                      !!a.speaker ||
                      a.connection !== "connected"
                    }
                    onClick={() => a.simulateFriend()}
                  >
                    <Waveform size={18} />
                    Friend speaks for 5 seconds
                  </button>
                  {active.listening.length > 2 && (
                    <button
                      disabled={
                        !isRoom ||
                        a.paused ||
                        a.talking ||
                        !!a.speaker ||
                        a.connection !== "connected"
                      }
                      onClick={() => a.simulateFriend(active.listening.at(-1))}
                    >
                      <Waveform size={18} />
                      {people[active.listening.at(-1)!].name} speaks for 5
                      seconds
                    </button>
                  )}
                  <button
                    onClick={() =>
                      a.setConnection(
                        a.connection === "offline" ? "connected" : "offline",
                      )
                    }
                  >
                    <WifiSlash size={18} />
                    {a.connection === "offline"
                      ? "Restore connection"
                      : "Lose connection"}
                  </button>
                  <button onClick={() => a.setMicrophone(!a.microphone)}>
                    <MicrophoneSlash size={18} />
                    {a.microphone
                      ? "Microphone unavailable"
                      : "Restore microphone"}
                  </button>
                </>
              )}
              <a className="text-button" href="?view=atlas">All screens & states · flat overview ↗</a>
              <div className="preview-rule" />
              <button
                onClick={() => {
                  a.reset();
                  a.goHome();
                }}
              >
                <ArrowClockwise size={18} />
                Load sample channels
              </button>
            </div>
            <span className="preview-footnote">
              Built for a little less far apart.
            </span>
          </aside>,
          document.body,
        )}
    </>
  );
}
export default function Prototype() {
  if (isAtlas) return createPortal(<AtlasOverview />, document.body);
  return (
    <IconContext.Provider value={{ weight: "bold" }}>
      <PrototypeProvider>
        <FlowRoot />
        {atlasCase && <AtlasFrameReporter />}
      </PrototypeProvider>
    </IconContext.Provider>
  );
}
const themes = [
  { id: "lavender", name: "Lavender", color: "#bd88ff" },
  { id: "peach", name: "Peach", color: "#ffaf94" },
  { id: "mint", name: "Mint", color: "#a3dfbc" },
  { id: "blue", name: "Sky", color: "#a6c9ff" },
  { id: "pink", name: "Rose", color: "#f4b1d7" },
] as const;
function ThemeSurface({ children }: { children: ReactNode }) {
  const a = useApp();
  const color =
    themes.find((t) => t.id === a.store.preferences.theme)?.color ||
    themes[0].color;
  return (
    <div
      className="tuned-app"
      style={
        {
          "--purple":
            themes.find((t) => t.id === a.store.preferences.theme)?.color ||
            themes[0].color,
        } as CSSProperties
      }
    >
      <style>{`.bottom-sheet, .video-permission-dialog { --purple: ${color}; background: color-mix(in srgb, ${color} 65%, white); }`}</style>
      {children}
    </div>
  );
}
function FlowRoot() {
  const a = useApp();
  const code = new URLSearchParams(location.search).get("invite");
  return (
    <FlowStack
      key={a.navEpoch}
      initial={
        atlasCase ? atlasRoute(a.store) : a.rootWelcome
          ? welcomeScreen()
          : a.navEpoch === 0 && code
            ? joinScreen(code)
            : !a.store.signedIn || a.store.onboarding === "welcome"
              ? welcomeScreen()
              : a.store.onboarding === "profile"
                ? setupScreen()
                : a.store.onboarding === "microphone"
                  ? permissionScreen("microphone", true)
                  : a.store.onboarding === "notifications"
                    ? permissionScreen("notifications", true)
                    : a.store.pendingInvite
                      ? joinScreen(a.store.pendingInvite)
                      : a.navEpoch === 0 &&
                          new URLSearchParams(location.search).get(
                            "preview",
                          ) === "public"
                        ? mainScreen("public")
                        : a.navEpoch === 0 && new URLSearchParams(location.search).get("preview") === "chat"
                          ? directChatScreen("mia")
                          : a.navEpoch === 0 && new URLSearchParams(location.search).get("preview") === "friends"
                            ? mainScreen("friends", "suggestions")
                            : a.navEpoch === 0 && new URLSearchParams(location.search).get("preview") === "wallet"
                              ? coinsScreen()
                              : homeScreen
      }
    />
  );
}
function PrototypeProvider({ children }: { children: ReactNode }) {
  const [navEpoch, setNavEpoch] = useState(0);
  const [communicationSignal, setCommunicationSignal] = useState<AppValue["communicationSignal"]>(null);
  const [rootWelcome, setRootWelcome] = useState(false);
  const goWelcome = () => {
    keyboard.hide();
    setRootWelcome(true);
    setNavEpoch((n) => n + 1);
  };
  const keyboard = useKeyboard();
  const goHome = () => {
    setRootWelcome(false);
    keyboard.hide();
    setNavEpoch((n) => n + 1);
  };
  const [savedStore, setSavedStore] = useState<Store>(() =>
    atlasCase ? initialStore() : restoreStore(localStorage.getItem(STORAGE_KEY)),
  );
  const [newUserPreview, setNewUserPreview] = useState(() =>
    !!atlasCase || ["new-user", "onboarding", "group", "public", "chat", "friends", "wallet"].includes(
      new URLSearchParams(location.search).get("preview") || "",
    ),
  );
  const [newUserStore, setNewUserStore] = useState<Store>(() =>
    atlasCase ? makeAtlasStore() : ["group", "chat", "wallet"].includes(new URLSearchParams(location.search).get("preview") || "")
      ? groupDemoStore()
      : new URLSearchParams(location.search).get("preview") === "friends"
        ? friendsDemoStore()
      : new URLSearchParams(location.search).get("preview") === "public"
        ? sampleStore()
        : {
            ...initialStore(),
            ...(new URLSearchParams(location.search).get("preview") ===
            "new-user"
              ? { onboarding: "ready" as const, signedIn: true }
              : {}),
          },
  );
  const previewAccounts = useRef<Record<string, Store>>({});
  const store = newUserPreview ? newUserStore : savedStore;
  const setStore = newUserPreview ? setNewUserStore : setSavedStore;
  useEffect(() => {
    const current = store.voiceEffects?.current;
    if (!current || current === "original") return;
    const checkExpiry = () => setStore((s) => expireVoiceEffect(s, Date.now()));
    const remaining = (store.voiceEffects?.passes[current] || 0) - Date.now();
    if (remaining <= 0) { checkExpiry(); return; }
    const timeout = setTimeout(checkExpiry, Math.min(remaining + 10, 2147483647));
    document.addEventListener("visibilitychange", checkExpiry);
    return () => { clearTimeout(timeout); document.removeEventListener("visibilitychange", checkExpiry); };
  }, [store.voiceEffects, setStore]);
  const previewNewUser = (fromStart = false) => {
    leave();
    previewAccounts.current = {};
    setNewUserStore({
      ...initialStore(),
      ...(fromStart ? {} : { onboarding: "ready" as const, signedIn: true }),
    });
    setNewUserPreview(true);
    goHome();
  };
  const exitNewUserPreview = () => {
    leave();
    setNewUserPreview(false);
    goHome();
  };
  const previewGroup = () => {
    leave();
    previewAccounts.current = {};
    setNewUserStore(groupDemoStore());
    setNewUserPreview(true);
    goHome();
  };
  const [activeId, setActiveId] = useState<string | null>(atlasInitial("activeId", null)),
    [paused, setPaused] = useState(atlasInitial("paused", false)),
    [connection, setConnection] = useState<Connection>(atlasInitial("connection", "connected")),
    [microphone, setMicrophoneState] = useState(store.microphoneAllowed),
    [speaker, setSpeaker] = useState<PersonId | null>(atlasInitial("speaker", null)),
    [talking, setTalking] = useState(atlasInitial("talking", false)),
    [acquiring, setAcquiring] = useState(atlasInitial("acquiring", false)),
    [seconds, setSeconds] = useState(atlasInitial("talkSeconds", 0)),
    [toast, setToast] = useState("");
  const acquireRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    connectRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    friendRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    held = useRef(false);
  const { bottomInset } = useKeyboardInsets();
  const setMicrophone = (allowed: boolean) => {
    setMicrophoneState(allowed);
    setStore((s) => ({ ...s, microphoneAllowed: allowed }));
  };
  useEffect(
    () => setMicrophoneState(store.microphoneAllowed),
    [store.microphoneAllowed],
  );
  const friendAction = (id: PersonId, action: FriendAction) =>
    setStore((s) => changeFriend(s, id, action));
  const forgetAccount = () => {
    if (!store.accountEmail) return;
    if (newUserPreview) {
      delete previewAccounts.current[store.accountEmail];
      return;
    }
    try {
      const accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
      delete accounts[store.accountEmail];
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {}
  };
  const authenticate = (email: string, mode: AuthMode | "apple"): string | null => {
    let accounts: Record<string, Store> = previewAccounts.current;
    if (!newUserPreview) {
      try {
        accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
      } catch {
        accounts = {};
      }
    }
    const existing =
      store.accountEmail === email
        ? store
        : accounts?.[email]
          ? restoreStore(JSON.stringify(accounts[email]))
          : null;
    if (!existing && mode !== "signup" && mode !== "apple")
      return "No profile with this email is saved in this browser. Create an account to get started.";
    if (existing?.onboarding === "ready" && mode === "signup")
      return "This email already has a profile here. Log in to return to your people.";
    const previous = existing || initialStore();
    leave();
    setStore({
      ...previous,
      accountEmail: email,
      signedIn: true,
      onboarding:
        previous.onboarding === "welcome" ? "profile" : previous.onboarding,
      pendingInvite: store.pendingInvite || previous.pendingInvite,
    });
    goHome();
    return null;
  };
  useEffect(() => {
    if (!store.accountEmail) return;
    if (newUserPreview) {
      previewAccounts.current[store.accountEmail] = store;
      return;
    }
    try {
      const accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
      localStorage.setItem(
        ACCOUNTS_KEY,
        JSON.stringify({ ...accounts, [store.accountEmail]: store }),
      );
    } catch {}
  }, [store, newUserPreview]);
  useEffect(() => {
    try {
      if (!atlasCase) localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStore));
    } catch {}
  }, [savedStore]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2700);
    return () => clearTimeout(t);
  }, [toast]);
  const stopTalk = useCallback(() => {
    held.current = false;
    if (acquireRef.current) clearTimeout(acquireRef.current);
    setAcquiring(false);
    setTalking(false);
  }, []);
  useEffect(() => {
    const end = () => { if (!atlasCase) stopTalk(); };
    const hidden = () => {
      if (!atlasCase && document.hidden) stopTalk();
    };
    window.addEventListener("blur", end);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", end);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [stopTalk]);
  useEffect(() => {
    if (atlasCase || !talking) return;
    setSeconds(0);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    const limit = setTimeout(() => {
      stopTalk();
      setToast("30 seconds reached. Hold again to keep talking.");
    }, 30000);
    return () => {
      clearInterval(t);
      clearTimeout(limit);
    };
  }, [talking, stopTalk]);
  useEffect(() => {
    if (connection !== "connected" || paused || !microphone) stopTalk();
  }, [connection, paused, microphone, stopTalk]);
  useEffect(
    () => () => {
      if (acquireRef.current) clearTimeout(acquireRef.current);
      if (connectRef.current) clearTimeout(connectRef.current);
      if (friendRef.current) clearTimeout(friendRef.current);
    },
    [],
  );
  const pause = (v: boolean) => {
    stopTalk();
    setPaused(v);
    setSpeaker(null);
  };
  const reconnect = () => {
    if (connectRef.current) clearTimeout(connectRef.current);
    setConnection("connecting");
    connectRef.current = setTimeout(() => setConnection("connected"), 650);
  };
  const enter = (id: string) => {
    stopTalk();
    setActiveId(id);
    setPaused(store.preferences.dnd);
    setSpeaker(null);
    reconnect();
  };
  const leave = () => {
    stopTalk();
    setActiveId(null);
    setSpeaker(null);
    setPaused(false);
    if (friendRef.current) clearTimeout(friendRef.current);
  };
  const startTalk = () => {
    const channel = store.channels.find((c) => c.id === activeId);
    const gate = talkGate({
      online: connection !== "offline",
      connecting: connection === "connecting",
      paused,
      microphone,
      occupied: !!speaker,
      listeners: channel
        ? listeningMembers(channel, store.preferences.blocked).length
        : 0,
    });
    if (gate || held.current) return;
    held.current = true;
    setAcquiring(true);
    acquireRef.current = setTimeout(() => {
      if (held.current) {
        setAcquiring(false);
        setTalking(true);
        if (store.preferences.haptics) navigator.vibrate?.(25);
      }
    }, 150);
  };
  const simulateFriend = (id?: PersonId) => {
    const channel = store.channels.find((c) => c.id === activeId);
    const online = channel
      ? listeningMembers(channel, store.preferences.blocked)
      : [];
    const friend = id ? (online.includes(id) ? id : undefined) : online[0];
    if (!friend || paused || connection !== "connected" || talking || acquiring)
      return;
    setSpeaker(friend);
    if (friendRef.current) clearTimeout(friendRef.current);
    friendRef.current = setTimeout(() => setSpeaker(null), 5000);
  };
  const reset = () => {
    leave();
    setStore(sampleStore());
    setMicrophone(true);
    setConnection("connected");
    setToast("Reset complete. Welcome back!");
  };
  return (
    <AppContext.Provider
      value={{
        communicationSignal,
        simulateCommunication: (action) => setCommunicationSignal({ token: Date.now(), action }),
        navEpoch,
        newUserPreview,
        previewNewUser,
        previewGroup,
        authenticate,
        forgetAccount,
        friendAction,
        exitNewUserPreview,
        rootWelcome,
        goWelcome,
        goHome,
        store,
        update: setStore,
        notify: setToast,
        activeId,
        enter,
        leave,
        paused,
        pause,
        connection,
        setConnection,
        reconnect,
        microphone,
        setMicrophone,
        speaker,
        simulateFriend,
        talking,
        acquiring,
        seconds,
        startTalk,
        stopTalk,
        reset,
      }}
    >
      <ThemeSurface>
        {children}
        {toast && (
          <div
            className="tuned-toast"
            role="status"
            style={{ bottom: bottomInset + 70 }}
          >
            <CheckCircle weight="fill" size={18} />
            {toast}
          </div>
        )}
      </ThemeSurface>
    </AppContext.Provider>
  );
}
// Per-photo framing in source pixels keeps faces prominent at every card size.
// The original photographs remain unchanged; only the UI viewport is cropped.
const portraitFrames: Record<
  PersonId,
  { size: [number, number]; viewBox: string }
> = {
  mia: { size: [1310, 1583], viewBox: "270 280 780 800" },
  alex: { size: [1280, 1600], viewBox: "130 310 760 800" },
  jamie: { size: [1536, 2048], viewBox: "350 180 980 1180" },
  leo: { size: [2048, 2048], viewBox: "260 100 1440 1600" },
  noah: { size: [900, 1200], viewBox: "150 100 620 740" },
  zoe: { size: [1200, 1500], viewBox: "150 0 900 1050" },
};
function Portrait({ id, label }: { id: PersonId; label?: string }) {
  const frame = portraitFrames[id];
  return (
    <svg
      className="portrait-crop"
      viewBox={frame.viewBox}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label || people[id].name}
      focusable="false"
    >
      <image
        href={people[id].image}
        width={frame.size[0]}
        height={frame.size[1]}
      />
    </svg>
  );
}
async function renderLocalPhoto(file: File, render: (photo: HTMLImageElement) => string): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    return render(photo);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function readProfilePhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG or WebP photo.");
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Choose a photo smaller than 10 MB.");
  return renderLocalPhoto(file, (photo) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 400;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo processing is unavailable.");
    const side = Math.min(photo.naturalWidth, photo.naturalHeight);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 400, 400);
    context.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, 0, 0, 400, 400);
    return canvas.toDataURL("image/jpeg", 0.85);
  });
}
function readChatPhoto(file: File): Promise<string> {
  if ((file.type && !file.type.startsWith("image/")) || file.type === "image/svg+xml")
    throw new Error("Choose a photo from your library.");
  if (file.size > 25 * 1024 * 1024)
    throw new Error("Choose a photo smaller than 25 MB.");
  return renderLocalPhoto(file, (photo) => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Photo processing is unavailable.");
    for (const maxSide of [960, 720, 540, 360]) {
      const scale = Math.min(1, maxSide / Math.max(photo.naturalWidth, photo.naturalHeight));
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      if (dataUrl.length <= CHAT_PHOTO_MAX_LENGTH) return dataUrl;
    }
    throw new Error("This photo is too large to add to the preview.");
  });
}
function ProfilePhotoPicker() {
  const a = useApp();
  const keyboard = useKeyboard();
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const avatarDataUrl = await readProfilePhoto(file);
      if (mounted.current) a.update((s) => ({ ...s, avatarDataUrl }));
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error && !(cause instanceof DOMException)
        ? cause.message : "This photo couldn’t be opened. Choose another image.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  return <div className="profile-photo-picker">
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choosePhoto} aria-label="Choose profile photo" />
    <button type="button" className="profile-photo-upload" disabled={busy} onClick={() => { keyboard.hide(); input.current?.click(); }} aria-label={busy ? "Adding photo" : a.store.avatarDataUrl ? "Change photo" : "Upload photo"}>
      <span className="setup-avatar"><Avatar id="jamie" size={96} placeholder={!a.store.avatarDataUrl} /><span className="profile-photo-badge" aria-hidden="true"><PencilSimple size={17} /></span></span>
    </button>
    {error && <p className="profile-photo-error" role="alert">{error}</p>}
    <span className="sr-only" role="status">{!busy && a.store.avatarDataUrl ? "Profile photo updated" : ""}</span>
  </div>;
}
function Avatar({
  id,
  size = 40,
  className = "",
  onClick,
  placeholder = false,
}: {
  id: PersonId;
  size?: number;
  className?: string;
  onClick?: () => void;
  placeholder?: boolean;
}) {
  const a = useApp();
  const content =
    id === "jamie" && a.store.avatarDataUrl ? (
      <img className="uploaded-avatar" src={a.store.avatarDataUrl} alt="Your profile photo" draggable={false} />
    ) : placeholder ? (
      <span className="avatar-initials" role="img" aria-label="No profile photo">
        <UserCircle size={size * 0.7} aria-hidden="true" />
      </span>
    ) : id === "jamie" && a.store.name !== "Jamie" ? (
      <span className="avatar-initials" aria-label={a.store.name}>
        {a.store.name === "New friend" ? (
          <UserCircle size={size * 0.7} />
        ) : (
          a.store.name.slice(0, 2).toUpperCase()
        )}
      </span>
    ) : (
      <Portrait
        id={id}
        label={id === "jamie" ? a.store.name : people[id].name}
      />
    );
  return onClick ? (
    <button
      type="button"
      className={`avatar ${className}`}
      style={{ width: size, height: size }}
      onClick={onClick}
      aria-label={`Open ${id === "jamie" ? "your" : people[id].name + "'s"} profile`}
    >
      {content}
    </button>
  ) : (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size }}
    >
      {content}
    </span>
  );
}
function Dot({ muted = false }: { muted?: boolean }) {
  return (
    <span
      className={`presence-dot ${muted ? "is-muted" : ""}`}
      aria-hidden="true"
    />
  );
}
// A state indicator, not a microphone amplitude meter.
function VoiceSignal() {
  return (
    <span className="voice-signal" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
function Digits({ value }: { value: number | string }) {
  return (
    <span className="digits" aria-label={`Channel ${value}`}>
      {typeof value === "number" ? String(value).padStart(2, "0") : value}
    </span>
  );
}
function IconButton({
  label,
  children,
  onClick,
  className = "",
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Header({ title, action, showBack = true, className = "" }: { title: string; action?: ReactNode; showBack?: boolean; className?: string }) {
  const flow = useFlow(),
    a = useApp();
  const headerReady = a.store.signedIn && a.store.onboarding === "ready";
  return (
    <div className={`tuned-header ${className}`}>
      {showBack ? <IconButton
        label="Go back"
        onClick={() => {
          if (flow.canGoBack) {
            flow.pop();
            return;
          }
          if (!headerReady) {
            a.goWelcome();
            return;
          }
          a.update((s) => ({ ...s, pendingInvite: undefined }));
          a.goHome();
        }}
      >
        <ArrowLeft size={24} />
      </IconButton> : <span className="header-action" aria-hidden="true" />}
      <SingleLineHeading level={2}>{title}</SingleLineHeading>
      <div className="header-action">{action}</div>
    </div>
  );
}
function Page({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <MobileScroll className={`tuned-scroll ${className}`}>
      <main className="page-content">{children}</main>
    </MobileScroll>
  );
}
function Primary({
  children,
  onClick,
  disabled = false,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      className={`primary-button ${className}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Empty({
  icon,
  headline,
  children,
}: {
  icon: ReactNode;
  headline: string;
  children: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <SingleLineHeading level={2}>{headline}</SingleLineHeading>
      <p>{children}</p>
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength = 26,
  multiline = false,
  error,
  autoCapitalize = "sentences",
  inputMode = "text",
  caption,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
  maxLength?: number;
  multiline?: boolean;
  error?: string;
  autoCapitalize?: string;
  inputMode?: "text" | "email" | "numeric";
  caption?: string | null;
}) {
  const keyboard = useKeyboard();
  const props = {
    value,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    placeholder,
    maxLength,
    onBlur: () => keyboard.hide(),
    "aria-label": label,
    "aria-invalid": !!error,
    autoCapitalize,
    inputMode,
  };
  return (
    <label className="tuned-field">
      <span>{label}</span>
      {multiline ? (
        <KeyboardTextarea {...props} rows={3} />
      ) : (
        <KeyboardInput {...props} />
      )}
      {(error || caption !== null) && (
        <span className={`field-caption ${error ? "error-text" : ""}`}>
          {error || caption || `${value.length}/${maxLength}`}
        </span>
      )}
    </label>
  );
}
function SettingRow({
  icon,
  title,
  detail,
  onClick,
  danger = false,
  navigation = true,
  actionLabel,
}: {
  icon: ReactNode;
  title: string;
  detail?: string;
  onClick: () => void;
  danger?: boolean;
  navigation?: boolean;
  actionLabel?: string;
}) {
  return (
    <button
      className={`setting-row ${danger ? "danger-text" : ""}`}
      onClick={onClick}
    >
      {icon && <span className="setting-icon">{icon}</span>}
      <span className="setting-copy">
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
      {navigation && <CaretRight className="setting-chevron" size={20} aria-hidden="true" />}
      {actionLabel && <span className="setting-action-label" aria-hidden="true">{actionLabel}</span>}
    </button>
  );
}
function ToggleRow({
  icon,
  title,
  detail,
  value,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  detail?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      className="setting-row"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      aria-label={title}
    >
      {icon && <span className="setting-icon">{icon}</span>}
      <span className="setting-copy">
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <span className={`toggle ${value ? "on" : ""}`}>
        <span />
      </span>
    </button>
  );
}
const screen = (
  id: string,
  title: string,
  render: () => ReactNode,
): FlowScreen => ({
  id,
  header: () => <Header title={title} />,
  headerHeight: 56,
  render: () => (
    <>
      {render()}
      <PreviewControls />
    </>
  ),
});
const homeScreen: FlowScreen = {
  id: "home",
  headerHeight: 76,
  header: () => <TabHeader tab="private" />,
  footerHeight: 68,
  footer: () => <HomeFooter />,
  render: () => (
    <>
      <Home />
      <PreviewControls />
    </>
  ),
};
function TabHeader({ tab }: { tab: MainTab }) {
  const a = useApp();
  const titles = { public: "Public", private: "My channels", friends: "Friends", live: "Live" };
  return (
    <div className="tuned-header tab-header">
      <SingleLineHeading>{titles[tab]}</SingleLineHeading>
      <div className="tab-header-actions">
        {tab === "live" && (
          <button className="live-start" onClick={() => a.notify("Going live is coming soon.")}>
            <VideoCamera size={20} weight="fill" /> Go live
          </button>
        )}
        <ThemeButton />
        <SettingsButton />
      </div>
    </div>
  );
}
function ThemeButton() {
  const [open, setOpen] = useState(atlasInitial("themeOpen", false));
  return (
    <>
      <IconButton label="Choose color theme" onClick={() => setOpen(true)}>
        <SlidersHorizontal size={23} />
      </IconButton>
      <BottomSheet open={open} onOpenChange={setOpen} title="Color theme" snap={0.38}>
        <ThemePicker />
        <button className="outline-button full-width" onClick={() => setOpen(false)}>Done</button>
      </BottomSheet>
    </>
  );
}
function SettingsButton() {
  const flow = useFlow();
  return (
    <IconButton label="Settings" onClick={() => flow.push(profileScreen())}>
      <GearSix size={24} />
    </IconButton>
  );
}
type MainTab = "public" | "private" | "friends" | "live";
function mainScreen(tab: MainTab, friendsTab: "friends" | "suggestions" | "requests" = "friends"): FlowScreen {
  if (tab === "private") return homeScreen;
  const base =
    tab === "public"
      ? screen("public", "Public channels", () => <PublicChannels />)
      : tab === "live"
        ? screen("live", "Live", () => <LiveHome />)
        : friendsScreen(friendsTab);
  return {
    ...base,
    headerHeight: 76,
    header: () => <TabHeader tab={tab} />,
    footerHeight: 68,
    footer: () => <MainNavigation selected={tab} />,
  };
}
function MainNavigation({ selected }: { selected: MainTab }) {
  const flow = useFlow(),
    a = useApp();
  const pending = a.store.requests.filter(
    (r) => r.direction === "incoming",
  ).length;
  return (
    <div className="main-tab-footer">
      {a.activeId && (
        <button
          className={`return-call${!a.paused && a.connection === "connected" ? " is-listening" : ""}`}
          aria-label={a.paused ? "Listening paused, return to channel" : "You’re tuned in, return to channel"}
          onClick={() => flow.push(roomScreen(a.activeId!))}
        >
          {a.paused ? <PauseCircle size={21} aria-hidden="true" /> :
            <svg className="return-wave" width="21" height="24" viewBox="0 0 21 24" fill="currentColor" aria-hidden="true">
              {[8, 16, 22, 14, 8].map((height, index) => <rect
                key={index} className="return-wave-bar" x={index * 4.5} y={(24 - height) / 2}
                width="2.5" height={height} rx="1.25"
                style={{ animationDelay: `${index * -0.23}s`, animationDuration: `${1.05 + (index % 3) * 0.18}s` }}
              />)}
            </svg>}
          {a.paused ? "Listening paused" : "You’re tuned in"}
          <span>Return </span>
        </button>
      )}
    <nav className="main-navigation" aria-label="Main navigation">
      {(
        [
          ["public", "Public", Radio],
          ["private", "Private", LockKey],
          ["friends", "Friends", UsersThree],
          ["live", "Live", Broadcast],
        ] as const
      ).map(([id, title, Icon]) => (
        <button
          key={id}
          aria-label={id === "friends" && pending > 0 ? `${title}, ${pending} pending requests` : title}
          aria-current={selected === id ? "page" : undefined}
          onClick={() => {
            if (id !== selected) {
              a.stopTalk();
              flow.replace(mainScreen(id));
            }
          }}
        >
          <span>
            <Icon size={32} aria-hidden="true" />
            {id === "friends" && pending > 0 && (
              <b className="nav-dot">{pending}</b>
            )}
          </span>
        </button>
      ))}
    </nav>
    </div>
  );
}
function PublicSafetyNotice() {
  return (
    <aside className="public-safety-notice" aria-label="Public channel privacy tip">
      <ShieldCheck size={25} aria-hidden="true" />
      <p>Anyone can join. Keep personal details private. Tap a member to mute, block or report.</p>
    </aside>
  );
}
function HomeFooter() {
  return <MainNavigation selected="private" />;
}
function openRoom(flow: ReturnType<typeof useFlow>, a: AppValue, id: string) {
  a.enter(id);
  flow.push(roomScreen(id));
}
function Home() {
  const a = useApp(),
    flow = useFlow();
  const [listenersChannel, setListenersChannel] = useState<string | null>(atlasInitial("homeListeners", null));
  const privateChannels = a.store.channels.filter(
    (c) => c.visibility !== "public",
  );
  const [featured, ...rest] = privateChannels;
  const visible = (c: Channel) =>
    listeningMembers(c, a.store.preferences.blocked);
  return (
    <MobileScroll className="tuned-scroll">
      <main className="home-content">
        <div className="private-actions">
          <button onClick={() => flow.push(createScreen())}>
            <Plus size={19} />
            Create
          </button>
          <button onClick={() => flow.push(joinScreen())}>
            <Ticket size={19} />
            Join with code
          </button>
        </div>
        {!featured ? (
          <div className="empty-home">
            <section className="first-channel-card">
              <div className="first-channel-meta">

                <Digits value="00" />
              </div>
              <div className="first-channel-art" aria-hidden="true">
                <div className="little-radio radio-one">
                  <Radio size={63} weight="fill" />
                  <span>YOU</span>
                </div>
                <Waveform className="first-signal" size={34} />
                <div className="little-radio radio-two">
                  <Radio size={63} weight="fill" />
                  <span>YOUR PEOPLE</span>
                </div>
                <span className="hello-sticker">hello!</span>
              </div>
              <SingleLineHeading level={2}>
                Good company
                {" "}
                starts here.
              </SingleLineHeading>
              <p>
                No channels yet. Make a private space
                <br />
                for your friends to drop in.
              </p>
            </section>
          </div>
        ) : (
          <>
            <article className="channel-feature">
              <div className="card-meta">
                <span>
                  <LockKey size={18} weight="fill" />
                  Private
                </span>
                <Digits value={featured.number} />
              </div>
              <SingleLineHeading level={2}>{featured.name}</SingleLineHeading>
              {visible(featured).length ? (
                <div className="home-friends">
                  {visible(featured)
                    .slice(0, 2)
                    .map((id, i) => (
                      <div className={`friend-mini tilt-${i}`} key={id}>
                        <Portrait id={id} />
                        <span>
                          <Dot />
                          {people[id].name}
                        </span>
                      </div>
                    ))}
                  {visible(featured).length > 2 && (
                    <button
                      className="more-members"
                      aria-label={`View all ${visible(featured).length} online members`}
                      onClick={() => setListenersChannel(featured.id)}
                    >
                      <span>+{visible(featured).length - 2}</span> more
                      
                    </button>
                  )}
                </div>
              ) : (
                <div className="quiet-feature">
                  <UsersThree size={42} />
                  <p>Better with your people.</p>
                </div>
              )}
              <p className="listeners-caption">
                {visible(featured).length
                  ? `${visible(featured).length} friend${visible(featured).length !== 1 ? "s" : ""} listening`
                  : "No one listening yet"}
              </p>
              <Primary onClick={() => openRoom(flow, a, featured.id)}>
                Join 
              </Primary>
            </article>
            <div className="other-channels">
              {rest.map((c) =>
                visible(c).length ? (
                  <article className="channel-compact" key={c.id}>
                    <div className="compact-title">
                      <h3>{c.name}</h3>
                      <Digits value={c.number} />
                    </div>
                    <div className="compact-bottom">
                      <Avatar id={visible(c)[0]} size={43} />
                      <span>
                        <Dot />
                        {visible(c).length} friend
                        {visible(c).length !== 1 ? "s" : ""} listening
                      </span>
                      <button
                        className="join-small"
                        onClick={() => openRoom(flow, a, c.id)}
                        aria-label={`Join ${c.name}`}
                      >
                        Join
                      </button>
                    </div>
                  </article>
                ) : (
                  <button
                    className="channel-quiet"
                    key={c.id}
                    onClick={() => openRoom(flow, a, c.id)}
                  >
                    <span>
                      <strong>{c.name}</strong>
                      <small>No one listening</small>
                    </span>
                    <Digits value={c.number} />
                  </button>
                ),
              )}
            </div>
          </>
        )}
      </main>
      <OnlineMembers
        channelId={listenersChannel}
        onClose={() => setListenersChannel(null)}
      />
    </MobileScroll>
  );
}
function OnlineMembers({
  channelId,
  onClose,
}: {
  channelId: string | null;
  onClose: () => void;
}) {
  const a = useApp(),
    flow = useFlow();
  const channel = a.store.channels.find((c) => c.id === channelId);
  const online = channel
    ? listeningMembers(channel, a.store.preferences.blocked)
    : [];
  return (
    <BottomSheet
      open={!!channel}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Who's here"
      description={channel ? `${channel.name} · ${online.length} online` : ""}
    >
      <div className="online-members-list settings-group">
        {online.map((pid) => (
          <button
            className="person-row"
            key={pid}
            onClick={() => {
              onClose();
              flow.push(friendProfileScreen(pid));
            }}
          >
            <Avatar id={pid} size={46} />
            <span>
              <strong>{people[pid].name}</strong>
              <small>
                {a.activeId === channelId && a.speaker === pid
                  ? "Talking now"
                  : "Listening now"}
              </small>
            </span>
            <Dot />
            <CaretRight className="setting-chevron" size={20} aria-hidden="true" />
          </button>
        ))}
        {!online.length && (
          <p className="online-members-empty">
            A little quiet here. Invite a friend to drop in.
          </p>
        )}
      </div>
    </BottomSheet>
  );
}
function roomScreen(id: string): FlowScreen {
  return {
    id: `room-${id}`,
    headerHeight: 76,
    header: () => <RoomHeader id={id} />,
    footerHeight: 64,
    footer: () => <RoomFooter />,
    render: () => (
      <>
        <Room id={id} />
        <PreviewControls />
      </>
    ),
  };
}
function RoomHeader({ id }: { id: string }) {
  const a = useApp(),
    flow = useFlow();
  const c = a.store.channels.find((c) => c.id === id);
  return (
    <div className="tuned-header room-header">
      <IconButton
        label="Back to channels"
        onClick={() => {
          a.stopTalk();
          flow.canGoBack ? flow.pop() : flow.replace(homeScreen);
        }}
      >
        <ArrowLeft size={23} />
      </IconButton>
      <button
        className="channel-title"
        onClick={() => flow.push(detailsScreen(id))}
      >
        {c?.name || "Channel"}
      </button>
      <div className="room-header-actions">
      <IconButton
        label={
          c?.visibility === "public" ? "Channel information" : "Invite friends"
        }
        onClick={() => {
          a.stopTalk();
          flow.push(
            c?.visibility === "public" ? detailsScreen(id) : inviteScreen(id),
          );
        }}
      >
        {c?.visibility === "public" ? (
          <Info size={25} />
        ) : (
          <UserPlus size={25} weight="fill" />
        )}
      </IconButton>
      <IconButton label="Report channel" onClick={() => { if (!c) return; a.stopTalk(); flow.push(channelReportScreen(c)); }}><Flag size={23} /></IconButton>
      </div>
    </div>
  );
}
function RoomFooter() {
  const a = useApp(),
    flow = useFlow();
  return (
    <div className="home-footer room-footer">
      <button onClick={() => a.pause(!a.paused)}>
        {a.paused ? <PlayCircle size={23} /> : <PauseCircle size={23} />}
        <span>{a.paused ? "Resume" : "Pause"}</span>
      </button>
      <i />
      <button
        onClick={() => {
          const isPublic =
            a.store.channels.find((c) => c.id === a.activeId)?.visibility ===
            "public";
          a.leave();
          if (isPublic) {
            if (flow.previous?.id === "public") flow.pop();
            else flow.replace(mainScreen("public"));
          } else a.goHome();
        }}
      >
        <SignOut size={24} />
        Leave channel
      </button>
    </div>
  );
}
function useEffectClock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (atlasCase) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return now;
}
function DiamondIcon({ size = 24 }: { size?: number }) {
  return <svg className="diamond-icon" width={size} height={size} viewBox="40 64 306 260" aria-hidden="true" focusable="false">
    <image href="/images/purple-diamond.png" width="384" height="384" />
  </svg>;
}
function EffectIcon({ id, size = 25 }: { id: VoiceEffectId; size?: number }) {
  return <img
    className="voice-effect-illustration"
    src={`/images/voice-effects/${id}.svg`}
    width={size}
    height={size}
    alt=""
    aria-hidden="true"
    draggable={false}
  />;
}
function VoiceEffectsControl() {
  const a = useApp(), flow = useFlow(), now = useEffectClock();
  const [open, setOpen] = useState(atlasInitial("effectsOpen", false)), [confirm, setConfirm] = useState(atlasInitial("effectsConfirm", false));
  const [selected, setSelected] = useState<VoiceEffectId>(atlasInitial("effect", "original"));
  const [playing, setPlaying] = useState<VoiceEffectId | null>(atlasInitial("effectPlaying", null)), [audioError, setAudioError] = useState(atlasInitial("audioError", false));
  const audio = useRef<HTMLAudioElement | null>(null), playToken = useRef(0), submitted = useRef(false);
  const effectsContent = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    effectsContent.current?.parentElement?.scrollTo({ top: 0 });
  }, [confirm]);
  const active = currentVoiceEffect(a.store, now), wallet = coinWallet(a.store);
  const effect = voiceEffectCatalog.find((item) => item.id === selected)!;
  const remaining = Math.max(0, Math.ceil(((a.store.voiceEffects?.passes[active] || 0) - now) / 1000));
  const owned = selected === "original" || (a.store.voiceEffects?.passes[selected] || 0) > now;
  const enough = wallet.balance >= effect.price;
  const stopPreview = () => { playToken.current++; audio.current?.pause(); audio.current = null; setPlaying(null); };
  const close = () => { stopPreview(); setOpen(false); setConfirm(false); };
  useEffect(() => () => { playToken.current++; audio.current?.pause(); }, []);
  useEffect(() => { if (flow.current.id.startsWith("room-")) return; stopPreview(); setOpen(false); }, [flow.current.id]);
  const listen = async (id: VoiceEffectId) => {
    const wasPlaying = playing === id;
    stopPreview(); setAudioError(false);
    if (wasPlaying) return;
    const token = playToken.current;
    const clip = new Audio(`/audio/voice-${id}.mp3`); audio.current = clip;
    clip.onended = () => { if (playToken.current === token) { audio.current = null; setPlaying(null); } };
    try { await clip.play(); if (playToken.current === token) setPlaying(id); else clip.pause(); }
    catch { if (playToken.current === token) { setAudioError(true); setPlaying(null); } }
  };
  const apply = () => {
    if (submitted.current) return;
    const stillOwned = selected === "original" || (a.store.voiceEffects?.passes[selected] || 0) > Date.now();
    if (!stillOwned && !confirm) { setConfirm(true); return; }
    if (!stillOwned && !enough) return;
    submitted.current = true;
    const transactionId = crypto.randomUUID();
    a.update((store) => activateVoiceEffect(store, selected, transactionId, Date.now(), confirm));
    close();
  };
  const openWallet = () => { close(); flow.push(coinsScreen()); };
  return <>
    <button aria-label={active === "original" ? "Voice effects" : `Voice effects: ${voiceEffectCatalog.find((item) => item.id === active)!.name}, ${callDuration(remaining)} remaining`} className={`voice-effects-entry ${active !== "original" ? "has-effect" : ""}`} onClick={() => { a.stopTalk(); setSelected(active); setConfirm(false); setAudioError(false); submitted.current = false; setOpen(true); }}>
      <MagicWand size={24} weight="fill" />
    </button>
    <BottomSheet open={open} onOpenChange={(value) => { if (!value) close(); }} title={confirm ? "Make it your voice" : "Voice effects"} snap={confirm ? 0.72 : 0.85}>
      <div className="effects-sheet voice-effects-sheet" ref={effectsContent}>
        <div className="effects-balance"><button onClick={openWallet}><DiamondIcon size={22} /><strong>{wallet.balance}</strong></button></div>
        {confirm ? <>
          <div className="effect-confirm-card"><span className={`effect-art effect-${selected}`}><EffectIcon id={selected} size={112} /></span><SingleLineHeading level={2}>{effect.name}</SingleLineHeading><p className="diamond-price"><DiamondIcon size={17} />20 · 30 min</p><div><span>Your balance</span><strong>{wallet.balance} → {wallet.balance - effect.price}</strong></div></div>
          {!enough && <p className="effects-error" role="status">Insufficient balance.</p>}
          <Primary disabled={!enough} onClick={apply}><DiamondIcon size={22} />Use · 20</Primary>
        </> : <>
          <div className="effects-grid">{voiceEffectCatalog.map((item) => {
            const available = item.id !== "original" && (a.store.voiceEffects?.passes[item.id] || 0) > now;
            return <div key={item.id} className={`effect-tile ${selected === item.id ? "selected" : ""}`}>
              <button className="effect-select" aria-pressed={selected === item.id} aria-label={`Select ${item.name}`} onClick={() => { setSelected(item.id); stopPreview(); }}>
                <span className={`effect-art effect-${item.id}`}><EffectIcon id={item.id} size={108} /></span><strong>{item.name}</strong><small className="effect-tone">{item.description}</small><span>{item.id === "original" ? "Free" : available ? `${callDuration(Math.ceil((a.store.voiceEffects!.passes[item.id]! - now) / 1000))} left` : <span className="diamond-price"><DiamondIcon size={15} />20 · 30 min</span>}</span>
                
              </button>
              <button className="effect-listen" aria-label={`${playing === item.id ? "Stop" : "Preview"} ${item.name}`} onClick={() => listen(item.id)}>{playing === item.id ? <PauseCircle size={19} weight="fill" /> : <PlayCircle size={19} weight="fill" />}{playing === item.id ? "Playing…" : "Listen"}</button>
            </div>;
          })}</div>
          {audioError && <p className="effects-error" role="status">Couldn’t play the sample. Tap Listen to try again.</p>}
          <p className="effects-info">Free sample clips. Channel voice processing and purchases are simulated locally.</p>
          <div className="effects-apply-dock">
          <div className="effect-choice"><strong>{effect.name}</strong><span>{effect.description}</span></div>
          {!owned && !enough ? <><p className="effects-error">Short by <DiamondIcon size={16} /> {effect.price - wallet.balance}</p><Primary onClick={openWallet}><DiamondIcon size={22} />Top up</Primary></> :
            <Primary onClick={() => { stopPreview(); if (owned) apply(); else setConfirm(true); }}>
              {!owned && <DiamondIcon size={22} />}{selected === "original" ? "Use Original · Free" : owned ? `Use ${effect.name}` : "Continue · 20"}
            </Primary>}
          </div>
        </>}
      </div>
    </BottomSheet>
  </>;
}
function FloatingSticker({ id }: { id: SoundStickerId }) {
  const { screenRef } = useScreenPortal();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  useEffect(() => { setContainer(screenRef.current); }, [screenRef]);
  const [particles] = useState(() => {
    const startLane = Math.floor(Math.random() * 5);
    const direction = Math.random() < .5 ? 1 : -1;
    let delay = 0;
    return Array.from({ length: 9 }, (_, n) => {
      // Launch across separated lanes; stagger vertically instead of one dense wave.
      const lane = (startLane + direction * n * 2 + 20) % 5;
      const particle = {
        x: 12 + lane * 19 + (Math.random() - .5) * 5,
        size: 76 + Math.random() * 20,
        delay,
        duration: 2.7 + Math.random() * .5,
        drift: (Math.random() - .5) * 24,
        sway: (Math.random() - .5) * 28,
        tilt: 6 + Math.random() * 12,
        wobble: .9 + Math.random() * .7,
        restY: 18 + n % 3 * 26 + Math.random() * 8,
      };
      delay += .62 + Math.random() * .18;
      return particle;
    });
  });
  const item = soundStickerCatalog.find((sticker) => sticker.id === id)!;
  if (!container) return null;
  return createPortal(
    <div className={`sticker-danmaku ${atlasInitial("floating", false) ? "sticker-atlas-preview" : ""}`} data-sticker={id}>
      <span className="sticker-announcement" role="status">You sent {item.name}, a sound sticker.</span>
      <div className="sticker-danmaku-field" aria-hidden="true">
        {particles.map((particle, n) => (
          <span key={n} className="sticker-float" style={{
            "--start-x": `${particle.x}%`,
            "--size": `${particle.size}px`,
            "--delay": `${particle.delay}s`,
            "--duration": `${particle.duration}s`,
            "--drift": `${particle.drift}px`,
            "--sway": `${particle.sway}px`,
            "--tilt": `${particle.tilt}deg`,
            "--wobble": `${particle.wobble}s`,
            "--rest-y": `${particle.restY}%`,
          } as CSSProperties}><span>{item.emoji}</span></span>
        ))}
      </div>
    </div>, container,
  );
}
function SoundStickersControl({ channelId }: { channelId: string }) {
  const a = useApp(), flow = useFlow();
  const [open, setOpen] = useState(atlasInitial("stickersOpen", false)), [selected, setSelected] = useState<SoundStickerId>(atlasInitial("sticker", "laugh"));
  const [playing, setPlaying] = useState<SoundStickerId | null>(atlasInitial("stickerPlaying", null)), [error, setError] = useState(atlasInitial("stickerError", ""));
  const [sending, setSending] = useState(atlasInitial("stickerSending", false)), [pending, setPending] = useState<{ id: string; sticker: SoundStickerId } | null>(null);
  const [burst, setBurst] = useState<{ id: string; sticker: SoundStickerId } | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null), token = useRef(0), busy = useRef(false);
  const wallet = coinWallet(a.store), sticker = soundStickerCatalog.find((item) => item.id === selected)!;
  const channel = a.store.channels.find((item) => item.id === channelId);
  const unavailable = a.activeId !== channelId || flow.current.id !== `room-${channelId}` ? "Return to this channel to send." : a.connection !== "connected" ? "Reconnect to send a sticker." : a.paused ? "Resume listening to send a sticker." : a.speaker || a.talking || a.acquiring ? "Wait until the speaker finishes." : !channel || !listeningMembers(channel, a.store.preferences.blocked).length ? "Invite someone to listen first." : "";
  const latest = useRef({ store: a.store, unavailable });
  latest.current = { store: a.store, unavailable };
  const stop = () => { token.current++; audio.current?.pause(); audio.current = null; setPlaying(null); };
  const close = () => { stop(); busy.current = false; setSending(false); setOpen(false); };
  useEffect(() => () => { token.current++; audio.current?.pause(); }, []);
  useEffect(() => { if (unavailable) { stop(); setBurst(null); busy.current = false; setSending(false); } if (flow.current.id !== `room-${channelId}`) setOpen(false); }, [unavailable, flow.current.id, channelId]);
  useEffect(() => {
    if (!pending) return;
    if (wallet.history.some((entry) => entry.id === pending.id)) {
      setBurst(pending); setOpen(false);
    } else { stop(); setError("Couldn’t send. Your balance was not charged."); }
    setPending(null); busy.current = false; setSending(false);
  }, [pending, wallet.history]);
  useEffect(() => { if (!burst) return; const timer = setTimeout(() => { stop(); setBurst(null); }, 9800); return () => clearTimeout(timer); }, [burst]);
  const play = async (id: SoundStickerId, send = false) => {
    if (busy.current) return;
    if (send && latest.current.unavailable) { setError(latest.current.unavailable); return; }
    const transactionId = crypto.randomUUID();
    if (send && sendSoundSticker(latest.current.store, channelId, id, transactionId, true) === latest.current.store) { setError("Insufficient balance, or no one is listening."); return; }
    const toggleOff = !send && playing === id;
    stop(); setError(""); if (toggleOff) return;
    if (send) { busy.current = true; setSending(true); }
    const currentToken = token.current, clip = new Audio(`/audio/sticker-${id}.wav`);
    clip.volume = 0.65; audio.current = clip;
    clip.onended = () => { if (token.current === currentToken) { audio.current = null; setPlaying(null); } };
    try {
      await clip.play();
      if (token.current !== currentToken) { clip.pause(); return; }
      if (send) {
        if (latest.current.unavailable || sendSoundSticker(latest.current.store, channelId, id, transactionId, true) === latest.current.store) {
          stop(); busy.current = false; setSending(false); setError("Couldn’t send. Your balance was not charged."); return;
        }
        a.update((store) => sendSoundSticker(store, channelId, id, transactionId, true));
        setPending({ id: transactionId, sticker: id });
      } else setPlaying(id);
    } catch {
      if (token.current === currentToken) { stop(); busy.current = false; setSending(false); setError("Sound couldn’t play. Try again — no charge."); }
    }
  };
  const walletLink = () => { close(); flow.push(coinsScreen()); };
  return <>
    <button className="sound-stickers-entry" aria-label="Sound stickers" onClick={() => { a.stopTalk(); setError(""); setOpen(true); }}><Smiley size={25} weight="fill" /></button>
    {atlasInitial("floating", false) ? <FloatingSticker id="laugh" /> : burst && <FloatingSticker key={burst.id} id={burst.sticker} />}
    <BottomSheet open={open} onOpenChange={(value) => { if (!value) close(); }} title="Sound stickers" snap={0.85}>
      <div className="effects-sheet stickers-sheet">
        <div className="effects-balance"><button onClick={walletLink}><DiamondIcon size={24} /><strong>{wallet.balance}</strong></button></div>
        <div className="sound-sticker-grid">{soundStickerCatalog.map((item) => <div key={item.id} className={`sound-sticker-tile ${selected === item.id ? "selected" : ""}`}>
          <button className="sound-sticker-select" aria-label={`Select ${item.name}`} aria-pressed={selected === item.id} disabled={sending} onClick={() => { stop(); setError(""); setSelected(item.id); }}><span aria-hidden="true">{item.emoji}</span><strong>{item.name}</strong><small><DiamondIcon size={17} />{item.price}</small></button>
          <button className="effect-listen" aria-label={`${playing === item.id ? "Stop" : "Preview"} ${item.name}`} disabled={sending} onClick={() => play(item.id)}>{playing === item.id ? <PauseCircle size={17} weight="fill" /> : <PlayCircle size={17} weight="fill" />}{playing === item.id ? "Playing…" : "Listen"}</button>
        </div>)}</div>
        <div className="sticker-send-dock">
        <p className="sticker-send-summary"><span aria-hidden="true">{sticker.emoji}</span><strong>{sticker.name}</strong><span className="diamond-price"><DiamondIcon size={16} />5 / send</span></p>
        {(error || unavailable) && <p className="effects-error" role="status">{error || unavailable}</p>}
        {wallet.balance < sticker.price ? <><p className="effects-error">Short by <DiamondIcon size={16} /> {sticker.price - wallet.balance}</p><Primary onClick={walletLink}><DiamondIcon size={22} />Top up</Primary></> : <Primary disabled={!!unavailable || sending} onClick={() => play(selected, true)}><DiamondIcon size={24} />{sending ? "Sending…" : "Send · 5"}</Primary>}
                </div>
        <p className="effects-info">Listen for free. Each send plays a short sound and costs <DiamondIcon size={16} /> 5. Local preview only.</p>
      </div>
    </BottomSheet>
  </>;
}
function coinsScreen() {
  return { ...screen("my-coins", "Top up", () => <MyCoins />), header: () => <CoinsHeader /> };
}
function coinHistoryScreen() { return screen("coin-history", "Coin activity", () => <CoinHistory />); }
function CoinsHeader() {
  const flow = useFlow();
  return <Header title="Top up" action={<IconButton label="Coin activity" onClick={() => flow.push(coinHistoryScreen())}><Clock size={24} /></IconButton>} />;
}
function CoinHistory() {
  const a = useApp(), now = useEffectClock(), wallet = coinWallet(a.store);
  const active = currentVoiceEffect(a.store, now);
  return <Page className="coins-page">
    {active !== "original" && <div className="wallet-active-effect"><EffectIcon id={active} /><div><strong>{voiceEffectCatalog.find((e) => e.id === active)!.name}</strong><span>{callDuration(Math.max(0, Math.ceil((a.store.voiceEffects!.passes[active]! - now) / 1000)))} left · no auto-renewal</span></div></div>}
    {wallet.history.length ? <div className="coin-history">{wallet.history.map((entry) => <div key={entry.id}><span className="coin-history-icon">{entry.amount > 0 ? <DiamondIcon size={23} /> : entry.label.startsWith("Sound sticker") ? <Smiley size={23} /> : <MagicWand size={23} />}</span><div><strong>{entry.label.replace(/^Demo (.)/i, (_, first: string) => first.toUpperCase())}</strong><span>{new Date(entry.time).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div><b>{entry.amount > 0 ? "+" : ""}{entry.amount}</b></div>)}</div> : <div className="coins-empty"><DiamondIcon size={30} /><p>No activity yet.</p></div>}
  </Page>;
}
function MyCoins() {
  const a = useApp(), wallet = coinWallet(a.store), flow = useFlow();
  const [selected, setSelected] = useState<TopUpPackId>(atlasInitial("pack", "p600"));
  const [panel, setPanel] = useState<"confirm" | "success" | null>(atlasInitial("topupPanel", null));
  const [transaction, setTransaction] = useState("");
  const submitted = useRef(false);
  const pack = topUpPacks.find((item) => item.id === selected)!;
  const total = pack.amount + pack.bonus;
  useEffect(() => {
    if (transaction && wallet.history.some((entry) => entry.id === transaction)) setPanel("success");
  }, [transaction, wallet.history]);
  const confirm = () => {
    if (submitted.current) return;
    submitted.current = true;
    const id = crypto.randomUUID();
    setTransaction(id);
    a.update((s) => previewTopUp(s, selected, id, true));
  };
  return <>
    <Page className="topup-page">
      <section className="topup-balance">
        <div><span>Available coins</span><strong>{wallet.balance.toLocaleString("en-US")}</strong><small>For voice effects & sound stickers</small></div>
        <span className="topup-balance-gem"><DiamondIcon size={86} /></span>
      </section>
      <div className="topup-section-heading"><SingleLineHeading level={2}>Pick your pack</SingleLineHeading><span>USD</span></div>
      <div className="topup-packs" role="radiogroup" aria-label="Coin packs">
        {topUpPacks.map((item) => <button key={item.id} className={`topup-pack ${item.id === selected ? "selected" : ""}`} role="radio" aria-checked={item.id === selected} aria-label={`${item.amount + item.bonus} coins for ${item.price}${item.bonus ? `, includes ${item.bonus} bonus coins` : ""}`} onClick={() => setSelected(item.id)}>
          {item.badge && <span className="topup-pack-badge">{item.badge}</span>}
          <DiamondIcon size={42} />
          <strong>{item.amount.toLocaleString("en-US")}</strong>
          <span className={`topup-pack-bonus ${!item.bonus ? "plain" : ""}`}>{item.bonus ? `+${item.bonus.toLocaleString("en-US")} bonus` : "coins"}</span>
          <span className="topup-pack-price">{item.price}</span>
        </button>)}
      </div>
    </Page>
    <div className="topup-dock">
      <div className="topup-total"><span>You’ll get <strong>{total.toLocaleString("en-US")} coins</strong></span><span>{pack.bonus ? `Includes ${pack.bonus.toLocaleString("en-US")} bonus` : "One-time top-up"}</span></div>
      <Primary onClick={() => { submitted.current = false; setTransaction(""); setPanel("confirm"); }}>Top up · {pack.price}</Primary>
    </div>
    <BottomSheet open={panel !== null} onOpenChange={(open) => !open && setPanel(null)} title={panel === "success" ? "You’re topped up" : "Confirm top-up"} snap={panel === "success" ? 0.72 : 0.58}>
      {panel === "success" ? <div className="topup-confirm topup-success">
        <section className="topup-success-hero">
          <span className="topup-success-status">Added to wallet</span>
          <div className="topup-success-gem"><DiamondIcon size={104} /></div>
          <strong className="topup-success-amount">+{total.toLocaleString("en-US")}</strong>
          <span className="topup-success-caption">You’re all set.</span>
        <div className="topup-success-balance"><span>New balance</span><strong><DiamondIcon size={24} />{wallet.balance.toLocaleString("en-US")}</strong></div>
        </section>
        <Primary onClick={() => setPanel(null)}>Done</Primary>
        <button className="text-button full-width" onClick={() => { setPanel(null); flow.push(coinHistoryScreen()); }}>View activity</button>
      </div> : <div className="topup-confirm">
        <div className="topup-confirm-pack"><DiamondIcon size={60} /><div><strong>{total.toLocaleString("en-US")} coins</strong><span>{pack.amount.toLocaleString("en-US")} + {pack.bonus.toLocaleString("en-US")} bonus</span></div></div>
        <div className="topup-receipt-row"><span>Example price</span><strong>{pack.price} USD</strong></div>
        <div className="topup-receipt-row"><span>Charged today</span><strong>$0.00</strong></div>
        <p>Coins are added locally. No purchase or subscription will be created.</p>
        <Primary onClick={confirm}>Confirm top-up</Primary>
        <button className="text-button full-width" onClick={() => setPanel(null)}>Not now</button>
      </div>}
    </BottomSheet>
  </>;
}

function Room({ id }: { id: string }) {
  const a = useApp(),
    flow = useFlow();
  const c = a.store.channels.find((c) => c.id === id);
  const [person, setPerson] = useState<PersonId | null>(atlasInitial("roomPerson", null));
  const [showListeners, setShowListeners] = useState(atlasInitial("showListeners", false));
  // Atlas fixtures keep their held state through React's development effect replay.
  // Interactive sessions still release transmission when leaving the room.
  useEffect(() => () => { if (!atlasCase) a.stopTalk(); }, [a.stopTalk]);
  if (!c)
    return (
      <Page>
        <Empty icon={<Radio size={40} />} headline="This channel has closed.">
          Head back to your channels to find your people.
        </Empty>
      </Page>
    );
  if (c.members.length === 0 && c.visibility !== "public")
    return <EmptyChannelRoom channel={c} />;
  const listeners = listeningMembers(c, a.store.preferences.blocked);
  const gate = talkGate({
    online: a.connection !== "offline",
    connecting: a.connection === "connecting",
    paused: a.paused,
    microphone: a.microphone,
    occupied: !!a.speaker,
    listeners: listeners.length,
  });
  const title =
    a.connection === "offline"
      ? "Connection lost"
      : a.connection === "connecting"
        ? "Tuning in…"
        : a.paused
          ? "Taking a little break"
          : !a.microphone
            ? "Microphone is off"
            : a.speaker
              ? `${people[a.speaker].name} is talking`
              : listeners.length === 0
                ? "A little quiet here"
                : a.acquiring
                  ? "Connecting your mic…"
                  : a.talking
                    ? "You’re on air"
                    : "Ready when you are";
  const subtitle =
    a.connection === "offline"
      ? "Your audio isn’t being sent."
      : a.connection === "connecting"
        ? "Finding your people’s frequency…"
        : a.paused
          ? "You won’t hear or send audio."
          : !a.microphone
            ? "Enable it when you’re ready."
            : a.speaker
              ? a.store.preferences.muted.includes(a.speaker)
                ? "Muted for you. Your turn is next."
                : "Listen in. Your turn is next."
              : listeners.length === 0
                ? "Invite a friend to get things started."
                : a.talking
                  ? c.visibility === "public"
                    ? "Everyone here can hear you."
                    : "Your friends can hear you."
                  : "They can hear you";
  const label = a.talking
    ? "You’re talking"
    : a.acquiring
      ? "Connecting…"
      : a.speaker
        ? "Listening"
        : a.paused
          ? "Paused"
          : a.connection === "offline"
            ? "Offline"
            : !a.microphone
              ? "Mic is off"
              : listeners.length === 0
                ? "No one here"
                : "Hold to talk";
  return (
    <MobileScroll className="tuned-scroll room-scroll">
      <main className="room-content">
        <section
          className={`radio-panel ${a.talking ? "transmitting" : ""} ${a.paused ? "is-paused" : ""}`}
        >
          <div className="room-meta">
            <span>
              {c.visibility === "public" ? (
                <Radio weight="fill" size={17} />
              ) : (
                <LockKey weight="fill" size={17} />
              )}
              {c.visibility === "public" ? "Public" : "Private"}
            </span>
            <span className="connection-indicator">
              <Dot muted={a.connection !== "connected" || a.paused} />
              {a.connection === "connecting"
                ? "Connecting"
                : a.connection === "offline"
                  ? "Offline"
                  : a.paused
                    ? "Paused"
                    : "Connected"}
            </span>
            <Digits value={c.number} />
          </div>
          {listeners.length ? (
            <div
              className={`room-members ${listeners.length > 2 ? "many" : "few"}`}
            >
              {listeners.length > 2 && (
                <div className="room-members-heading">
                  <span>
                    <Dot muted={a.paused || a.connection !== "connected"} />
                    {c.visibility === "public"
                      ? `${channelListenerCount(c) + 1} / ${c.capacity} here · includes you`
                      : `${listeners.length} online`}
                  </span>
                  <button onClick={() => setShowListeners(true)}>
                    View all 
                  </button>
                </div>
              )}
              <Carousel
                ariaLabel="Online channel members"
                className="room-member-carousel"
                contentClassName="room-friends"
              >
                {listeners.map((pid, i) => (
                  <button
                    className={`friend-tile tilt-${i % 2} ${a.speaker === pid ? "friend-speaking" : ""}`}
                    key={pid}
                    onClick={() => setPerson(pid)}
                    aria-label={`View ${people[pid].name}`}
                  >
                    <Portrait id={pid} />
                    <span className="friend-tag">
                      {a.speaker === pid ? (
                        <VoiceSignal />
                      ) : (
                        <Dot muted={a.paused} />
                      )}
                      <b>{people[pid].name}</b>
                      {(a.store.preferences.muted.includes(pid) || a.speaker === pid || a.paused) && <small>
                        {a.store.preferences.muted.includes(pid)
                          ? "Muted"
                          : a.speaker === pid
                            ? "Talking"
                            : a.paused
                              ? "Here"
                              : ""}
                      </small>}
                    </span>
                  </button>
                ))}
              </Carousel>
              {listeners.length > 2 && (
                <p className="members-swipe-hint">
                  Swipe to see everyone <ArrowRight size={13} />
                </p>
              )}
            </div>
          ) : (
            <button
              className="empty-room-friends"
              onClick={() =>
                flow.push(
                  c.visibility === "public"
                    ? detailsScreen(id)
                    : inviteScreen(id),
                )
              }
            >
              <UserPlus size={42} />
              <strong>
                {c.visibility === "public"
                  ? "You’re first on this frequency."
                  : "Make room for your people."}
              </strong>
              <span>
                {c.visibility === "public"
                  ? "Share number"
                  : "Invite"}{" "}
                
              </span>
            </button>
          )}
          <div className="radio-status" aria-live="polite">
            <p>{subtitle}</p>
            <SingleLineHeading level={2}>
              {title}
              {(a.talking ||
                (a.speaker && !a.paused && a.connection === "connected")) && (
                <VoiceSignal />
              )}
              {!gate && !a.talking && !a.acquiring && (
                <Waveform size={22} weight="fill" />
              )}
            </SingleLineHeading>
          </div>
          <div className="ptt-wrap">
            <Avatar id="jamie" size={58} className="ptt-avatar" />
            <button
              data-testid="ptt-button"
              data-scroll-drag="ignore"
              aria-label="Hold to talk"
              aria-disabled={!!gate}
              className={`ptt-button ${gate ? "unavailable" : ""} ${a.talking ? "pressed" : ""}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                a.startTalk();
              }}
              onPointerUp={a.stopTalk}
              onPointerCancel={a.stopTalk}
              onLostPointerCapture={a.stopTalk}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                  e.preventDefault();
                  a.startTalk();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  a.stopTalk();
                }
              }}
              onBlur={a.stopTalk}
            >
              <span className="ptt-symbol" aria-hidden="true">
              {a.talking ? (
                <VoiceSignal />
              ) : a.connection === "offline" ? (
                <WifiSlash size={61} />
              ) : !a.microphone ? (
                <MicrophoneSlash size={61} weight="fill" />
              ) : a.paused ? (
                <PauseCircle size={65} weight="fill" />
              ) : a.speaker ? (
                <SpeakerHigh size={65} weight="fill" />
              ) : (
                <Microphone size={68} weight="fill" />
              )}
              </span>
              <strong>{label}</strong>
            </button>
            <VoiceEffectsControl />
            <SoundStickersControl channelId={id} />
          </div>
          <p className="release-label">
            {a.talking && (
              <span className="talk-timer">
                00:{String(a.seconds).padStart(2, "0")}
                <small>/ 00:30</small>
              </span>
            )}
            {a.talking
              ? a.seconds >= 25
                ? `${30 - a.seconds}s left · release to finish`
                : "Release to finish"
              : gate === "occupied"
                ? "Hold when they finish"
                : gate === "empty"
                  ? "Your channel is ready when they are."
                  : gate
                    ? "You’re in control of when to listen."
                    : "Release to finish"}
          </p>
          {["offline", "microphone", "empty", "paused"].includes(
            gate || "",
          ) && (
            <button
              className="radio-recovery"
              onClick={() => {
                if (gate === "offline") a.reconnect();
                else if (gate === "microphone") {
                  flow.push(permissionScreen("microphone"));
                } else if (gate === "empty")
                  flow.push(
                    c.visibility === "public"
                      ? detailsScreen(id)
                      : inviteScreen(id),
                  );
                else a.pause(false);
              }}
            >
              {gate === "offline"
                ? "Reconnect"
                : gate === "microphone"
                  ? "Enable microphone"
                  : gate === "empty"
                    ? c.visibility === "public"
                      ? "Share number"
                      : "Invite friends"
                    : "Resume"}
              
            </button>
          )}
        </section>
      </main>
      <PersonSheet id={person} onClose={() => setPerson(null)} />
      <OnlineMembers
        channelId={showListeners ? id : null}
        onClose={() => setShowListeners(false)}
      />
    </MobileScroll>
  );
}

type AuthMode = "signup" | "login" | "recover";
function authScreen(mode: AuthMode) {
  if (mode === "login")
    return screen("login-options", "Log in", () => <LoginOptions />);
  return emailAuthScreen(mode);
}
function emailAuthScreen(mode: AuthMode, agreed = false) {
  return screen(
    `auth-${mode}`,
    mode === "recover" ? "Account recovery" : mode === "login" ? "Email login" : "Email sign up",
    () => <AuthPage mode={mode} initialAgreed={agreed} />,
  );
}
function AuthConsent({ agreed, onChange }: { agreed: boolean; onChange: (value: boolean) => void }) {
  const flow = useFlow();
  return (
    <div className="auth-consent">
      <button type="button" role="checkbox" aria-checked={agreed}
        aria-label="Agree to the User Agreement and Privacy Policy"
        className="consent-toggle" onClick={() => onChange(!agreed)}>
        <span aria-hidden="true" />
      </button>
      <p>I have read and agree to the{' '}
        <button type="button" onClick={() => flow.push(legalScreen("terms"))}>User Agreement</button>
        {' '}and{' '}
        <button type="button" onClick={() => flow.push(legalScreen("privacy"))}>Privacy Policy</button>.
      </p>
    </div>
  );
}
function AuthMark({ apple = false }: { apple?: boolean }) {
  return <div className={`auth-mark ${apple ? "auth-mark-apple" : ""}`} aria-hidden="true">
    {apple ? <AppleLogo size={48} weight="fill" /> : <Radio size={48} weight="fill" />}
  </div>;
}
function LoginOptions() {
  const flow = useFlow();
  const [agreed, setAgreed] = useState(atlasInitial("agreed", false));
  return (
    <Page className="auth-page">
      <AuthMark />
      <div className="page-intro auth-intro"><SingleLineHeading>Welcome{" "}back.</SingleLineHeading></div>
      <div className="auth-methods">
        <Primary className="apple-login-button" disabled={!agreed} onClick={() => flow.push(appleLoginScreen())}>
          <AppleLogo size={23} weight="fill" /> Continue with Apple
        </Primary>
        <Primary disabled={!agreed} onClick={() => flow.push(emailAuthScreen("login", agreed))}>
          <EnvelopeSimple size={23} /> Email login
        </Primary>
      </div>
      <AuthConsent agreed={agreed} onChange={setAgreed} />
      {!agreed && <p className="auth-consent-hint">Agree to both documents to continue.</p>}
      <div className="auth-bottom-link"><span>New to Bemi?</span>
        <button className="text-button" onClick={() => flow.push(authScreen("signup"))}>Sign up</button>
      </div>
    </Page>
  );
}
function appleLoginScreen() {
  return screen("apple-login", "Apple login", () => <AppleLoginPage />);
}
function AppleLoginPage() {
  const a = useApp(), flow = useFlow();
  const [error, setError] = useState("");
  return (
    <Page className="auth-page">
      <AuthMark apple />
      <div className="page-intro auth-intro">
        <SingleLineHeading>Continue{" "}with Apple.</SingleLineHeading>
      </div>
      <div className="apple-preview-card">
        <span className="small-pill">Apple account</span>
        <div><UserCircle size={40} /><div><strong>Apple preview user</strong><span>apple@example.com</span></div></div>
        <p>No Apple ID, password or device permission is needed. This opens a local profile.</p>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <Primary className="apple-login-button" onClick={() => {
        if (a.connection !== "connected") {
          setError("You’re offline. Reconnect, then try again.");
          return;
        }
        setError(a.authenticate("apple-demo@example.com", "apple") || "");
      }}><AppleLogo size={22} weight="fill" /> Continue</Primary>
      <button className="outline-button full-width" onClick={() => flow.pop()}>Cancel</button>
      <p className="fine-print">Apple sign-in is not connected in this prototype.</p>
    </Page>
  );
}
function AuthPage({ mode, initialAgreed = false }: { mode: AuthMode; initialAgreed?: boolean }) {
  const flow = useFlow(), keyboard = useKeyboard();
  const [email, setEmail] = useState(atlasInitial("email", ""));
  const [error, setError] = useState(atlasInitial("authError", ""));
  const [agreed, setAgreed] = useState(atlasInitial("agreed", initialAgreed));
  return (
    <Page className="auth-page">
      <AuthMark />
      <div className="page-intro auth-intro">
        <SingleLineHeading>{mode === "recover" ? <>Get back{" "}to your people.</> : mode === "login" ? <>Log in{" "}with email.</> : <>Create your{" "}account.</>}</SingleLineHeading>
      </div>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        keyboard.hide();
        if (!agreed) { setError("Agree to the User Agreement and Privacy Policy to continue."); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          setError("Enter a valid email address.");
          return;
        }
        flow.push(verifyScreen(email.trim().toLowerCase(), mode));
      }}>
        <Field label="Email address" value={email} onChange={(v) => { setEmail(v); setError(""); }}
          placeholder="you@example.com" maxLength={100} inputMode="email" autoCapitalize="none"
          caption={null} error={error} />
        <AuthConsent agreed={agreed} onChange={setAgreed} />
        <Primary type="submit" disabled={!email.trim() || !agreed}>
          {mode === "signup" ? "Create account" : "Continue"}
        </Primary>
      </form>
      {mode === "login" && <button className="text-button full-width" onClick={() => flow.push(emailAuthScreen("recover", agreed))}>Recover account</button>}
      <div className="auth-bottom-link">
        <span>{mode === "signup" ? "Already have an account?" : "New to Bemi?"}</span>
        <button className="text-button" onClick={() => flow.push(authScreen(mode === "signup" ? "login" : "signup"))}>
          {mode === "signup" ? "Log in" : "Sign up"}
        </button>
      </div>
    </Page>
  );
}
function verifyScreen(email: string, mode: AuthMode) {
  return screen(`verify-${mode}`, "Verify email", () => (
    <VerifyPage email={email} mode={mode} />
  ));
}
function VerifyPage({ email, mode }: { email: string; mode: AuthMode }) {
  const a = useApp(),
    flow = useFlow();
  const [code, setCode] = useState(atlasInitial("code", "")),
    [error, setError] = useState(atlasInitial("verifyError", "")),
    [cooldown, setCooldown] = useState(atlasInitial("cooldown", 30));
  useEffect(() => {
    if (atlasCase || !cooldown) return;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  return (
    <Page>
      <div className="page-intro">
        <div className="page-symbol">
          <LockKey size={36} />
        </div>
        <SingleLineHeading>
          Check your
          {" "}email.
        </SingleLineHeading>
        <p>
          Enter the six-digit code for
          <br />
          <strong className="email-label">{email}</strong>
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code !== "123456") {
            setError("That code doesn’t match. Try 123456 in this preview.");
            return;
          }
          const authError = a.authenticate(email, mode);
          if (authError) setError(authError);
        }}
      >
        <div className="code-field">
          <Field
            label="Verification code"
            value={code}
            onChange={(v) => {
              setCode(v.replace(/\D/g, ""));
              setError("");
            }}
            placeholder="000000"
            maxLength={6}
            inputMode="numeric"
            caption="Code: 123456 · no email is sent."
            error={error}
          />
        </div>
        <Primary type="submit" disabled={code.length !== 6}>
          Verify
        </Primary>
      </form>
      <button
        className="text-button full-width"
        disabled={cooldown > 0}
        onClick={() => {
          setCooldown(30);
          setCode("");
          setError("");
          a.notify("Code refreshed: 123456. No email sent.");
        }}
      >
        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
      </button>
      <button className="outline-button full-width" onClick={() => flow.pop()}>
        Change email
      </button>
      {error && (
        <button
          className="text-button full-width"
          onClick={() =>
            flow.replace(authScreen(mode === "signup" ? "login" : "signup"))
          }
        >
          {mode === "signup" ? "Log in" : "Sign up"}
        </button>
      )}
    </Page>
  );
}
function recoveredScreen() {
  return screen("recovered", "You’re back", () => <RecoveredPage />);
}
function RecoveredPage() {
  const a = useApp();
  return (
    <Page>
      <div className="completion-disc">
        <CheckCircle size={70} weight="fill" />
      </div>
      <div className="page-intro">
        <SingleLineHeading>
          Back on your
          {" "}
          wavelength.
        </SingleLineHeading>
      </div>
      <Primary onClick={a.goHome}>
        My channels
        
      </Primary>
      <p className="fine-print">
        Recovery preview complete. Your channels are restored from this
        browser.
      </p>
    </Page>
  );
}

type PermissionKind = "microphone" | "notifications";
function permissionScreen(kind: PermissionKind, onboarding = false) {
  return screen(
    `permission-${kind}`,
    kind === "microphone" ? "Make yourself heard" : "Stay in the loop",
    () => <PermissionPage kind={kind} onboarding={onboarding} />,
  );
}
function PermissionPage({
  kind,
  onboarding,
}: {
  kind: PermissionKind;
  onboarding: boolean;
}) {
  const a = useApp(),
    flow = useFlow();
  const [denied, setDenied] = useState(atlasInitial("denied", false));
  const mic = kind === "microphone";
  const next = () => {
    if (!onboarding) {
      flow.pop();
      return;
    }
    if (mic) {
      a.update((s) => ({ ...s, onboarding: "notifications" }));
      flow.replace(permissionScreen("notifications", true));
    } else {
      a.update(finishOnboarding);
      a.goHome();
    }
  };
  return (
    <Page>
      <div className={`permission-art ${denied ? "denied" : ""}`}>
        <span className="permission-orbit" />
        <span className="permission-orbit second" />
        {mic ? (
          denied ? (
            <MicrophoneSlash size={72} weight="fill" />
          ) : (
            <Microphone size={72} weight="fill" />
          )
        ) : (
          <Bell size={72} weight="fill" />
        )}
      </div>
      <div className="page-intro">
        <SingleLineHeading>
          {denied ? (
            <>
              A little quiet
              {" "}
              is okay.
            </>
          ) : mic ? (
            <>
              A voice makes
              {" "}
              all the difference.
            </>
          ) : (
            <>
              Don’t miss
              {" "}
              your people.
            </>
          )}
        </SingleLineHeading>
        <p>
          {denied
            ? mic
              ? "You can still listen. Enable your microphone whenever you’re ready to talk."
              : "Your channels are still here. You can turn reminders on later."
            : mic
              ? "Microphone access lets you talk while you hold the button. Release it and your turn ends."
              : "Get a gentle nudge when a friend wants to spend a moment together."}
        </p>
      </div>
      {denied && (
        <div className="permission-path">
          <GearSix size={22} />
          <span>
            iPhone Settings → Apps → Bemi →{" "}
            {mic ? "Microphone" : "Notifications"}
          </span>
        </div>
      )}
      <Primary
        onClick={() => {
          if (mic) a.setMicrophone(true);
          else pref(a, "notify", true);
          next();
        }}
      >
        {denied
          ? "Preview access enabled"
          : mic
            ? "Enable microphone"
            : "Enable notifications"}
        
      </Primary>
      <button
        className="text-button full-width"
        onClick={() => {
          if (mic) a.setMicrophone(false);
          else pref(a, "notify", false);
          next();
        }}
      >
        {mic ? "Not now" : "Not now"}
      </button>
      {!denied && (
        <button
          className="outline-button full-width"
          onClick={() => {
            if (mic) a.setMicrophone(false);
            else pref(a, "notify", false);
            setDenied(true);
          }}
        >
          Preview denied access
        </button>
      )}
    </Page>
  );
}
function permissionsScreen() {
  return screen("permissions", "App permissions", () => <PermissionsPage />);
}
function PermissionsPage() {
  const a = useApp(),
    flow = useFlow();
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>
          Open doors.
          {" "}
          Your choice.
        </SingleLineHeading>
      </div>
      <div className="settings-group">
        <SettingRow navigation
          icon={<Microphone size={24} />}
          title="Microphone"
          detail={a.microphone ? "Enabled in preview" : "Listening only"}
          onClick={() => flow.push(permissionScreen("microphone"))}
        />
        <SettingRow navigation
          icon={<Bell size={24} />}
          title="Notifications"
          detail={
            a.store.preferences.notify
              ? "Reminders on in preview"
              : "Reminders off"
          }
          onClick={() => flow.push(permissionScreen("notifications"))}
        />
      </div>
      <div className="private-note">
        <LockKey size={26} />
        <div>
          <strong>No contacts required.</strong>
          <p>
            Invite your people with a channel code. Your address book stays
            yours.
          </p>
        </div>
      </div>
    </Page>
  );
}
function accountScreen() {
  return screen("account", "Account & access", () => <AccountPage />);
}
function AccountPage() {
  const a = useApp(),
    flow = useFlow();
  const [confirm, setConfirm] = useState(atlasInitial("logoutConfirm", false));
  return (
    <Page>
      <div className="page-intro">
        <Avatar id="jamie" size={80} />
        <SingleLineHeading>
          Your place
          {" "}
          in the circle.
        </SingleLineHeading>
        <p className="email-label">
          {a.store.accountEmail === "apple-demo@example.com" ? "apple@example.com" : a.store.accountEmail || "You’re exploring as a guest."}
        </p>
      </div>
      <div className="settings-group">
        <SettingRow navigation
          icon={<LockKey size={23} />}
          title={
            a.store.accountEmail
              ? "Sign in with another email"
              : "Set up your account"
          }
          onClick={() =>
            flow.push(authScreen(a.store.accountEmail ? "login" : "signup"))
          }
        />
        <SettingRow navigation
          icon={<ArrowClockwise size={23} />}
          title="Recover access"
          detail="Find your way back with email."
          onClick={() => flow.push(authScreen("recover"))}
        />
      </div>
      <div className="account-actions">
        <button
          className="outline-button account-action"
          onClick={() => setConfirm(true)}
        >
          <SignOut size={23} />
          Log out
        </button>
        <button
          className="outline-button account-action account-action-delete"
          onClick={() => flow.push(deleteAccountScreen())}
        >
          <Trash size={23} />
          Delete account
        </button>
      </div>
      <p className="fine-print">
        Account actions are simulated. Your profile lives in this browser.
      </p>
      <BottomSheet
        open={confirm}
        onOpenChange={setConfirm}
        title="Heading out?"
        description="You’ll leave your active channel. Your local profile and channels will stay here."
        snap={0.36}
      >
        <div className="sheet-actions">
          <Primary
            onClick={() => {
              a.leave();
              a.update((s) => ({ ...s, signedIn: false }));
              a.goWelcome();
            }}
          >
            Log out
          </Primary>
          <button
            className="outline-button full-width"
            onClick={() => setConfirm(false)}
          >
            Cancel
          </button>
        </div>
      </BottomSheet>
    </Page>
  );
}
function deleteAccountScreen() {
  return screen("delete-account", "Delete account", () => (
    <DeleteAccountPage />
  ));
}
function DeleteAccountPage() {
  const a = useApp();
  const [value, setValue] = useState(atlasInitial("deleteValue", ""));
  return (
    <Page>
      <div className="page-intro">
        <div className="page-symbol">
          <Trash size={35} />
        </div>
        <SingleLineHeading>
          Leaving
          {" "}
          the frequency?
        </SingleLineHeading>
        <p>
          This clears your profile, channels and preferences from this browser.
          It can’t be undone here.
        </p>
      </div>
      <div className="private-note">
        <Info size={24} />
        <div>
          <strong>Only data in this browser is affected.</strong>
          <p>No server account or other person’s data will be deleted.</p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value !== "DELETE") return;
          a.leave();
          a.forgetAccount();
          a.update(() => ({
            ...initialStore(),
            name: "New friend",
            channels: [],
            bio: "",
            accountEmail: undefined,
          }));
          a.setMicrophone(false);
          a.goWelcome();
          a.notify("Local data cleared.");
        }}
      >
        <Field
          label="Type DELETE to confirm"
          value={value}
          onChange={setValue}
          placeholder="DELETE"
          maxLength={6}
          autoCapitalize="characters"
        />
        <Primary
          type="submit"
          className="danger-button"
          disabled={value !== "DELETE"}
        >
          Delete local data
          <Trash size={20} />
        </Primary>
      </form>
    </Page>
  );
}

const legalContent = {
  privacy: [
    [
      "What this preview stores",
      "Your display name, bio, channels and preferences are saved in this browser. A sample email entered in the account flow is also saved locally. Avoid entering sensitive information.",
    ],
    [
      "Your voice",
      "This browser preview does not capture, transmit or store microphone audio. Talking, listening and permission states are simulated.",
    ],
    [
      "Your people",
      "The friends shown here are sample profiles. Invite codes and blocking demonstrate the intended experience; they do not connect real accounts.",
    ],
    [
      "Your choices",
      "You can edit your profile, pause listening and manage blocked sample profiles. Account & access → Delete account clears your local data.",
    ],
    [
      "Before the live app launches",
      "The live policy must identify the operating company, contact address, service providers, storage locations, retention periods and applicable user rights. This preview does not set those terms.",
    ],
  ],
  terms: [
    [
      "About this preview",
      "Bemi is a private walkie-talkie concept for friends. This build is an interactive demonstration. It does not provide a real account, email verification or live voice service.",
    ],
    [
      "Keep the circle kind",
      "The intended community rules prohibit harassment, threats, impersonation and sharing another person’s private information without permission.",
    ],
    [
      "Invitations and access",
      "The intended product uses private invitation codes. Share codes only with people you want in your channel, and reset an invitation when needed.",
    ],
    [
      "A little company, not emergency help",
      "Do not rely on this preview for urgent or emergency communications. Presence indicators and voice activity shown here are demonstrations.",
    ],
    [
      "Release terms still to come",
      "The operating entity, eligibility rules, jurisdiction, support contact and final service terms must be confirmed before release. This page is a product draft, not an agreement presented for acceptance.",
    ],
  ],
} as const;
function legalScreen(kind: "privacy" | "terms") {
  return screen(
    `legal-${kind}`,
    kind === "privacy" ? "Privacy Policy" : "User Agreement",
    () => <LegalPage kind={kind} />,
  );
}
function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const flow = useFlow();
  return (
    <Page className="legal-page">
      <div className="page-intro">
        <div className="page-symbol">{kind === "privacy" ? <ShieldCheck size={32} /> : <LockKey size={32} />}</div>
        <SingleLineHeading>{kind === "privacy" ? <>Privacy{" "}Policy</> : <>User{" "}Agreement</>}</SingleLineHeading>
        <span className="small-pill">Preview draft · November 9, 2026</span>
        <p>This document explains the prototype. Selecting the agreement control is a preview interaction, not acceptance of a live service contract.</p>
      </div>
      <div className="legal-sections">
        {legalContent[kind].map(([title, body], i) => (
          <section key={title}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <div><SingleLineHeading level={2}>{title}</SingleLineHeading><p>{body}</p></div>
          </section>
        ))}
      </div>
      <Primary onClick={() => flow.pop()}>Back</Primary>
    </Page>
  );
}
function reportScreen(name: string) {
  return screen("report", "Report a concern", () => <ReportPage name={name} />);
}
function channelReportScreen(channel: Channel) {
  return screen(`report-channel-${channel.id}`, "Report channel", () => <ReportPage name={channel.name} channel={channel} />);
}
function ReportPage({ name, channel }: { name: string; channel?: Channel }) {
  const flow = useFlow();
  const [reason, setReason] = useState(atlasInitial("reason", "")),
    [details, setDetails] = useState(atlasInitial("reportDetails", "")),
    [done, setDone] = useState(atlasInitial("reportDone", false));
  if (done)
    return (
      <Page>
        <div className="completion-disc">
          <ShieldCheck size={70} weight="fill" />
        </div>
        <div className="page-intro report-complete-copy">
          <SingleLineHeading>
            Your comfort
            {" "}
            comes first.
          </SingleLineHeading>
          <p>
            {channel ? "Channel report preview complete. Nothing was submitted or saved. You can return to the channel or leave at any time." : "Report preview complete. Nothing was submitted or saved. You can also block this person from their profile."}
          </p>
        </div>
        <Primary onClick={() => flow.pop()}>
          Back
          
        </Primary>
      </Page>
    );
  return (
    <Page>
      {channel && <div className="report-channel-target">
        <span>{channel.visibility === "public" ? <Radio size={25} /> : <LockKey size={25} />}</span>
        <div><strong>{name}</strong><small>{channel.visibility === "public" ? "Public" : "Private"} · Channel {String(channel.number).padStart(2, "0")}</small></div>
      </div>}
      {channel && <div className="report-reason-heading"><SingleLineHeading level={2}>Choose a reason</SingleLineHeading></div>}
      <div
        className="report-reasons"
        role="radiogroup"
        aria-label="Reason for reporting"
      >
        {(channel ? ["Harassment or hate", "Sexual or graphic content", "Violence or dangerous behavior", "Spam or scams", "Something else"] : [
          "Harassment or bullying",
          "Spam or unwanted contact",
          "Impersonation",
          "Something else",
        ]).map((r) => (
          <button
            key={r}
            role="radio"
            aria-checked={reason === r}
            onClick={() => setReason(r)}
          >
            <span>{r}</span>
            <span className={reason === r ? "selected" : ""}>
              
            </span>
          </button>
        ))}
      </div>
      <Field
        label="Anything else? (optional)"
        value={details}
        onChange={setDetails}
        placeholder="Tell us a little more…"
        maxLength={500}
        multiline
      />
      <Primary disabled={!reason} onClick={() => setDone(true)}>
        Preview report
        
      </Primary>
    </Page>
  );
}
function pageIndexScreen() {
  return screen("page-index", "Explore every screen", () => <PageIndex />);
}
function PageIndex() {
  const flow = useFlow(),
    a = useApp();
  const channelId = a.store.channels[0]?.id;
  const groups: [string, [string, () => FlowScreen][]][] = [
    [
      "01 / GETTING TOGETHER",
      [
        ["Welcome", welcomeScreen],
        ["Sign up", () => authScreen("signup")],
        ["Log in · Apple or email", () => authScreen("login")],
        ["Email login", () => emailAuthScreen("login")],
        ["Apple login preview", appleLoginScreen],
        [
          "Email verification",
          () => verifyScreen("friend@example.com", "signup"),
        ],
        ["Recover account", () => authScreen("recover")],
        ["Recovery complete", recoveredScreen],
        ["Set up profile", setupScreen],
      ],
    ],
    [
      "02 / YOUR FREQUENCY",
      [
        ["My channels", () => homeScreen],
        ["Public channels", () => mainScreen("public")],
        ["Live · discovery", () => mainScreen("live")],
        ["Color theme", themeScreen],
        [
          "Channel room",
          () => (channelId ? roomScreen(channelId) : createScreen()),
        ],
        ["Create channel", createScreen],
        ["Join with code", () => joinScreen()],
        [
          "Invite friends",
          () => (channelId ? inviteScreen(channelId) : createScreen()),
        ],
        [
          "Channel details",
          () => (channelId ? detailsScreen(channelId) : createScreen()),
        ],
        [
          "Edit channel",
          () => (channelId ? editChannelScreen(channelId) : createScreen()),
        ],
      ],
    ],
    [
      "03 / ON YOUR TERMS",
      [
        ["Your profile", profileScreen],
        ["Edit profile", editProfileScreen],
        ["Your people", () => friendsScreen()],
        ["Find friends", findFriendsScreen],
        ["Friend requests", () => friendsScreen("requests")],
        ["Friend suggestions", () => friendsScreen("suggestions")],
        ["Friend profile", () => friendProfileScreen("mia")],
        ["Private messages", () => directChatScreen("mia")],
        ["Video call", () => videoCallScreen("mia")],
        ["Sound & feel", audioScreen],
        ["Privacy & quiet time", privacyScreen],
        ["App permissions", permissionsScreen],
        ["Microphone access", () => permissionScreen("microphone")],
        ["Notifications", () => permissionScreen("notifications")],
        ["Account & access", accountScreen],
        ["Delete account", deleteAccountScreen],
        ["Report a concern", () => reportScreen("Mia")],
        ["Privacy policy", () => legalScreen("privacy")],
        ["User Agreement", () => legalScreen("terms")],
        ["Help", helpScreen],
        ["About Bemi", aboutScreen],
      ],
    ],
  ];
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>
          Every little
          {" "}
          connection.
        </SingleLineHeading>
        <p>Explore the screens and all the in-between moments.</p><a className="outline-button full-width" href="?view=atlas">All screens ↗</a>
      </div>
      {groups.map(([label, rows]) => (
        <section className="page-index-group" key={label}>
          <span className="eyebrow">{label}</span>
          <div className="settings-group">
            {rows.map(([title, route]) => (
              <SettingRow
                key={title}
                icon={null}
                title={title}
                onClick={() => {
                  if (title === "Channel room" && channelId) a.enter(channelId);
                  flow.push(route());
                }}
              />
            ))}
          </div>
        </section>
      ))}
    </Page>
  );
}

function EmptyChannelRoom({ channel }: { channel: Channel }) {
  const a = useApp(),
    flow = useFlow();
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [channel.code]);
  const connected = a.connection === "connected";
  const status =
    a.connection === "offline"
      ? "Offline"
      : a.connection === "connecting"
        ? "Tuning in…"
        : a.paused
          ? "Paused"
          : "Just you here";
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(channel.code);
      setCopied(true);
      a.notify("Invite code copied. Send it to a friend.");
    } catch {
      a.notify(`Your invite code is ${channel.code}`);
    }
  };
  return (
    <MobileScroll className="tuned-scroll room-scroll">
      <main className="room-content">
        <section className="radio-panel first-room-panel">
          <div className="room-meta">
            <span>
              <LockKey weight="fill" size={17} />
              Private
            </span>
            <span className="connection-indicator">
              <Dot muted={!connected || a.paused} />
              {status}
            </span>
            <Digits value={channel.number} />
          </div>
          <div className="first-room-people">
            <div className="first-room-self">
              <Portrait id="jamie" label={a.store.name} />
              <span>
                <Dot muted={!connected || a.paused} />
                You
                <small>
                  {!connected
                    ? "Connecting"
                    : a.paused
                      ? "Paused"
                      : "Here & ready"}
                </small>
              </span>
            </div>
            <span className="first-room-link" aria-hidden="true">
              ···
            </span>
            <button
              className="first-room-place"
              onClick={() => flow.push(inviteScreen(channel.id))}
              aria-label="Invite your first friend"
            >
              <UserPlus size={38} />
              <strong>
                Saved you
                <br />a spot.
              </strong>
              <span>Your friend goes here</span>
            </button>
          </div>
          <div className="first-room-message">
            <span className="first-room-ready">
              <CheckCircle size={14} weight="fill" />
              CHANNEL CREATED
            </span>
            <SingleLineHeading>
              Your channel.
              {" "}
              Their place, too.
            </SingleLineHeading>
            <p>
              No friends have joined yet.
              <br />
              Send a little invite. Let the company begin.
            </p>
          </div>
          <Primary onClick={() => flow.push(inviteScreen(channel.id))}>
            <UserPlus size={21} />
            Invite
            
          </Primary>
          <button
            className="first-room-code"
            onClick={copyCode}
            aria-label={
              copied ? "Invite code copied" : "Copy channel invite code"
            }
          >
            <span>
              <small>YOUR INVITE CODE</small>
              <strong>{channel.code}</strong>
            </span>
            <span>
              <Copy size={21} />
              <small>{copied ? "Copied" : "Copy"}</small>
            </span>
          </button>
          <div className="first-room-mic" aria-live="polite">
            <span className="first-room-mic-icon">
              <MicrophoneSlash size={24} weight="fill" />
            </span>
            <span>
              <strong>
                {a.connection === "offline"
                  ? "You’re offline"
                  : a.paused
                    ? "Listening paused"
                    : "Your mic can wait."}
              </strong>
              <small>
                {a.connection === "offline"
                  ? "Reconnect to listen when a friend joins."
                  : a.paused
                    ? "Resume listening whenever you’re ready."
                    : "Talk unlocks when a friend is listening."}
              </small>
            </span>
            <LockKey size={16} />
          </div>
          {a.connection === "offline" && (
            <button className="radio-recovery" onClick={a.reconnect}>
              Reconnect
              <ArrowClockwise size={16} />
            </button>
          )}
        </section>
      </main>
    </MobileScroll>
  );
}

function Suggestions() {
  const a = useApp(),
    flow = useFlow();
  const ids = suggestedPeople(a.store);
  return (
    <section role="tabpanel" aria-label="Friend suggestions">
      {ids.length ? (
        ids.map((id) => (
          <div className="search-person-card" key={id}>
            <FriendRow
              id={id}
              detail={`@${people[id].handle}`}
              onClick={() => flow.push(friendProfileScreen(id))}
            />
            <div className="search-person-action">
              <Primary
                onClick={() => {
                  a.friendAction(id, "send");
                  a.notify(
                    `Request to ${people[id].name} saved in this preview. Check Requests to cancel.`,
                  );
                }}
              >
                <UserPlus size={20} />
                Add friend
              </Primary>
            </div>
          </div>
        ))
      ) : (
        <div className="request-empty">
          <CheckCircle size={40} />
          <SingleLineHeading level={2}>You’re all caught up.</SingleLineHeading>
          <p>
            There are no new suggestions right now. Your sent requests are in
            Requests.
          </p>
        </div>
      )}
    </section>
  );
}
function themeScreen() {
  return screen("theme", "Color theme", () => <ThemeSettings />);
}
function ThemePicker() {
  const a = useApp();
  return (
    <div className="theme-options" role="group" aria-label="Color theme">
      {themes.map((t) => (
        <button
          key={t.id}
          aria-label={`${t.name} theme`}
          aria-pressed={(a.store.preferences.theme || "lavender") === t.id}
          onClick={() =>
            a.update((s) => ({
              ...s,
              preferences: { ...s.preferences, theme: t.id },
            }))
          }
        >
          <span style={{ background: t.color }}>
            
          </span>
          <small>{t.name}</small>
        </button>
      ))}
    </div>
  );
}
function ThemeSettings() {
  return (
    <Page>
      <div className="page-intro">
        <SingleLineHeading>Your kind of color.</SingleLineHeading>
      </div>
      <ThemePicker />
      <div className="theme-preview">
        <Radio size={42} weight="fill" />
        <SingleLineHeading level={2}>
          Same frequency.
          {" "}
          Your own feeling.
        </SingleLineHeading>
        <span className="theme-preview-label">
          Hold to talk <Microphone size={19} />
        </span>
      </div>
      <p className="fine-print">
        Your choice applies across Bemi and can be changed anytime.
      </p>
    </Page>
  );
}
// Carousel owns gestures and momentum. The app tracks the center and only
// aligns the chosen item once that motion has finished; no competing drag layer.
function FrequencyDial({
  value,
  onChange,
  activeId,
}: {
  value: number;
  onChange: (number: number) => void;
  activeId: string | null;
}) {
  const itemWidth = 70;
  const host = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  const current = useRef(value);
  const scrollSelection = useRef<number | null>(null);
  const [position, setPosition] = useState(() =>
    publicChannels.findIndex((c) => c.number === value),
  );
  change.current = onChange;
  current.current = value;
  const center = useCallback((index: number, smooth = true) => {
    const node = host.current?.querySelector<HTMLElement>(".frequency-dial");
    if (!node) return;
    node.scrollTo({
      left: index * itemWidth,
      behavior:
        smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth"
          : "instant",
    });
  }, []);
  useLayoutEffect(() => {
    const node = host.current?.querySelector<HTMLElement>(".frequency-dial");
    if (!node) return;
    let idle: ReturnType<typeof setTimeout>;
    const align = () => {
      // Wait for Carousel's own drag, momentum and rubber band to finish.
      if (
        node.dataset.dragging === "true" ||
        Math.abs(Number(node.dataset.overscroll || 0)) > 0.5
      ) {
        idle = setTimeout(align, 100);
        return;
      }
      const index = Math.max(
        0,
        Math.min(
          publicChannels.length - 1,
          Math.round(node.scrollLeft / itemWidth),
        ),
      );
      if (Math.abs(node.scrollLeft - index * itemWidth) > 0.75) center(index);
    };
    const onScroll = () => {
      const progress = Math.max(
        0,
        Math.min(publicChannels.length - 1, node.scrollLeft / itemWidth),
      );
      setPosition(progress);
      const selected = publicChannels[Math.round(progress)].number;
      scrollSelection.current = selected;
      if (selected !== current.current) change.current(selected);
      clearTimeout(idle);
      idle = setTimeout(align, 160);
    };
    const size = () => {
      node.style.setProperty(
        "--dial-edge",
        `${Math.max(0, (node.clientWidth - itemWidth) / 2)}px`,
      );
      center(
        publicChannels.findIndex((c) => c.number === current.current),
        false,
      );
    };
    size();
    node.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(size);
    observer.observe(node);
    return () => {
      clearTimeout(idle);
      node.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [center]);
  useEffect(() => {
    if (scrollSelection.current !== value)
      center(publicChannels.findIndex((c) => c.number === value));
  }, [value, center]);
  const select = (index: number) => {
    change.current(publicChannels[index].number);
    center(index);
  };
  return (
    <div className="frequency-dial-wrap" ref={host}>
      <span className="dial-selection-marker" aria-hidden="true" />
      <Carousel
        ariaLabel="Choose a public frequency"
        className="frequency-dial"
        contentClassName="frequency-dial-track"
      >
        {publicChannels.map((c, index) => {
          const distance = Math.min(2.5, Math.abs(index - position));
          return (
            <button
              key={c.id}
              className="frequency-option"
              aria-label={`Channel ${c.number}, ${c.unavailable ? "offline" : publicJoinError(c) ? "full" : `${channelListenerCount(c) + (activeId === c.id ? 1 : 0)} people here`}`}
              aria-pressed={c.number === value}
              onClick={() => select(index)}
              onKeyDown={(e) => {
                const next =
                  e.key === "ArrowLeft"
                    ? Math.max(0, index - 1)
                    : e.key === "ArrowRight"
                      ? Math.min(publicChannels.length - 1, index + 1)
                      : e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? publicChannels.length - 1
                          : null;
                if (next !== null) {
                  e.preventDefault();
                  select(next);
                  host.current
                    ?.querySelectorAll<HTMLButtonElement>(".frequency-option")
                    [next]?.focus({ preventScroll: true });
                }
              }}
            >
              <span
                className="frequency-option-face"
                style={{
                  transform: `scale(${1 - distance * 0.17})`,
                  opacity: 1 - distance * 0.3,
                  filter: `blur(${Math.max(0, distance - 0.25) * 0.7}px)`,
                }}
              >
                <b>{c.number}</b>
                <small>
                  {c.unavailable
                    ? "Offline"
                    : publicJoinError(c)
                      ? "Full"
                      : `${channelListenerCount(c) + (activeId === c.id ? 1 : 0)} here`}
                </small>
              </span>
            </button>
          );
        })}
      </Carousel>
      <span className="dial-instruction">Swipe to tune</span>
    </div>
  );
}

function LiveIndicator({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`live-badge${compact ? " live-badge-compact" : ""}`} aria-label="Live now">
      <span className="live-signal" aria-hidden="true"><i /><i /><i /><i /></span>
      {compact ? "LIVE" : "LIVE NOW"}
    </span>
  );
}

const livePreviews: { host: PersonId; title: string; category: string; viewers: number }[] = [
  { host: "mia", title: "Stay a little. Say hello.", category: "Just chatting", viewers: 128 },
  { host: "zoe", title: "One more song", category: "Music", viewers: 86 },
  { host: "alex", title: "No plans, just vibes", category: "Just chatting", viewers: 64 },
  { host: "noah", title: "The slow-down club", category: "Chill", viewers: 42 },
  { host: "leo", title: "Off-duty hours", category: "Chill", viewers: 37 },
];
function LiveHome() {
  const a = useApp();
  const [filter, setFilter] = useState(atlasInitial("liveFilter", "For you"));
  const available = livePreviews.filter((show) => !a.store.preferences.blocked.includes(show.host));
  const friendsLive = available.filter((show) => a.store.friends.includes(show.host));
  const shows = filter === "For you" ? available
    : filter === "Friends" ? friendsLive
    : available.filter((show) => show.category === filter);
  const featured = shows[0];
  const previewRoom = () => a.notify("Live rooms are coming soon. Explore the lineup for now.");
  return (
    <Page className="live-page">
      <Carousel className="live-filters" contentClassName="live-filter-options" ariaLabel="Browse live categories">
        {["For you", "Friends", "Music", "Chill"].map((category) => (
          <button key={category} aria-pressed={filter === category} onClick={() => setFilter(category)}>
            {category === "For you" && <Broadcast size={16} />}{category}
          </button>
        ))}
      </Carousel>
      {filter === "For you" && friendsLive.length > 0 && (
        <section className="live-friends-section" aria-label="Friends on air">
          <div className="live-section-heading"><SingleLineHeading level={2}>Friends on air</SingleLineHeading><Broadcast size={24} /></div>
          <Carousel contentClassName="live-friends-row" ariaLabel="Friends who are live">
            {friendsLive.map((show) => (
              <button className="live-friend" key={show.host} onClick={previewRoom}>
                <span className="live-avatar-ring"><Avatar id={show.host} size={46} /></span>
                <strong>{people[show.host].name}</strong><span className="live-friend-dot" aria-label="Live" />
              </button>
            ))}
          </Carousel>
        </section>
      )}
      {featured ? (
        <div className="live-feature-stack">
          <button className="live-feature" onClick={previewRoom} aria-label={`Preview ${people[featured.host].name}'s live: ${featured.title}`}>
            <div className="live-feature-top">
              <LiveIndicator />
              <span className="live-viewers" aria-label={`${featured.viewers} viewers`}><Eye size={17} /> {featured.viewers}</span>
            </div>
            <div className="live-feature-photo">
              <Portrait id={featured.host} />
              <span className="live-host-sticker">{people[featured.host].name}</span>
              <span className="live-category">{featured.category}</span>
            </div>
            <div className="live-feature-copy">
              <SingleLineHeading level={2}>{featured.title}</SingleLineHeading>
              <span className="live-watch-icon"><PlayCircle size={34} weight="fill" /></span>
            </div>
          </button>
        </div>
      ) : (
        <div className="live-empty">
          <Broadcast size={34} />
          <SingleLineHeading level={2}>A quiet moment.</SingleLineHeading>
          <p>{filter === "Friends" ? "None of your friends are live right now." : "No live moments here just yet."}</p>
          <button className="outline-button" onClick={() => setFilter("For you")}>Explore live</button>
        </div>
      )}
      {shows.length > 1 && (
        <section className="live-more-section" aria-label="More live streams">
          <div className="live-section-heading"><SingleLineHeading level={2}>More on air</SingleLineHeading><span>{shows.length - 1} live</span></div>
          <div className="live-card-grid">
            {shows.slice(1).map((show) => (
              <button className="live-card" key={show.host} onClick={previewRoom} aria-label={`Preview ${people[show.host].name}'s live: ${show.title}`}>
                <div className="live-card-photo">
                  <Portrait id={show.host} />
                  <LiveIndicator compact />
                  <span className="live-card-audience" aria-label={`${show.viewers} viewers`}><Eye size={15} /> {show.viewers}</span>
                  <strong className="live-card-host">{people[show.host].name}</strong>
                </div>
                <div className="live-card-copy"><h3>{show.title}</h3><span>{show.category}</span></div>
              </button>
            ))}
          </div>
        </section>
      )}
    </Page>
  );
}

function PublicChannels() {
  const a = useApp(),
    flow = useFlow(),
    keyboard = useKeyboard();
  const [number, setNumber] = useState(atlasInitial("publicNumber", 72));
  const [confirm, setConfirm] = useState(atlasInitial("publicConfirm", false));
  const c = publicChannels.find((c) => c.number === number)!;
  const unavailable = publicJoinError(c);
  const activeHere = a.activeId === c.id;
  const choose = (n: number) => {
    setNumber(n);
    keyboard.hide();
  };
  const join = () => {
    if (publicJoinError(c)) return;
    a.update((s) => joinPublicChannel(s, number));
    setConfirm(false);
    a.enter(c.id);
    flow.push(roomScreen(c.id));
  };
  return (
    <Page className="public-page">
      <section className="public-radio">
        <div className="public-radio-meta">
          <span>
            <Radio size={18} />
            PUBLIC FREQUENCY
          </span>
          <span>{c.unavailable ? "OFFLINE" : "OPEN AIR"}</span>
        </div>
        <div className="frequency-selector">
          <IconButton
            label="Previous public channel"
            onClick={() => choose(number === 70 ? 74 : number - 1)}
          >
            <ArrowLeft size={22} />
          </IconButton>
          <div>
            <Digits value={number} />
            <span>CHANNEL</span>
          </div>
          <IconButton
            label="Next public channel"
            onClick={() => choose(number === 74 ? 70 : number + 1)}
          >
            <ArrowRight size={22} />
          </IconButton>
        </div>
        <div className="frequency-people">
          {listeningMembers(c, a.store.preferences.blocked)
            .slice(0, 3)
            .map((id) => (
              <Avatar key={id} id={id} size={43} />
            ))}
          {channelListenerCount(c) > 3 && (
            <span className="frequency-extra">+{channelListenerCount(c) - 3}</span>
          )}
          {!channelListenerCount(c) && <Radio size={38} />}
        </div>
        <p className="frequency-count" aria-live="polite">
          {c.unavailable
            ? "Temporarily unavailable"
            : `${channelListenerCount(c) + (activeHere ? 1 : 0)} / ${c.capacity} people here`}
        </p>
        <Primary
          disabled={!!unavailable && !activeHere}
          onClick={() =>
            activeHere ? flow.push(roomScreen(c.id)) : setConfirm(true)
          }
        >
          {activeHere
            ? "Return"
            : c.unavailable
              ? "Unavailable"
              : unavailable
                ? "Channel full"
                : "Join"}
          
        </Primary>
      </section>
      <FrequencyDial value={number} onChange={choose} activeId={a.activeId} />
      <PublicSafetyNotice />
      <BottomSheet
        open={confirm}
        onOpenChange={setConfirm}
        title={`Join channel ${number}?`}
        description={
          a.activeId
            ? "You’ll leave your current live channel and tune in here."
            : "An open frequency for new voices."
        }
        snap={0.5}
      >
        <div className="public-join-note">
          <Radio size={37} />
          <h3>Everyone here can hear you.</h3>
          <p>
            Your microphone stays off until you hold to talk. Joining a channel
            doesn’t add anyone as a friend.
          </p>
        </div>
        <div className="sheet-actions">
          <Primary onClick={join}>
            Join 
          </Primary>
          <button
            className="outline-button full-width"
            onClick={() => setConfirm(false)}
          >
            Not now
          </button>
        </div>
      </BottomSheet>
    </Page>
  );
}
function PublicDetails({ channel: c }: { channel: Channel }) {
  const a = useApp();
  const [person, setPerson] = useState<PersonId | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        `Join me on Bemi · Public channel ${c.number}`,
      );
      a.notify("Channel number copied.");
    } catch {
      a.notify(`Share public channel ${c.number} with your people.`);
    }
  };
  return (
    <Page>
      <div className="channel-details-hero">
        <Digits value={c.number} />
        <SingleLineHeading>{c.name}</SingleLineHeading>
        <p>{c.description}</p>
        <span className="small-pill">
          <Radio size={16} />
          Public · up to {c.capacity} people
        </span>
      </div>
      <div className="quiet-note">
        <ShieldCheck size={24} />
        <p>
          Anyone can join by number. Speak kindly, take turns, and keep personal
          information private.
        </p>
      </div>
      <button className="outline-button full-width" onClick={copy}>
        <Copy size={20} />
        Copy number
      </button>
      <div className="section-heading">
        <h3>People here</h3>
        <span>
          {channelListenerCount(c) + (a.activeId === c.id ? 1 : 0)} / {c.capacity}
        </span>
      </div>
      <div className="settings-group">
        {a.activeId === c.id && (
          <div className="person-row">
            <Avatar id="jamie" />
            <span>
              <strong>{a.store.name}</strong>
              <small>You</small>
            </span>
          </div>
        )}
        {listeningMembers(c, a.store.preferences.blocked).map((id) => (
          <FriendRow
            key={id}
            id={id}
            detail={
              a.store.preferences.muted.includes(id)
                ? "Muted for you"
                : "Tap for member options"
            }
            onClick={() => setPerson(id)}
          />
        ))}
      </div>
      <p className="fine-print">
        Members aren’t added to your friends automatically.
      </p>
      <PersonSheet id={person} onClose={() => setPerson(null)} />
    </Page>
  );
}

// App-owned atlas route registry. Each frame has an isolated in-memory store.
function atlasRoute(store: Store): FlowScreen {
  const channel = atlasInitial("channelId", "night");
  const routes: Record<string, () => FlowScreen> = {
    welcome: welcomeScreen, login: () => authScreen("login"), email: () => emailAuthScreen("login"),
    signup: () => authScreen("signup"), recover: () => authScreen("recover"),
    verify: () => verifyScreen("friend@example.com", atlasInitial<AuthMode>("authMode", "signup")), recovered: recoveredScreen, setup: setupScreen,
    microphone: () => permissionScreen("microphone"), notifications: () => permissionScreen("notifications"),
    home: () => homeScreen, public: () => mainScreen("public"), live: () => mainScreen("live"),
    create: createScreen, join: () => joinScreen(), invite: () => inviteScreen(channel, atlasInitial("created", false)),
    details: () => detailsScreen(channel), "public-details": () => detailsScreen("public-72"), "edit-channel": () => editChannelScreen("night"),
    room: () => roomScreen(channel), "public-room": () => roomScreen(atlasInitial("channelId", "public-72")),
    friends: () => mainScreen("friends"), suggestions: () => mainScreen("friends", "suggestions"), requests: () => mainScreen("friends", "requests"),
    find: findFriendsScreen, friend: () => friendProfileScreen("mia"), safety: () => friendSafetyScreen("mia"),
    chat: () => directChatScreen("mia"), video: () => videoCallScreen("mia"),
    profile: profileScreen, "edit-profile": editProfileScreen, audio: audioScreen, privacy: privacyScreen, permissions: permissionsScreen,
    theme: themeScreen, coins: coinsScreen, history: coinHistoryScreen, account: accountScreen, delete: deleteAccountScreen,
    report: () => reportScreen("Mia"), "channel-report": () => channelReportScreen(store.channels.find(c=>c.id==="public-72")!),
    help: helpScreen, about: aboutScreen, terms: () => legalScreen("terms"), policy: () => legalScreen("privacy"),
  };
  return (routes[atlasCase!.route] || (() => homeScreen))();
}
