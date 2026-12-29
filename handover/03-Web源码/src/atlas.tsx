import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { groupDemoStore, initialStore, publicChannels, previewTopUp, voiceEffectCatalog, soundStickerCatalog, type Store } from './domain';
import './atlas.css';
import { atlasLabel } from './atlas-labels';

type Seeds = Record<string, unknown>;
export type AtlasCase = { id: string; group: string; title: string; route: string; seed: Seeds; data?: string; height?: number };
const ATLAS_SCREEN_HEIGHT = 844;
export const atlasCases: AtlasCase[] = [];
let nextAtlasId = 0;
function add(group: string, route: string, title: string, seed: Seeds = {}, data?: string, height?: number) {
  atlasCases.push({ id: `${route}-${++nextAtlasId}`, group, title, route, seed, data, height });
}
const auth = '01 · Welcome & authentication';
add(auth, 'welcome', 'Welcome · consent unchecked');
add(auth, 'welcome', 'Welcome · consent accepted', { agreed: true });
add(auth, 'login', 'Login · Apple & email');
add(auth, 'login', 'Login · consent accepted', { agreed: true });
for (const mode of ['email','signup','recover']) {
  add(auth, mode, `${mode} · empty`);
  add(auth, mode, `${mode} · ready to continue`, { email: 'friend@example.com', agreed: true });
  add(auth, mode, `${mode} · invalid email`, { email: 'friend@', agreed: true, authError: 'Enter a valid email address.' });
}
// Reserve retired Apple login previews 014 and 015 to keep later links stable.
nextAtlasId += 2;
for (const mode of ['signup','login','recover']) {
  add(auth, 'verify', `Verification · ${mode}`, { authMode: mode });
}
add(auth, 'verify', 'Verification · incorrect code', { code: '000000', verifyError: 'That code doesn’t look right. Try 123456 in this preview.' });
add(auth, 'verify', 'Verification · resend available', { cooldown: 0 });
add(auth, 'verify', 'Verification · account not found', { code: '123456', verifyError: 'No profile with this email is saved in this browser. Create an account to get started.' });
add(auth, 'recovered', 'Recovery complete');
add(auth, 'setup', 'Profile setup · empty');
add(auth, 'setup', 'Profile setup · ready', { setupName: 'Jamie', setupPhoto: true });
for (const kind of ['microphone','notifications']) {
  add(auth, kind, `${kind} · permission request`);
  add(auth, kind, `${kind} · permission denied`, { denied: true });
}
const channels = '02 · Channels & discovery';
add(channels, 'home', 'My channels · populated');
add(channels, 'home', 'My channels · empty', {}, 'empty');
add(channels, 'home', 'My channels · listening', { activeId: 'night' });
add(channels, 'home', 'My channels · paused', { activeId: 'night', paused: true });
add(channels, 'home', 'My channels · all members', { homeListeners: 'night' });
for (const number of [70,71,72,73,74]) add(channels, 'public', `Public ${number} · ${number===70?'empty':number===73?'full':number===74?'unavailable':'available'}`, { publicNumber: number });
add(channels, 'public', 'Switch active channel · confirmation', { publicConfirm: true, activeId: 'night' });
add(channels, 'live', 'Live · For you');
// Retire Friends (41), Music (42) and Chill (43) without changing other deep links.
nextAtlasId += 3;
add(channels, 'live', 'Live · no friends on air', { liveFilter: 'Friends' }, 'no-friends');
add(channels, 'create', 'Create channel · empty');
add(channels, 'create', 'Create channel · filled', { channelName: 'Weekend plans', description: 'A place to catch up.' });
add(channels, 'create', 'Create channel · validation', { touched: true });
add(channels, 'join', 'Join · enter code');
add(channels, 'join', 'Join · invalid code', { inviteCode: 'BAD123', joinError: 'That code doesn’t match a channel. Check it and try again.' });
add(channels, 'join', 'Join · channel found', { found: true });
add(channels, 'invite', 'Invite friends');
add(channels, 'invite', 'Channel created', { created: true });
add(channels, 'invite', 'Invite · copied code', { copied: true });
add(channels, 'details', 'Channel details · owner');
add(channels, 'details', 'Channel details · member', {}, 'member');
add(channels, 'details', 'Leave channel · confirmation', { leaveConfirm: true });
add(channels, 'public-details', 'Public channel information');
add(channels, 'edit-channel', 'Edit channel');
const rooms = '03 · Room states & controls';
for (const [label, seed, data] of [
  ['Ready', {}, undefined], ['Connecting', { connection: 'connecting' }, undefined], ['Offline', { connection: 'offline' }, undefined],
  ['Paused', { paused: true }, undefined], ['Microphone off', {}, 'mic-off'], ['Friend talking', { speaker: 'mia' }, undefined],
  ['Acquiring microphone', { acquiring: true }, undefined], ['Hold to talk · Transmitting', { talking: true, talkSeconds: 8 }, undefined],
  ['Nobody listening', {}, 'quiet'], ['Empty private channel', {}, 'empty-room'], ['Channel closed', { channelId: 'missing' }, undefined],
  ['All members', { showListeners: true }, undefined], ['Member actions', { roomPerson: 'alex' }, undefined],
  ['Block member confirmation', { roomPerson: 'alex', memberBlock: true }, undefined],
] as [string, Seeds, string | undefined][]) add(rooms, 'room', `Room · ${label}`, { activeId: 'night', ...seed }, data);
add(rooms, 'public-room', 'Public room · connected', { activeId: 'public-72' });
add(rooms, 'public-room', 'Public room · empty', { channelId: 'public-70', activeId: 'public-70' });
const fx = '04 · Voice effects & sound stickers';
// One representative selection; reserve retired IDs to preserve other review links.
for (const effect of voiceEffectCatalog) {
  if (effect.id === 'robot') add(fx, 'room', 'Voice effects · selected option', { activeId: 'night', effectsOpen: true, effect: effect.id, expandPicker: true });
  else nextAtlasId++;
}
add(fx, 'room', 'Voice effect · confirm purchase', { activeId: 'night', effectsOpen: true, effect: 'robot', effectsConfirm: true });
add(fx, 'room', 'Voice effect · insufficient coins', { activeId: 'night', effectsOpen: true, effect: 'robot' }, 'no-coins');
add(fx, 'room', 'Voice effect · audition error', { activeId: 'night', effectsOpen: true, audioError: true });
add(fx, 'room', 'Voice effect · active pass', { activeId: 'night', effectsOpen: true, effect: 'robot' }, 'active-effect');
for (const sticker of soundStickerCatalog) {
  if (sticker.id === 'clap') add(fx, 'room', 'Sound stickers · selected option', { activeId: 'night', stickersOpen: true, sticker: sticker.id, expandPicker: true });
  else nextAtlasId++;
}
add(fx, 'room', 'Sound sticker · insufficient coins', { activeId: 'night', stickersOpen: true }, 'no-coins');
add(fx, 'room', 'Sound sticker · paused', { activeId: 'night', stickersOpen: true, paused: true });
add(fx, 'room', 'Sound sticker · playback error', { activeId: 'night', stickersOpen: true, stickerError: 'Sound couldn’t play. Try again — no coins charged.' });
add(fx, 'room', 'Sound sticker · floating on page', { activeId: 'night', floating: true });
const friends = '05 · Friends & profiles';
add(friends, 'friends', 'Friends · populated');
add(friends, 'friends', 'Friends · empty', {}, 'no-friends');
add(friends, 'suggestions', 'Friend suggestions', { singleScreen: true }, 'no-friends');
add(friends, 'suggestions', 'Suggestions · all connected');
add(friends, 'requests', 'Requests · received & sent', {}, 'requests');
add(friends, 'requests', 'Requests · empty');
add(friends, 'find', 'Find friends · empty');
add(friends, 'find', 'Find friends · results', { query: 'mia' });
add(friends, 'find', 'Find friends · no results', { query: 'nobody123' });
for (const relation of ['friends','none','incoming','outgoing','blocked']) add(friends, 'friend', `Profile · ${relation}`, {}, `relation-${relation}`);
add(friends, 'friend', 'Profile · more options', { friendPanel: 'menu' });
add(friends, 'friend', 'Profile · block confirmation', { friendPanel: 'block' });
add(friends, 'friend', 'Profile · remove friend', { friendPanel: 'remove' });
add(friends, 'friend', 'Profile · invite to channel', { inviteFriend: true });
add(friends, 'safety', 'Friend privacy & safety');
const chat = '06 · Private messages & video calls';
add(chat, 'chat', 'Chat · conversation');
add(chat, 'chat', 'Chat · no messages', {}, 'empty-chat');
add(chat, 'chat', 'Chat · unavailable', {}, 'relation-blocked');
add(chat, 'chat', 'Chat · more options', { friendPanel: 'menu' });
add(chat, 'chat', 'Chat · draft', { draft: 'See you soon! 💜' });
// Retire the custom photo viewer, picker, and confirmation states (127–129).
nextAtlasId += 3;
add(chat, 'chat', 'Chat · emoji picker', { chatPanel: 'emoji' });
add(chat, 'chat', 'Chat · voice input', { voiceMode: true });
add(chat, 'chat', 'Chat · recording', { voiceMode: true, recording: true });
add(chat, 'chat', 'Chat · cancel recording', { voiceMode: true, recording: true, cancelling: true });
add(chat, 'chat', 'Chat · voice review', { chatPanel: 'voice' });
add(chat, 'video', 'Video · setup');
add(chat, 'video', 'Video · permissions', { videoPermissionDialog: true });
add(chat, 'video', 'Video · denied', { videoDenied: true });
add(chat, 'video', 'Video · ready', { videoPermission: true });
add(chat, 'video', 'Video · ringing', { videoPhase: 'ringing', videoPermission: true });
add(chat, 'video', 'Video · connected', { videoPhase: 'connected', videoPermission: true });
add(chat, 'video', 'Video · mic & camera off', { videoPhase: 'connected', videoMic: false, videoCamera: false });
for (const outcome of ['Call ended','Call cancelled','No answer','Call declined','Connection lost']) add(chat, 'video', `Video · ${outcome}`, { videoPhase: 'ended', videoOutcome: outcome });
add(chat, 'video', 'Video · friends only', {}, 'relation-none');
const settings = '07 · Settings, wallet & account';
add(settings, 'profile', 'Your space · sample profile');
add(settings, 'profile', 'Your space · initials avatar', {}, 'initials');
add(settings, 'edit-profile', 'Edit profile');
add(settings, 'audio', 'Sound & feel');
add(settings, 'privacy', 'Privacy & quiet time');
add(settings, 'permissions', 'App permissions · enabled');
add(settings, 'permissions', 'App permissions · disabled', {}, 'permissions-off');
for (const theme of ['lavender','peach','mint','blue','pink']) add(settings, 'theme', `Color theme · ${theme}`, {}, `theme-${theme}`);
add(settings, 'coins', 'Top up · selected option', { pack: 'p600' });
add(settings, 'coins', 'Top up · confirmation', { topupPanel: 'confirm' });
add(settings, 'coins', 'Top up · success', { topupPanel: 'success' }, 'topped-up');
add(settings, 'history', 'Coin activity · populated', {}, 'topped-up');
add(settings, 'history', 'Coin activity · empty', {}, 'no-coins');
add(settings, 'account', 'Account & access');
add(settings, 'account', 'Log out · confirmation', { logoutConfirm: true });
add(settings, 'delete', 'Delete account · confirmation');
add(settings, 'delete', 'Delete account · ready', { deleteValue: 'DELETE' });
const safety = '08 · Safety, help & legal';
add(safety, 'report', 'Report user · reasons');
add(safety, 'report', 'Report user · filled', { reason: 'Harassment or bullying', reportDetails: 'Unwanted messages in the channel.' });
add(safety, 'report', 'Report user · complete', { reportDone: true });
add(safety, 'channel-report', 'Report channel · reasons');
add(safety, 'channel-report', 'Report channel · complete', { reportDone: true });
add(safety, 'help', 'A little help');
add(safety, 'help', 'A little help · answers expanded', { helpExpanded: true });
add(safety, 'about', 'About Bemi');
add(safety, 'terms', 'User Agreement');
add(safety, 'policy', 'Privacy Policy');

// Additional secondary states are kept at the end to preserve existing review links.
add(channels, 'home', 'Color theme · quick picker', { themeOpen: true });
add(channels, 'join', 'Join · sign in required', { found: true }, 'signed-out');
// Retire missing-channel invite (181) and details (182); preserve later deep links.
nextAtlasId += 2;
add(channels, 'edit-channel', 'Edit channel · validation', { editChannelName: '' });
add(rooms, 'room', 'Member · muted', { activeId: 'night', roomPerson: 'mia' }, 'muted');
add(rooms, 'room', 'Member · blocked', { activeId: 'night', roomPerson: 'mia' }, 'relation-blocked');
add(rooms, 'room', 'Empty channel · paused', { activeId: 'night', paused:true }, 'empty-room');
add(rooms, 'room', 'Empty channel · offline', { activeId: 'night', connection:'offline' }, 'empty-room');
add(friends, 'friend', 'Invite friend · no channels', { inviteFriend:true }, 'no-channels');
add(friends, 'safety', 'Safety · block confirmation', { safetyBlock:true });
add(settings, 'audio', 'Sound & feel · disabled', {}, 'quiet-preferences');
add(settings, 'privacy', 'Privacy · quiet time & blocked people', {}, 'quiet-preferences');
add(settings, 'account', 'Account · no linked email', {}, 'no-email');
// Retire the five duplicate package-selection pages; keep subsequent links stable.
nextAtlasId += 5;
add(fx, 'room', 'Voice effect · sample playing', { activeId:'night', effectsOpen:true, effectPlaying:'robot' });
add(fx, 'room', 'Sound sticker · sample playing', { activeId:'night', stickersOpen:true, stickerPlaying:'laugh' });
add(fx, 'room', 'Sound sticker · sending', { activeId:'night', stickersOpen:true, stickerSending:true });
add(rooms, 'public-room', 'Public room · Hold to talk · Transmitting', { activeId:'public-72', talking:true, talkSeconds:8 });
const params = new URLSearchParams(location.search);
export const isAtlas = params.get('view') === 'atlas';
export const atlasCase = atlasCases.find(item => item.id === params.get('atlas'));
if (isAtlas || atlasCase) document.documentElement.dataset.atlas = isAtlas ? 'overview' : 'frame';
if (atlasCase?.seed.expandPicker) document.documentElement.dataset.atlasExpandPicker = 'true';
export function atlasInitial<T>(key: string, fallback: T): T {
  return (atlasCase && key in atlasCase.seed ? atlasCase.seed[key] : fallback) as T;
}
export function makeAtlasStore(): Store {
  let s = groupDemoStore();
  s.accountEmail = 'jamie@example.com';
  s.channels.push(...structuredClone(publicChannels));
  const data = atlasCase?.data;
  if (data === 'empty') s = { ...initialStore(), onboarding: 'ready', signedIn: true };
  if (data === 'no-friends') { s.friends = []; s.requests = []; }
  if (data === 'requests') { s.friends = ['mia']; s.requests = [{ personId:'alex', direction:'incoming' },{ personId:'noah', direction:'outgoing' }]; }
  if (data?.startsWith('relation-')) {
    const relation = data.slice(9);
    s.friends = relation === 'friends' ? ['mia'] : [];
    s.requests = relation === 'incoming' || relation === 'outgoing' ? [{personId:'mia',direction:relation}] : [];
    s.preferences.blocked = relation === 'blocked' ? ['mia'] : [];
  }
  if (data === 'quiet' || data === 'empty-room') s.channels[0] = { ...s.channels[0], listening: [], ...(data === 'empty-room' ? { members: [] } : {}) };
  if (data === 'member') s.channels[0].owner = false;
  if (data === 'mic-off' || data === 'permissions-off') s.microphoneAllowed = false;
  if (data === 'permissions-off') s.preferences.notify = false;
  if (data === 'no-coins') s.wallet = {balance:0, history:[]};
  if (data === 'active-effect') s.voiceEffects = { current:'robot', passes:{robot:Date.now()+1800000} };
  if (data === 'topped-up') s = previewTopUp(s,'p600','atlas-demo-topup',true);
  if (data === 'empty-chat') s.messages = {};
  if (data === 'signed-out') s.signedIn = false;
  if (data === 'no-channels') s.channels = [];
  if (data === 'no-email') s.accountEmail = undefined;
  if (data === 'muted') s.preferences.muted = ['mia'];
  if (data === 'quiet-preferences') s.preferences = { ...s.preferences, chimes:false, haptics:false, dnd:true, notify:false, blocked:['alex'] };
  if (data === 'initials') s.name = 'lili';
  if (data?.startsWith('theme-')) s.preferences.theme = data.slice(6) as Store['preferences']['theme'];
  return s;
}
export function AtlasFrameReporter() {
  useEffect(() => {
    if (!atlasCase) return;
    let last = 0;
    let disposed = false;
    const report = () => {
      if (disposed) return;
      const modalOpen = !!document.querySelector('.bottom-sheet, [role="dialog"], [role="alertdialog"]');
      const expandedPicker = atlasCase.seed.expandPicker ? document.querySelector<HTMLElement>('.bottom-sheet:has(.effects-grid, .sound-sticker-grid)') : null;
      const overflow = modalOpen ? 0 : Math.max(0, ...Array.from(document.querySelectorAll<HTMLElement>('[data-flow-current="true"] .mobile-scroll')).map(el => el.scrollHeight - el.clientHeight));
      const height = expandedPicker
        ? Math.max(ATLAS_SCREEN_HEIGHT, Math.ceil(140 + expandedPicker.getBoundingClientRect().height))
        : modalOpen || atlasCase.seed.singleScreen ? ATLAS_SCREEN_HEIGHT : Math.min(6000, Math.ceil(window.innerHeight + overflow));
      if (height !== last) { last = height; parent.postMessage({ type:'bemi-atlas-size', id:atlasCase.id, height }, location.origin); }
    };
    const observer = new MutationObserver(report);
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['data-state'] });
    const timer = window.setInterval(report, 1200);
    document.fonts.ready.then(report);
    return () => { disposed = true; observer.disconnect(); clearInterval(timer); };
  }, []);
  return null;
}
function AtlasTile({ item, scale }: { item: AtlasCase; scale:number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(item.height || ATLAS_SCREEN_HEIGHT);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const resize = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== 'bemi-atlas-size' || event.data.id !== item.id) return;
      if (Number.isFinite(event.data.height)) setHeight(Math.max(ATLAS_SCREEN_HEIGHT, Math.min(6000, event.data.height)));
    };
    window.addEventListener('message',resize); return () => window.removeEventListener('message',resize);
  }, [item.id]);
  return <article className="atlas-tile" style={{width:390*scale}}>
    <div className="atlas-tile-heading"><span>{item.id.split('-').at(-1)?.padStart(3,'0')}</span><h3>{atlasLabel(item.title)}</h3><a href={`?atlas=${item.id}`} target="_blank" rel="noreferrer" aria-label={`打开${atlasLabel(item.title)}`}>↗</a></div>
    <div className="atlas-frame-wrap" style={{height:height*scale}}>
      {!loaded && <span className="atlas-loading">正在加载预览…</span>}
      <iframe ref={frame} title={atlasLabel(item.title)} loading="lazy" src={`?atlas=${item.id}`} onLoad={() => setLoaded(true)} style={{width:390,height,transform:`scale(${scale})`}} />
    </div>
  </article>;
}
export function AtlasOverview() {
  const [query,setQuery] = useState('');
  const [scale,setScale] = useState(.7);
  const groups = [...new Set(atlasCases.map(item=>item.group))];
  const visible = atlasCases.filter(item=>!['video-135','video-137','video-138','friend-114','friend-116'].includes(item.id)).filter(item=>`${item.title} ${item.group} ${atlasLabel(item.title)} ${atlasLabel(item.group)}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="atlas-overview">
    <header className="atlas-toolbar"><div><span className="atlas-wordmark">Bemi</span><h1>全部页面与状态</h1><p>{atlasCases.length} 个视图 · 无手机框 · 完整展开</p></div><div className="atlas-controls"><input aria-label="搜索页面" placeholder="搜索页面或状态…" value={query} onChange={e=>setQuery(e.target.value)} /><label>缩放 <select aria-label="预览缩放" value={scale} onChange={e=>setScale(Number(e.target.value))}><option value="0.5">50%</option><option value="0.7">70%</option><option value="1">100%</option></select></label><a href="/">交互预览 ↗</a></div></header>
    <nav className="atlas-nav">{groups.map((group,i)=><a key={group} href={`#section-${i}`}>{atlasLabel(group)}</a>)}</nav>
    <div className="atlas-board">{groups.map((group,i)=>{ const items = visible.filter(item=>item.group===group); return items.length ? <section key={group} id={`section-${i}`}><div className="atlas-section-heading"><h2>{atlasLabel(group)}</h2><span>{items.length} 个视图</span></div><div className="atlas-grid" style={{'--atlas-width':`${390*scale}px`} as CSSProperties}>{items.map(item=><AtlasTile key={item.id} item={item} scale={scale} />)}</div></section> : null; })}{!visible.length && <p>没有找到匹配的页面。</p>}</div>
  </main>;
}
