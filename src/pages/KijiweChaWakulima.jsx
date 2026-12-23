import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BadgeCheck, CalendarDays, Clock3, Eye, Headphones, ImagePlus, Leaf, Lock, LockOpen,
  MapPin, MessageCircle, Phone, Send, Shield, ShieldCheck, Sprout, ThumbsUp, UserCheck, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import DashboardLayout from '../components/DashboardLayout';
import BrandLeafLoader from '../components/BrandLeafLoader';
import {
  fetchKijiweCommunities,
  fetchKijiweCommunityPosts,
  fetchKijiweExperts,
  bookAgronomistConsultation,
  createKijiwePost,
  fetchKijiwePosts,
  joinKijiweCommunity,
  replyToKijiwePost,
  toggleKijiwePostLike,
  uploadKijiwePhoto,
} from '../services/kijiweService';
import './KijiweChaWakulima.css';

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

function relativeAge(value) {
  if (!value) return 'muda haujulikani';
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000));
  if (days === 0) return 'leo';
  if (days === 1) return 'jana';
  return `siku ${days} zilizopita`;
}

function createdLabel(value) {
  return `Iliundwa ${relativeAge(value)}`;
}

function formatCount(value) {
  return Number(value || 0).toLocaleString('sw-TZ');
}

function roleTitle(role) {
  if (role === 'bwana_shamba') return 'Bwana Shamba';
  if (role === 'buyer') return 'Mnunuzi';
  return 'Mkulima';
}

function CommunityArtwork({ community, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);

  return <div className={`kijiwe-community-artwork ${className}`.trim()}>
    {community.image_url && !imageFailed
      ? <img src={community.image_url} alt={community.name} loading="lazy" onError={() => setImageFailed(true)} />
      : <span aria-hidden="true"><Sprout size={24} /></span>}
  </div>;
}

function PostComposer({ user, community, onClose, onCreated, setNotice }) {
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
        community_id: community.id,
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
        <label>Jamii<input value={community.name} readOnly /></label>
      </div>
      <label>Maelezo<textarea value={form.content} onChange={update('content')} maxLength={5000} rows={4} placeholder="Andika swali, uzoefu au taarifa ya soko..." required /></label>
      {photo && <div className="kijiwe-photo-preview"><img src={photo.preview} alt="Picha iliyoambatishwa" /><span>{photo.file.name}</span><button type="button" aria-label="Ondoa picha" onClick={() => setPhoto(null)}><X size={15} /></button></div>}
      <div className="kijiwe-composer-actions">
        <label className="kijiwe-attach-button"><ImagePlus size={16} /> Ambatisha picha<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} /></label>
        <button className="kijiwe-primary-button" type="submit" disabled={busy}>{busy ? <><BrandLeafLoader size={15} compact /> Inatuma...</> : <><Send size={15} /> Tuma chapisho</>}</button>
      </div>
    </form>
  </section>;
}

function CommunityDirectoryModal({ communities, loading, error, openingCommunityId, onClose, onSelect }) {
  return <div className="kijiwe-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="kijiwe-modal kijiwe-directory-modal" role="dialog" aria-modal="true" aria-labelledby="community-directory-title">
      <header className="kijiwe-directory-header">
        <div><p className="kijiwe-eyebrow">JAMII ZA WAKULIMA</p><h2 id="community-directory-title">Vijiwe na Jamii</h2><p>Chagua jamii iliyo wazi ili uingie kwenye mijadala yake.</p></div>
        <button type="button" className="kijiwe-icon-button" onClick={onClose} aria-label="Funga orodha"><X size={18} /></button>
      </header>
      {error && <p className="kijiwe-error" role="alert">{error}</p>}
      {loading ? <div className="kijiwe-directory-state"><BrandLeafLoader size={28} label="Inapakia jamii..." /></div>
        : communities.length === 0 ? <div className="kijiwe-directory-state">Hakuna jamii zilizoorodheshwa kwa sasa.</div>
          : <div className="kijiwe-community-directory-grid">
            {communities.map(community => <button
              key={community.id}
              type="button"
              className="kijiwe-community-directory-card"
              onClick={() => onSelect(community)}
              disabled={Boolean(community.is_private) || String(openingCommunityId) === String(community.id)}
              aria-label={`${community.is_private ? 'Jamii imefungwa' : 'Fungua jamii'}: ${community.name}`}
            >
              <CommunityArtwork community={community} className="kijiwe-community-directory-artwork" />
              <div className="kijiwe-community-directory-copy">
                <div className="kijiwe-community-directory-meta"><span>{community.category}</span><b className={community.is_private ? 'locked' : 'open'}>{community.is_private ? <><Lock size={12} /> Imefungwa</> : <><LockOpen size={12} /> Bure / Wazi</>}</b></div>
                <h3>{community.name}</h3>
                <p>{community.description}</p>
                <div className="kijiwe-community-stats">
                  <span title="Wanachama"><Users size={14} /> {formatCount(community.member_count)}</span>
                  <span title="Mijadala na majibu"><MessageCircle size={14} /> {formatCount(Number(community.discussion_count || 0) + Number(community.comment_count || 0))}</span>
                  <span title={formatTime(community.created_at)}><Clock3 size={14} /> {createdLabel(community.created_at)}</span>
                </div>
              </div>
            </button>)}
          </div>}
    </section>
  </div>;
}

function CommunityPreviewModal({ community, error, opening, openingAction, onClose, onJoin, onBrowse }) {
  const isLockedForUser = Boolean(community.is_private && !community.is_member);

  useEffect(() => {
    const closeOnEscape = event => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return <div
    className="kijiwe-community-preview-backdrop"
    onMouseDown={event => event.target === event.currentTarget && onClose()}
  >
    <section
      className="kijiwe-community-preview"
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-preview-title"
    >
      <span className="kijiwe-community-preview-handle" aria-hidden="true" />
      <button type="button" className="kijiwe-icon-button kijiwe-community-preview-close" onClick={onClose} aria-label="Funga dirisha">
        <X size={18} />
      </button>
      <CommunityArtwork community={community} className="kijiwe-community-preview-artwork" />
      <h2 id="community-preview-title">{community.name}</h2>
      <div className="kijiwe-community-preview-pills">
        <span className="category">{community.category}</span>
        <span className={community.is_private ? 'access locked' : 'access'}>
          {community.is_private ? <Lock size={13} /> : <LockOpen size={13} />}
          {community.is_private ? (community.is_member ? 'Mwanachama' : 'Imefungwa') : 'Bure / Wazi'}
        </span>
      </div>
      <p className="kijiwe-community-preview-description">{community.description}</p>
      <div className="kijiwe-community-preview-stats">
        <div><Users size={16} /><strong>{formatCount(community.member_count)}</strong><span>Wanachama</span></div>
        <div><MessageCircle size={16} /><strong>{formatCount(community.discussion_count)}</strong><span>Mijadala</span></div>
        <div><strong className="kijiwe-community-entry">{community.is_private ? 'Mwaliko' : 'Bure'}</strong><span>Kiingilio</span></div>
      </div>
      <div className="kijiwe-community-preview-expectation">
        {community.is_private ? <Lock size={16} /> : <LockOpen size={16} />}
        <div>
          <strong>Nini cha Kutarajia</strong>
          <p>{community.is_private
            ? 'Jamii hii inahitaji mwaliko kutoka kwa mwanachama.'
            : 'Wazi kwa wakulima wote — unaweza kujiunga mara moja na kuanza kushiriki.'}</p>
        </div>
      </div>
      {error && <p className="kijiwe-error" role="alert">{error}</p>}
      <div className="kijiwe-community-preview-actions">
        <button type="button" className="kijiwe-community-join-button" onClick={() => onJoin(community)} disabled={opening || isLockedForUser}>
          {openingAction === 'join' ? <><BrandLeafLoader size={16} compact /> Inajiunga...</> : community.is_member ? 'Fungua Kijiwe' : 'Jiunge na Kijiwe'}
        </button>
        <button type="button" className="kijiwe-community-browse-button" onClick={() => onBrowse(community)} disabled={opening || isLockedForUser}>
          {openingAction === 'browse' ? <><BrandLeafLoader size={16} compact /> Inafungua...</> : 'Fungua Bila Kujiunga'}
        </button>
      </div>
    </section>
  </div>;
}

function ExpertsDirectoryModal({ experts, loading, error, onClose, onConsult }) {
  const availability = {
    available: 'Inapatikana',
    busy: 'Anaendelea na ushauri',
    offline: 'Hapatikani kwa sasa',
  };

  return <div className="kijiwe-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="kijiwe-modal kijiwe-directory-modal" role="dialog" aria-modal="true" aria-labelledby="expert-directory-title">
      <header className="kijiwe-directory-header">
        <div><p className="kijiwe-eyebrow">WATAALAMU WALIOTHIBITISHWA</p><h2 id="expert-directory-title">Ongea na Mtaalamu</h2><p>Chagua Bwana Shamba ili uanze mazungumzo ya ushauri.</p></div>
        <button type="button" className="kijiwe-icon-button" onClick={onClose} aria-label="Funga orodha"><X size={18} /></button>
      </header>
      {error && <p className="kijiwe-error" role="alert">{error}</p>}
      {loading ? <div className="kijiwe-directory-state"><BrandLeafLoader size={28} label="Inatafuta wataalamu..." /></div>
        : experts.length === 0 ? <div className="kijiwe-directory-state">Hakuna Bwana Shamba aliyethibitishwa anayepatikana kwa sasa.</div>
          : <div className="kijiwe-expert-list">
            {experts.map(expert => <article className="kijiwe-expert-card" key={expert.id}>
              <div className="kijiwe-expert-avatar"><UserCheck size={22} /></div>
              <div className="kijiwe-expert-details">
                <h3>{expert.name}<BadgeCheck size={15} aria-label="Amethibitishwa" /></h3>
                <p>{expert.specialty || 'Utaalamu haujaainishwa'}</p>
                <div className="kijiwe-expert-meta">
                  {expert.phone
                    ? <a href={`tel:${expert.phone}`}><Phone size={13} /> {expert.phone}</a>
                    : <span><Phone size={13} /> Mawasiliano hayajawekwa</span>}
                  <span className={`kijiwe-expert-availability ${expert.availability_status || 'unknown'}`}><span />{availability[expert.availability_status] || 'Hali haijawekwa'}</span>
                </div>
              </div>
              <button type="button" className="kijiwe-primary-button" onClick={() => onConsult(expert)}>Uliza</button>
            </article>)}
          </div>}
    </section>
  </div>;
}

function ConsultationModal({ user, expert, onClose, onBooked }) {
  const [form, setForm] = useState({ farmer_phone: user?.phone || '', topic: '', preferred_date: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await bookAgronomistConsultation({ ...form, expert_id: expert.id });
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
      <h2 id="consultation-title">Uliza {expert.name}</h2>
      <p className="kijiwe-modal-copy">Eleza swali lako. Bwana Shamba aliyethibitishwa atawasiliana nawe kuhusu ushauri.</p>
      <form onSubmit={submit}>
        {error && <p className="kijiwe-error" role="alert">{error}</p>}
        <label>Namba ya simu<input value={form.farmer_phone} onChange={update('farmer_phone')} maxLength={30} placeholder="+255..." required /></label>
        <label>Mada ya ushauri<textarea value={form.topic} onChange={update('topic')} maxLength={500} rows={3} placeholder="Eleza changamoto au mada unayotaka kujadili" required /></label>
        <label>Tarehe unayopendelea<input type="datetime-local" value={form.preferred_date} onChange={update('preferred_date')} required /></label>
        <button className="kijiwe-primary-button kijiwe-full-button" type="submit" disabled={busy}>{busy ? <><BrandLeafLoader size={15} compact /> Inatuma ombi...</> : 'Tuma ombi la miadi'}</button>
      </form>
    </section>
  </div>;
}

function ForumPost({ post, communityName, user, onLike, onReply, onLogin, likeBusy }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');
  const viewCount = Number(post.views_count || 0);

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
    <div className="kijiwe-post-header">
      <strong className="kijiwe-post-author-handle">{post.author_name || 'Mkulima'}</strong>
      <div className="kijiwe-post-context">
        <span className="kijiwe-post-community">{communityName || 'Jumuiya ya Kijiwe'}</span>
        <time className="kijiwe-post-time" title={formatTime(post.created_at)}>{relativeAge(post.created_at)}</time>
      </div>
    </div>
    <h3>{post.title}</h3>
    <p className="kijiwe-post-content">{post.content}</p>
    {post.image_url && <a className="kijiwe-post-image-link" href={post.image_url} target="_blank" rel="noreferrer"><img className="kijiwe-post-image" src={post.image_url} alt="Picha iliyoambatanishwa na chapisho" loading="lazy" /></a>}
    <div className="kijiwe-post-actions">
      <button type="button" className={replyOpen ? 'comment-open' : ''} onClick={() => setReplyOpen(open => !open)} aria-expanded={replyOpen} aria-label={`Fungua maoni, ${post.replies_count || 0}`} title={`Maoni · ${post.replies_count || 0}`}><MessageCircle size={15} /><span>{formatCount(post.replies_count)}</span></button>
      <button type="button" className={post.liked_by_user ? 'liked' : ''} disabled={likeBusy} onClick={() => onLike(post.id)} aria-pressed={Boolean(post.liked_by_user)} aria-label={`Penda chapisho, ${post.likes_count || 0}`} title={`Penda chapisho · ${post.likes_count || 0}`}>
        {likeBusy ? <BrandLeafLoader size={15} compact /> : <ThumbsUp size={15} />}
        <span>{formatCount(post.likes_count)}</span>
      </button>
      <span className="kijiwe-post-view-count" title={`Mionekano · ${viewCount}`} aria-label={`Mionekano ${viewCount}`}><Eye size={15} /><span>{formatCount(viewCount)}</span></span>
    </div>
    {replyOpen && <div className="kijiwe-replies">
      {(post.replies || []).length === 0 && <p className="kijiwe-no-replies">Bado hakuna maoni. Anza mazungumzo.</p>}
      {(post.replies || []).map(reply => <div className="kijiwe-reply" key={reply.id}>
        <span className="kijiwe-reply-avatar">{String(reply.author_name || 'M').trim().charAt(0).toUpperCase()}</span>
        <div><div className="kijiwe-reply-byline"><strong>{reply.author_name}</strong>{reply.is_verified_agronomist && <BadgeCheck size={13} />}<small>{roleTitle(reply.author_role)} · {formatTime(reply.created_at)}</small></div><p>{reply.content}</p></div>
      </div>)}
      {Number(post.replies_count) > (post.replies || []).length && <small className="kijiwe-more-replies">Majibu {(post.replies || []).length} ya hivi karibuni yanaonyeshwa.</small>}
    </div>}
    {replyOpen && <form className="kijiwe-reply-form" onSubmit={submitReply}>
      {!user && <p>Ingia ili kushiriki kwenye mjadala.</p>}
      {replyError && <p className="kijiwe-error" role="alert">{replyError}</p>}
      <textarea value={replyText} onChange={event => setReplyText(event.target.value)} rows={2} maxLength={3000} placeholder="Andika jibu lenye msaada..." aria-label="Jibu lako" />
      <button className="kijiwe-primary-button" type="submit" disabled={replyBusy || !replyText.trim()}>{replyBusy ? <><BrandLeafLoader size={15} compact /> Inatuma...</> : 'Jibu'}</button>
    </form>}
  </article>;
}

export default function KijiweChaWakulima() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [communityError, setCommunityError] = useState('');
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [previewCommunity, setPreviewCommunity] = useState(null);
  const [openingCommunityId, setOpeningCommunityId] = useState(null);
  const [openingCommunityAction, setOpeningCommunityAction] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [communityDirectoryOpen, setCommunityDirectoryOpen] = useState(false);
  const [expertsDirectoryOpen, setExpertsDirectoryOpen] = useState(false);
  const [experts, setExperts] = useState([]);
  const [expertsLoading, setExpertsLoading] = useState(false);
  const [expertsError, setExpertsError] = useState('');
  const [consultationExpert, setConsultationExpert] = useState(null);
  const [likeBusyIds, setLikeBusyIds] = useState([]);
  const feedRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchKijiweCommunities()
      .then(result => {
        if (active) setCommunities(result);
      })
      .catch(loadError => {
        console.error('Unable to load Kijiwe communities.', loadError);
        if (active) setCommunityError(errorText(loadError, 'Imeshindikana kupakia jamii.'));
      })
      .finally(() => {
        if (active) setCommunitiesLoading(false);
      });
    return () => { active = false; };
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = activeCommunity
        ? await fetchKijiweCommunityPosts(activeCommunity.id)
        : await fetchKijiwePosts();
      setPosts(result.posts);
    } catch (loadError) {
      console.error('Unable to load Kijiwe posts.', loadError);
      setError(errorText(loadError, 'Imeshindikana kupakia mijadala. Jaribu tena.'));
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [activeCommunity]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => { void loadPosts(); });
    return () => cancelAnimationFrame(frame);
  }, [loadPosts]);

  const login = () => navigate('/login', { state: { from: `${location.pathname}${location.search}` } });

  const openCommunity = async (community, join = false) => {
    if (community.is_private && !community.is_member) {
      setNotice('Jamii hii imefungwa na inahitaji mwaliko wa mwanachama.');
      return;
    }
    if (join && !user) {
      setPreviewCommunity(null);
      login();
      return;
    }
    setOpeningCommunityId(community.id);
    setOpeningCommunityAction(join ? 'join' : 'browse');
    setCommunityError('');
    setError('');
    try {
      let selectedCommunity = community;
      if (join && user) {
        const membership = await joinKijiweCommunity(community.id);
        selectedCommunity = {
          ...community,
          is_member: true,
          member_count: membership?.member_count ?? community.member_count,
        };
        setCommunities(current => current.map(item => (
          String(item.id) === String(community.id) ? selectedCommunity : item
        )));
      }
      setActiveCommunity(selectedCommunity);
      setPreviewCommunity(null);
      setCommunityDirectoryOpen(false);
      setComposerOpen(false);
      setRegionFilter('');
      setNotice(join
        ? `Umejiunga na jamii ya ${community.short_name || community.name}.`
        : `Unaangalia mijadala ya ${community.short_name || community.name} bila kujiunga.`);
      requestAnimationFrame(() => feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (joinError) {
      console.error(join ? 'Unable to join Kijiwe community.' : 'Unable to open Kijiwe community feed.', joinError);
      setCommunityError(errorText(joinError, join
        ? 'Imeshindikana kujiunga na jamii.'
        : 'Imeshindikana kufungua mijadala ya jamii.'));
    } finally {
      setOpeningCommunityId(null);
      setOpeningCommunityAction(null);
    }
  };

  const openComposer = () => {
    if (!user) {
      login();
      return;
    }
    if (!activeCommunity) {
      setCommunityDirectoryOpen(true);
      return;
    }
    setComposerOpen(true);
  };

  const openExperts = async () => {
    setExpertsDirectoryOpen(true);
    setExpertsLoading(true);
    setExpertsError('');
    try {
      setExperts(await fetchKijiweExperts());
    } catch (loadError) {
      console.error('Unable to load verified Kijiwe experts.', loadError);
      setExpertsError(errorText(loadError, 'Imeshindikana kutafuta wataalamu.'));
    } finally {
      setExpertsLoading(false);
    }
  };

  const contactExpert = expert => {
    if (!user) {
      login();
      return;
    }
    setExpertsDirectoryOpen(false);
    setConsultationExpert(expert);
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

  const filteredPosts = regionFilter
    ? posts.filter(post => String(post.region || '').toLowerCase().includes(regionFilter.toLowerCase()))
    : posts;
  const view = <main className="kijiwe-page">
    <header className="kijiwe-hero">
      <div className="kijiwe-hero-copy">
          <p className="kijiwe-eyebrow"><Users size={14} /> JAMII YA WAKULIMA</p>
          <h1>Karibu Kijiwe cha Wakulima</h1>
          <p>Ungana na jamii za wakulima, uliza maswali na pata maarifa ya kilimo pamoja na wataalamu waliothibitishwa.</p>
      </div>
        <div className="kijiwe-hero-art" aria-hidden="true">
          <div className="kijiwe-hero-orbit"><Leaf size={52} /></div>
          <span className="kijiwe-hero-float kijiwe-hero-float-people"><Users size={20} /></span>
          <span className="kijiwe-hero-float kijiwe-hero-float-chat"><MessageCircle size={18} /></span>
          <span className="kijiwe-hero-float kijiwe-hero-float-sprout"><Sprout size={19} /></span>
          <span className="kijiwe-hero-chip"><ShieldCheck size={15} /> Maarifa yanayokua pamoja</span>
        </div>
    </header>

    <section className="kijiwe-trust-highlights" aria-label="Taarifa za Kijiwe">
        <article className="kijiwe-trust-card anonymous" title="Majina ya wachangiaji huonekana kwenye mijadala.">
          <Shield size={22} />
          <span>Majina Huonekana</span>
        </article>
        <article className="kijiwe-trust-card experts" title="Bwana Shamba waliothibitishwa pekee ndio wanaoorodheshwa.">
          <UserCheck size={22} />
          <span>Verified Experts</span>
          <small>Bwana Shamba</small>
        </article>
        <article className="kijiwe-trust-card support" title="Jamii za Kijiwe zinaweza kutembelewa wakati wowote.">
          <Headphones size={22} />
          <span>24/7 Support</span>
        </article>
    </section>

    <section className="kijiwe-communities-section" aria-labelledby="kijiwe-communities-title">
        <div className="kijiwe-communities-heading">
          <div><p>UNGANA NA WENGINE</p><h2 id="kijiwe-communities-title">Vijiwe na Jamii</h2></div>
          <button type="button" className="kijiwe-view-all" onClick={() => setCommunityDirectoryOpen(true)}>Tazama Zote</button>
        </div>
        {communityError && <p className="kijiwe-error" role="alert">{communityError}</p>}
        <div className="kijiwe-community-carousel" aria-label="Jamii za wakulima">
          {communitiesLoading
            ? <div className="kijiwe-carousel-loading"><BrandLeafLoader size={22} compact /> Inapakia jamii...</div>
            : communities.length === 0
              ? <div className="kijiwe-carousel-loading">Hakuna jamii zilizoorodheshwa kwa sasa.</div>
              : communities.map(community => <button
              type="button"
              className={`kijiwe-community-item${community.is_private ? ' locked' : ''}${String(openingCommunityId) === String(community.id) ? ' opening' : ''}`}
              key={community.id}
              onClick={() => setPreviewCommunity(community)}
              title={community.is_private ? 'Angalia taarifa za jamii iliyofungwa' : `Angalia ${community.name}`}
            >
              <span className="kijiwe-community-ring">
                <CommunityArtwork community={community} />
                <span className={`kijiwe-community-lock${community.is_private ? ' private' : ''}`} aria-hidden="true">
                  {community.is_private ? <Lock size={13} /> : <LockOpen size={13} />}
                </span>
              </span>
              <span className="kijiwe-community-short-name">{community.short_name || community.name}</span>
            </button>)}
        </div>
    </section>

    <section className="kijiwe-expert-banner">
        <div className="kijiwe-expert-banner-art" aria-hidden="true"><Sprout size={32} /><BadgeCheck size={17} /></div>
        <div className="kijiwe-expert-banner-copy">
          <p>USHAURI WA KITAALAMU</p>
          <h2>Ongea na Mtaalamu</h2>
          <span>Pata ushauri wa kitaalamu wa mazao, udongo, na mifugo moja kwa moja kutoka kwa Mabwana Shamba waliothibitishwa.</span>
        </div>
        <button type="button" className="kijiwe-primary-button" onClick={openExperts}>Explore</button>
    </section>

    <section className="kijiwe-feed-section" id="kijiwe-feed" ref={feedRef}>
      <div className="kijiwe-feed-toolbar">
          <div>
            <p className="kijiwe-feed-kicker">MAOMBI YA MSAADA YA HIVI KARIBUNI</p>
            <h2>Mijadala ya Hivi Karibuni</h2>
            <p>{activeCommunity ? activeCommunity.name : 'Mijadala yote'} · {filteredPosts.length} {filteredPosts.length === 1 ? 'chapisho' : 'machapisho'}</p>
          </div>
        <div className="kijiwe-feed-actions">
          <label className="kijiwe-region-filter" aria-label="Chuja kwa mkoa"><MapPin size={14} aria-hidden="true" /><input value={regionFilter} onChange={event => setRegionFilter(event.target.value)} placeholder="Tafuta mkoa" aria-label="Chuja kwa mkoa" /></label>
            {activeCommunity && <button type="button" className="kijiwe-secondary-button" onClick={() => setActiveCommunity(null)} title="Rudi kwenye mijadala yote">Mijadala yote</button>}
            <button type="button" className="kijiwe-primary-button" onClick={openComposer}><Send size={15} /> Uliza swali</button>
        </div>
      </div>

        {notice && <div className="kijiwe-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Funga taarifa"><X size={15} /></button></div>}
        {error && <div className="kijiwe-error kijiwe-global-error" role="alert">{error}<button type="button" onClick={loadPosts}>Jaribu tena</button></div>}

        {composerOpen && activeCommunity && <PostComposer user={user} community={activeCommunity} onClose={() => setComposerOpen(false)} onCreated={addPost} setNotice={setNotice} />}

      {loading ? <div className="kijiwe-empty"><BrandLeafLoader size={30} label="Inapakia mijadala..." /></div>
          : filteredPosts.length === 0 ? <div className="kijiwe-empty"><span className="kijiwe-empty-icon"><MessageCircle size={24} /></span><h3>{activeCommunity ? 'Bado hakuna ombi hapa' : 'Hakuna ombi jipya kwa sasa'}</h3><p>{activeCommunity ? `Kuwa wa kwanza kuuliza swali kwenye ${activeCommunity.name}.` : 'Fungua jamii ili uone mijadala yake au uanze swali jipya.'}</p><button className="kijiwe-primary-button" type="button" onClick={activeCommunity ? openComposer : () => setCommunityDirectoryOpen(true)}>{activeCommunity ? 'Uliza swali' : 'Chagua jamii'}</button></div>
          : <div className="kijiwe-post-list">{filteredPosts.map(post => <ForumPost
            key={post.id}
            post={post}
            communityName={communities.find(community => String(community.id) === String(post.community_id))?.short_name}
            user={user}
            onLike={likePost}
            onReply={addReply}
            onLogin={login}
            likeBusy={likeBusyIds.includes(post.id)}
          />)}</div>}
    </section>

    {previewCommunity && <CommunityPreviewModal
      community={previewCommunity}
      error={communityError}
      opening={String(openingCommunityId) === String(previewCommunity.id)}
      openingAction={String(openingCommunityId) === String(previewCommunity.id) ? openingCommunityAction : null}
      onClose={() => setPreviewCommunity(null)}
      onJoin={community => openCommunity(community, true)}
      onBrowse={community => openCommunity(community, false)}
    />}
    {communityDirectoryOpen && <CommunityDirectoryModal
      communities={communities}
      loading={communitiesLoading}
      error={communityError}
      openingCommunityId={openingCommunityId}
      onClose={() => setCommunityDirectoryOpen(false)}
      onSelect={community => openCommunity(community, true)}
    />}
    {expertsDirectoryOpen && <ExpertsDirectoryModal experts={experts} loading={expertsLoading} error={expertsError} onClose={() => setExpertsDirectoryOpen(false)} onConsult={contactExpert} />}
    {consultationExpert && <ConsultationModal user={user} expert={consultationExpert} onClose={() => setConsultationExpert(null)} onBooked={() => {
      setConsultationExpert(null);
      setNotice(`Ombi lako limetumwa kwa ${consultationExpert.name}.`);
    }} />}
  </main>;

  if (user) {
    return <DashboardLayout breadcrumb="Kijiwe cha Wakulima" activeAction="kijiwe">{view}</DashboardLayout>;
  }

  return <div className="kijiwe-public-shell">
    <header className="kijiwe-public-header"><Link to="/" className="kijiwe-public-brand"><span><Leaf size={18} /></span>Kilimo Cha Kisasa</Link><div><Link to="/login" state={{ from: '/kijiwe' }}>Ingia</Link><Link to="/register" className="kijiwe-public-join">Jiunge nasi</Link></div></header>
    {view}
  </div>;
}
