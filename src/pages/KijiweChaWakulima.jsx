import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BadgeCheck, CalendarDays, CheckCircle2, ImagePlus, Leaf, LockKeyhole,
  MessageCircle, Send, ShieldCheck, ThumbsUp, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import DashboardLayout from '../components/DashboardLayout';
import {
  bookAgronomistConsultation,
  createKijiwePost,
  fetchKijiwePosts,
  replyToKijiwePost,
  toggleKijiwePostLike,
  uploadKijiwePhoto,
} from '../services/kijiweService';
import './KijiweChaWakulima.css';

const CHANNELS = [
  {
    id: 'bei_na_masoko',
    title: 'Bei & Masoko',
    subtitle: 'Mabadilishano ya bei na mahitaji ya mazao sokoni.',
    short: 'Bei & Masoko',
  },
  {
    id: 'maswali_ya_kilimo',
    title: 'Maswali & Mbinu',
    subtitle: 'Uliza, jifunze, na shiriki mbinu bora za kilimo.',
    short: 'Maswali & Mbinu',
  },
  {
    id: 'kona_ya_bwana_shamba',
    title: 'Kona ya Bwana Shamba',
    subtitle: 'Pata mwongozo wa wataalamu wa ugani waliothibitishwa.',
    short: 'Bwana Shamba',
  },
];

function errorText(error, fallback) {
  return Object.values(error.response?.data?.errors || {}).flat()[0]
    || error.response?.data?.message
    || error.message
    || fallback;
}

function formatTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('sw-TZ', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function roleTitle(role) {
  if (role === 'bwana_shamba') return 'Bwana Shamba';
  if (role === 'buyer') return 'Mnunuzi';
  return 'Mkulima';
}

function PostComposer({ user, channel, onClose, onCreated, setNotice }) {
  const [form, setForm] = useState({ title: '', content: '', region: user?.region || '' });
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!photo?.preview) return undefined;
    return () => URL.revokeObjectURL(photo.preview);
  }, [photo]);

  const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }));
  const choosePhoto = event => {
    const file = event.target.files?.[0] || null;
    event.target.value = '';
    setError('');
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Picha isizidi 5MB.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Tumia picha ya JPEG, PNG au WebP.');
      return;
    }
    setPhoto({ file, preview: URL.createObjectURL(file) });
  };

  const submit = async event => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      setError('Jaza kichwa na maelezo ya chapisho.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const imageUrl = photo ? await uploadKijiwePhoto(photo.file) : null;
      const post = await createKijiwePost({
        channel,
        title: form.title.trim(),
        content: form.content.trim(),
        region: form.region.trim(),
        image_url: imageUrl,
      });
      onCreated(post);
      setNotice('Chapisho lako limeongezwa kwenye Kijiwe.');
      onClose();
    } catch (submitError) {
      console.error('Unable to create Kijiwe post.', submitError);
      setError(errorText(submitError, 'Imeshindikana kutuma chapisho. Jaribu tena.'));
    } finally {
      setBusy(false);
    }
  };

  return <section className="kijiwe-composer" aria-label="Andika chapisho">
    <div className="kijiwe-composer-head">
      <div><p>SHIRIKI NA JAMII</p><h2>Andika chapisho jipya</h2></div>
      <button type="button" className="kijiwe-icon-button" aria-label="Funga fomu" onClick={onClose}><X size={18} /></button>
    </div>
    <form onSubmit={submit}>
      {error && <p className="kijiwe-error" role="alert">{error}</p>}
      <label>Kichwa cha mada<input value={form.title} onChange={update('title')} maxLength={180} placeholder="Mfano: Bei ya mahindi imebadilikaje?" required /></label>
      <div className="kijiwe-form-row">
        <label>Mkoa<input value={form.region} onChange={update('region')} maxLength={120} placeholder="Mfano: Morogoro" /></label>
        <label>Kituo<input value={CHANNELS.find(item => item.id === channel)?.title || ''} readOnly /></label>
      </div>
      <label>Maelezo<textarea value={form.content} onChange={update('content')} maxLength={5000} rows={4} placeholder="Andika swali, uzoefu au taarifa ya soko..." required /></label>
      {photo && <div className="kijiwe-photo-preview"><img src={photo.preview} alt="Picha iliyoambatishwa" /><span>{photo.file.name}</span><button type="button" aria-label="Ondoa picha" onClick={() => setPhoto(null)}><X size={15} /></button></div>}
      <div className="kijiwe-composer-actions">
        <label className="kijiwe-attach-button"><ImagePlus size={16} /> Ambatisha picha<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} /></label>
        <button className="kijiwe-primary-button" type="submit" disabled={busy}>{busy ? 'Inatuma...' : <><Send size={15} /> Tuma chapisho</>}</button>
      </div>
    </form>
  </section>;
}

function ConsultationModal({ user, onClose, onBooked }) {
  const [form, setForm] = useState({ farmer_phone: user?.phone || '', topic: '', preferred_date: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await bookAgronomistConsultation(form);
      onBooked();
      onClose();
    } catch (bookingError) {
      console.error('Unable to book agronomist consultation.', bookingError);
      setError(errorText(bookingError, 'Imeshindikana kutuma ombi la miadi.'));
    } finally {
      setBusy(false);
    }
  };

  return <div className="kijiwe-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="kijiwe-modal" role="dialog" aria-modal="true" aria-labelledby="consultation-title">
      <div className="kijiwe-modal-head"><div className="kijiwe-modal-icon"><CalendarDays size={20} /></div><button type="button" className="kijiwe-icon-button" onClick={onClose} aria-label="Funga"><X size={18} /></button></div>
      <p className="kijiwe-eyebrow">MASHAMBANI NA WATAALAMU</p>
      <h2 id="consultation-title">Weka Miadi na Bwana Shamba</h2>
      <p className="kijiwe-modal-copy">Tuma ombi lako. Afisa ugani atawasiliana nawe kuthibitisha muda wa ushauri.</p>
      <form onSubmit={submit}>
        {error && <p className="kijiwe-error" role="alert">{error}</p>}
        <label>Namba ya simu<input value={form.farmer_phone} onChange={update('farmer_phone')} maxLength={30} placeholder="+255..." required /></label>
        <label>Mada ya ushauri<textarea value={form.topic} onChange={update('topic')} maxLength={500} rows={3} placeholder="Eleza changamoto au mada unayotaka kujadili" required /></label>
        <label>Tarehe unayopendelea<input type="datetime-local" value={form.preferred_date} onChange={update('preferred_date')} required /></label>
        <button className="kijiwe-primary-button kijiwe-full-button" type="submit" disabled={busy}>{busy ? 'Inatuma ombi...' : 'Tuma ombi la miadi'}</button>
      </form>
    </section>
  </div>;
}

function UpgradeModal({ price, onClose, onLogin }) {
  return <div className="kijiwe-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="kijiwe-modal kijiwe-upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="kijiwe-modal-head"><div className="kijiwe-modal-icon"><LockKeyhole size={20} /></div><button type="button" className="kijiwe-icon-button" onClick={onClose} aria-label="Funga"><X size={18} /></button></div>
      <p className="kijiwe-eyebrow">KILIMO CHA KISASA PREMIUM</p>
      <h2 id="upgrade-title">Fungua Kona ya Bwana Shamba</h2>
      <p className="kijiwe-modal-copy">Huduma hii inaendelea kuwa wazi kwa wote kwa sasa. Itakapowashwa, ushauri wa moja kwa moja na uwezo wa kuchapisha vitahitaji usajili.</p>
      <div className="kijiwe-price-card"><strong>TZS {Number(price || 2000).toLocaleString('sw-TZ')}</strong><span>/ mwezi</span></div>
      <div className="kijiwe-payment-note"><ShieldCheck size={17} /><p><b>Malipo ya simu</b><br />M-Pesa, Tigo Pesa au Airtel Money. Pata namba rasmi ya biashara na maelekezo ya malipo kutoka Kilimo Cha Kisasa kabla ya kutuma fedha.</p></div>
      <div className="kijiwe-modal-actions"><button type="button" className="kijiwe-secondary-button" onClick={onClose}>Rudi kwenye mijadala</button>{onLogin && <button type="button" className="kijiwe-primary-button" onClick={onLogin}>Ingia / Jisajili</button>}</div>
    </section>
  </div>;
}

function ForumPost({ post, user, onLike, onReply, onLogin, likeBusy }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');
  const authorRole = roleTitle(post.author_role);

  const submitReply = async event => {
    event.preventDefault();
    if (!user) {
      onLogin();
      return;
    }
    if (!replyText.trim()) return;
    setReplyBusy(true);
    setReplyError('');
    try {
      await onReply(post.id, replyText.trim());
      setReplyText('');
    } catch (error) {
      setReplyError(errorText(error, 'Imeshindikana kujibu chapisho.'));
    } finally {
      setReplyBusy(false);
    }
  };

  return <article className="kijiwe-post-card">
    <div className="kijiwe-post-author">
      <span className="kijiwe-avatar">{String(post.author_name || 'M').trim().charAt(0).toUpperCase()}</span>
      <div className="kijiwe-author-details"><strong>{post.author_name || 'Mkulima'}</strong><span>{authorRole}{post.region ? ` · ${post.region}` : ''} · {formatTime(post.created_at)}</span></div>
      {post.is_verified_agronomist && <span className="kijiwe-verified"><BadgeCheck size={14} /> Bwana Shamba Aliyethibitishwa</span>}
    </div>
    <h3>{post.title}</h3>
    <p className="kijiwe-post-content">{post.content}</p>
    {post.image_url && <a className="kijiwe-post-image-link" href={post.image_url} target="_blank" rel="noreferrer"><img className="kijiwe-post-image" src={post.image_url} alt="Picha iliyoambatanishwa na chapisho" loading="lazy" /></a>}
    <div className="kijiwe-post-actions">
      <button type="button" className={post.liked_by_user ? 'liked' : ''} disabled={likeBusy} onClick={() => onLike(post.id)} aria-pressed={Boolean(post.liked_by_user)} aria-label={`Penda chapisho, likes ${post.likes_count || 0}`}><ThumbsUp size={15} /> Penda <span>{post.likes_count || 0}</span></button>
      <button type="button" onClick={() => setReplyOpen(open => !open)}><MessageCircle size={15} /> Majibu <span>{post.replies_count || 0}</span></button>
    </div>
    {(post.replies || []).length > 0 && <div className="kijiwe-replies">
      {post.replies.map(reply => <div className="kijiwe-reply" key={reply.id}>
        <span className="kijiwe-reply-avatar">{String(reply.author_name || 'M').trim().charAt(0).toUpperCase()}</span>
        <div><div className="kijiwe-reply-byline"><strong>{reply.author_name}</strong>{reply.is_verified_agronomist && <BadgeCheck size={13} />}<small>{roleTitle(reply.author_role)} · {formatTime(reply.created_at)}</small></div><p>{reply.content}</p></div>
      </div>)}
      {Number(post.replies_count) > post.replies.length && <small className="kijiwe-more-replies">Majibu {post.replies.length} ya hivi karibuni yanaonyeshwa.</small>}
    </div>}
    {replyOpen && <form className="kijiwe-reply-form" onSubmit={submitReply}>
      {!user && <p>Ingia ili kushiriki kwenye mjadala.</p>}
      {replyError && <p className="kijiwe-error" role="alert">{replyError}</p>}
      <textarea value={replyText} onChange={event => setReplyText(event.target.value)} rows={2} maxLength={3000} placeholder="Andika jibu lenye msaada..." aria-label="Jibu lako" />
      <button className="kijiwe-primary-button" type="submit" disabled={replyBusy || !replyText.trim()}>{replyBusy ? 'Inatuma...' : 'Jibu'}</button>
    </form>}
  </article>;
}

export default function KijiweChaWakulima() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [channel, setChannel] = useState('bei_na_masoko');
  const [posts, setPosts] = useState([]);
  const [feature, setFeature] = useState({ is_enabled: false, monthly_price_tzs: 2000 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [likeBusyIds, setLikeBusyIds] = useState([]);
  const isPremium = Boolean(user?.is_premium);
  const isLocked = Boolean(feature.is_enabled && !isPremium);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchKijiwePosts(channel, isPremium);
      setPosts(result.posts);
      setFeature(result.feature);
    } catch (loadError) {
      console.error('Unable to load Kijiwe posts.', loadError);
      setError(errorText(loadError, 'Imeshindikana kupakia mijadala. Jaribu tena.'));
      if (loadError.response?.data?.feature) setFeature(loadError.response.data.feature);
    } finally {
      setLoading(false);
    }
  }, [channel, isPremium]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => { void loadPosts(); });
    return () => cancelAnimationFrame(frame);
  }, [loadPosts]);

  const login = () => navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
  const openComposer = () => {
    if (!user) {
      login();
      return;
    }
    if (isLocked) {
      setUpgradeOpen(true);
      return;
    }
    setComposerOpen(true);
  };

  const chooseChannel = nextChannel => {
    if (nextChannel === 'kona_ya_bwana_shamba' && isLocked) {
      setUpgradeOpen(true);
      return;
    }
    setChannel(nextChannel);
    setRegionFilter('');
    setNotice('');
  };

  const addPost = post => setPosts(current => [post, ...current]);

  const addReply = async (postId, content) => {
    const reply = await replyToKijiwePost(postId, content);
    setPosts(current => current.map(post => post.id === postId
      ? { ...post, replies: [...(post.replies || []), reply].slice(-3), replies_count: Number(post.replies_count || 0) + 1 }
      : post));
    return reply;
  };

  const likePost = async postId => {
    if (!user) {
      login();
      return;
    }
    if (likeBusyIds.includes(postId)) return;
    setLikeBusyIds(current => [...current, postId]);
    try {
      const result = await toggleKijiwePostLike(postId);
      setPosts(current => current.map(post => post.id === postId
        ? { ...post, likes_count: result.likes_count, liked_by_user: result.liked }
        : post));
    } catch (likeError) {
      console.error('Unable to update Kijiwe like.', likeError);
      setError(errorText(likeError, 'Imeshindikana kupenda chapisho. Jaribu tena.'));
    } finally {
      setLikeBusyIds(current => current.filter(id => id !== postId));
    }
  };

  const bookConsultation = async () => {
    if (!user) {
      login();
      return;
    }
    if (isLocked) {
      setUpgradeOpen(true);
      return;
    }
    setConsultationOpen(true);
  };

  const filteredPosts = regionFilter
    ? posts.filter(post => String(post.region || '').toLowerCase().includes(regionFilter.toLowerCase()))
    : posts;
  const currentChannel = CHANNELS.find(item => item.id === channel) || CHANNELS[0];
  const view = <main className="kijiwe-page">
    <header className="kijiwe-hero">
      <div className="kijiwe-hero-copy">
        <p className="kijiwe-eyebrow"><Users size={14} /> JAMII YA WAKULIMA</p>
        <h1>Kijiwe cha Wakulima</h1>
        <p>Ungana na wakulima wenzako, badilishana taarifa za masoko na pata mwongozo wa kilimo kutoka kwa wataalamu.</p>
      </div>
      <div className="kijiwe-hero-art"><div className="kijiwe-hero-orbit"><Leaf size={52} /></div><span className="kijiwe-hero-chip"><ShieldCheck size={15} /> Maarifa yanayokua pamoja</span></div>
    </header>

    <div className={`kijiwe-status-banner${feature.is_enabled ? ' locked' : ''}`}>
      {feature.is_enabled ? <LockKeyhole size={17} /> : <CheckCircle2 size={17} />}
      <span>{feature.is_enabled ? 'Huduma hii ina mpango wa Premium.' : 'Huduma Hii ni Bure kwa Sasa (Ofa Maalum)'}</span>
      {!feature.is_enabled && <b>BURE</b>}
    </div>

    {notice && <div className="kijiwe-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Funga taarifa"><X size={15} /></button></div>}
    {error && <div className="kijiwe-error kijiwe-global-error" role="alert">{error}<button type="button" onClick={loadPosts}>Jaribu tena</button></div>}

    <section className="kijiwe-channel-section">
      <div className="kijiwe-section-heading"><div><p>MAJADILIANO YA JAMII</p><h2>Chagua kijiwe chako</h2></div>
        {channel === 'kona_ya_bwana_shamba' && !isLocked && <button type="button" className="kijiwe-outline-button" onClick={bookConsultation}><CalendarDays size={15} /> Weka Miadi na Bwana Shamba</button>}
      </div>
      <div className="kijiwe-channel-tabs" role="tablist" aria-label="Vituo vya kijiwe">
        {CHANNELS.map(item => <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={channel === item.id}
          className={`kijiwe-channel-tab${channel === item.id ? ' active' : ''}${item.id === 'kona_ya_bwana_shamba' && isLocked ? ' premium-locked' : ''}`}
          onClick={() => chooseChannel(item.id)}
        >
          <span>{item.title}</span>
          {item.id === 'kona_ya_bwana_shamba' && isLocked && <LockKeyhole size={13} />}
          {item.id === 'kona_ya_bwana_shamba' && !isLocked && <ShieldCheck size={14} />}
        </button>)}
      </div>
      <div className="kijiwe-channel-intro">
        <div><h3>{currentChannel.title}</h3><p>{currentChannel.subtitle}</p></div>
        {channel === 'kona_ya_bwana_shamba' && <button className="kijiwe-primary-button" type="button" onClick={bookConsultation}><CalendarDays size={15} /> Weka Miadi</button>}
      </div>
    </section>

    <section className="kijiwe-feed-section">
      <div className="kijiwe-feed-toolbar">
        <div><h2>Mijadala ya hivi karibuni</h2><p>{filteredPosts.length} {filteredPosts.length === 1 ? 'chapisho' : 'machapisho'}</p></div>
        <div className="kijiwe-feed-actions">
          <label className="kijiwe-region-filter"><span>Mkoa</span><input value={regionFilter} onChange={event => setRegionFilter(event.target.value)} placeholder="Tafuta mkoa" aria-label="Chuja kwa mkoa" /></label>
          <button type="button" className="kijiwe-primary-button" onClick={openComposer}><Send size={15} /> Shiriki mada</button>
        </div>
      </div>

      {composerOpen && <PostComposer user={user} channel={channel} onClose={() => setComposerOpen(false)} onCreated={addPost} setNotice={setNotice} />}

      {loading ? <div className="kijiwe-empty"><span className="kijiwe-spinner" /> Inapakia mijadala...</div>
        : filteredPosts.length === 0 ? <div className="kijiwe-empty"><span className="kijiwe-empty-icon"><MessageCircle size={24} /></span><h3>Bado hakuna chapisho hapa</h3><p>Kuwa wa kwanza kuanzisha mazungumzo kwenye {currentChannel.title}.</p><button className="kijiwe-primary-button" type="button" onClick={openComposer}>Anzisha mjadala</button></div>
          : <div className="kijiwe-post-list">{filteredPosts.map(post => <ForumPost
            key={post.id}
            post={post}
            user={user}
            onLike={likePost}
            onReply={addReply}
            onLogin={login}
            likeBusy={likeBusyIds.includes(post.id)}
          />)}</div>}
    </section>

    {consultationOpen && <ConsultationModal user={user} onClose={() => setConsultationOpen(false)} onBooked={() => setNotice('Ombi lako la miadi limepokelewa. Bwana Shamba atawasiliana nawe kuthibitisha muda.')} />}
    {upgradeOpen && <UpgradeModal price={feature.monthly_price_tzs} onClose={() => setUpgradeOpen(false)} onLogin={!user ? login : null} />}
  </main>;

  if (user) {
    return <DashboardLayout breadcrumb="Kijiwe cha Wakulima" activeAction="kijiwe">{view}</DashboardLayout>;
  }

  return <div className="kijiwe-public-shell">
    <header className="kijiwe-public-header"><Link to="/" className="kijiwe-public-brand"><span><Leaf size={18} /></span>Kilimo Cha Kisasa</Link><div><Link to="/login" state={{ from: '/kijiwe' }}>Ingia</Link><Link to="/register" className="kijiwe-public-join">Jiunge nasi</Link></div></header>
    {view}
  </div>;
}
