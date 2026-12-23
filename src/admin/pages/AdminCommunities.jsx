import { useCallback, useEffect, useState } from 'react';
import { MessageSquareText, Plus, ShieldAlert, Users } from 'lucide-react';
import {
  createAdminCommunity,
  deleteAdminComment,
  deleteAdminCommunity,
  deleteAdminDiscussion,
  fetchAdminCommunities,
  fetchAdminModeration,
  updateAdminCommunity,
} from '../../services/adminApi';
import {
  AdminButton,
  AdminLoading,
  AdminNotice,
  PageHeader,
} from '../components/controlCenterUi';
import { controlStyles } from '../components/controlCenterUtils';

const emptyCommunity = {
  name: '',
  short_name: '',
  category: '',
  description: '',
  image_url: '',
  is_private: false,
  entry_fee_tzs: 0,
  sort_order: 0,
};

export default function AdminCommunities() {
  const [communities, setCommunities] = useState([]);
  const [moderation, setModeration] = useState({ discussions: [], comments: [] });
  const [form, setForm] = useState(emptyCommunity);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [communityResponse, moderationResponse] = await Promise.all([
        fetchAdminCommunities(),
        fetchAdminModeration(),
      ]);
      setCommunities(communityResponse.data.data || []);
      setModeration({
        discussions: moderationResponse.data.discussions || [],
        comments: moderationResponse.data.comments || [],
      });
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia jamii na mijadala.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminCommunities(), fetchAdminModeration()])
      .then(([communityResponse, moderationResponse]) => {
        if (!active) return;
        setCommunities(communityResponse.data.data || []);
        setModeration({
          discussions: moderationResponse.data.discussions || [],
          comments: moderationResponse.data.comments || [],
        });
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia jamii na mijadala.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const editCommunity = (community) => {
    setEditingId(community.id);
    setForm({
      name: community.name || '',
      short_name: community.short_name || '',
      category: community.category || '',
      description: community.description || '',
      image_url: community.image_url || '',
      is_private: Boolean(community.is_private),
      entry_fee_tzs: community.entry_fee_tzs || 0,
      sort_order: community.sort_order || 0,
    });
  };

  const saveCommunity = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        entry_fee_tzs: Number(form.entry_fee_tzs || 0),
        sort_order: Number(form.sort_order || 0),
      };
      if (editingId) {
        await updateAdminCommunity(editingId, payload);
        setNotice('Taarifa za jamii zimesasishwa.');
      } else {
        await createAdminCommunity(payload);
        setNotice('Jamii mpya imeongezwa.');
      }
      setEditingId(null);
      setForm(emptyCommunity);
      await load();
    } catch (requestError) {
      const firstError = Object.values(requestError.response?.data?.errors || {}).flat()[0];
      setError(firstError || requestError.response?.data?.message || 'Imeshindikana kuhifadhi jamii.');
    } finally {
      setWorking(false);
    }
  };

  const removeCommunity = async (community) => {
    if (!window.confirm(`Una uhakika unataka kuondoa jamii ya "${community.name}"?`)) return;
    setWorking(true);
    setError('');
    try {
      await deleteAdminCommunity(community.id);
      setNotice('Jamii imeondolewa. Mijadala yake imehifadhiwa kwenye orodha ya jumla.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kuondoa jamii.');
    } finally {
      setWorking(false);
    }
  };

  const removeDiscussion = async (discussion) => {
    if (!window.confirm(`Ondoa mjadala wa "${discussion.title}"?`)) return;
    setWorking(true);
    setError('');
    try {
      await deleteAdminDiscussion(discussion.id);
      setNotice('Mjadala umeondolewa.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kuondoa mjadala.');
    } finally {
      setWorking(false);
    }
  };

  const removeComment = async (comment) => {
    if (!window.confirm('Ondoa maoni haya?')) return;
    setWorking(true);
    setError('');
    try {
      await deleteAdminComment(comment.id);
      setNotice('Maoni yameondolewa.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kuondoa maoni.');
    } finally {
      setWorking(false);
    }
  };

  return <section style={controlStyles.page}>
    <PageHeader title="Vijiwe na Jamii" subtitle="Dhibiti jamii za wazi au binafsi na simamia maudhui yanayokiuka kanuni." />
    <AdminNotice error={Boolean(error)}>{error || notice}</AdminNotice>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 16px', color: '#124c34', fontSize: 18 }}>{editingId ? 'Hariri Jamii' : 'Ongeza Jamii'}</h2>
      <form onSubmit={saveCommunity} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <label style={controlStyles.label}>Jina la jamii<input required maxLength={180} style={controlStyles.input} value={form.name} onChange={(event) => updateField('name', event.target.value)} /></label>
        <label style={controlStyles.label}>Jina fupi<input maxLength={80} style={controlStyles.input} value={form.short_name} onChange={(event) => updateField('short_name', event.target.value)} /></label>
        <label style={controlStyles.label}>Kategoria<input required maxLength={80} style={controlStyles.input} value={form.category} onChange={(event) => updateField('category', event.target.value)} /></label>
        <label style={controlStyles.label}>Kiungo cha picha<input type="url" style={controlStyles.input} value={form.image_url} onChange={(event) => updateField('image_url', event.target.value)} /></label>
        <label style={controlStyles.label}>Nafasi ya kuonyesha<input type="number" min="0" style={controlStyles.input} value={form.sort_order} onChange={(event) => updateField('sort_order', event.target.value)} /></label>
        <label style={{ ...controlStyles.label, display: 'flex', alignItems: 'center', gap: 9, paddingTop: 24 }}>
          <input type="checkbox" checked={form.is_private} onChange={(event) => updateField('is_private', event.target.checked)} /> Jamii binafsi / ya kulipia
        </label>
        {form.is_private && <label style={controlStyles.label}>Ada ya kuingia (TSh)<input type="number" min="0" step="1" style={controlStyles.input} value={form.entry_fee_tzs} onChange={(event) => updateField('entry_fee_tzs', event.target.value)} /></label>}
        <label style={{ ...controlStyles.label, gridColumn: '1 / -1' }}>Maelezo<textarea required rows={3} style={{ ...controlStyles.input, minHeight: 82, resize: 'vertical' }} value={form.description} onChange={(event) => updateField('description', event.target.value)} /></label>
        <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1', justifyContent: 'flex-end' }}>
          {editingId && <AdminButton secondary onClick={() => { setEditingId(null); setForm(emptyCommunity); }}>Ghairi</AdminButton>}
          <AdminButton type="submit" disabled={working}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><Plus size={15} />{working ? 'Inahifadhi...' : editingId ? 'Hifadhi Mabadiliko' : 'Ongeza Jamii'}</span></AdminButton>
        </div>
      </form>
    </section>

    {loading ? <AdminLoading /> : <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 14px', color: '#124c34', fontSize: 18 }}>Jamii Zilizosajiliwa</h2>
      <div style={controlStyles.tableWrap}>
        <table style={controlStyles.table}>
          <thead><tr>{['Jamii', 'Aina ya Ufikiaji', 'Wanachama', 'Mijadala', 'Vitendo'].map((title) => <th key={title} style={controlStyles.th}>{title}</th>)}</tr></thead>
          <tbody>{communities.length ? communities.map((community) => <tr key={community.id}>
            <td style={controlStyles.td}><strong>{community.name}</strong><div style={{ color: '#7b9086', fontSize: 11 }}>{community.category}</div></td>
            <td style={controlStyles.td}>{community.is_private ? `Binafsi · ${Number(community.entry_fee_tzs || 0).toLocaleString('sw-TZ')} TSh` : 'Bure / Wazi'}</td>
            <td style={controlStyles.td}><span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}><Users size={14} />{community.member_count}</span></td>
            <td style={controlStyles.td}><span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}><MessageSquareText size={14} />{community.discussion_count}</span></td>
            <td style={controlStyles.td}><div style={{ display: 'flex', gap: 7 }}><AdminButton secondary onClick={() => editCommunity(community)}>Hariri</AdminButton><AdminButton danger disabled={working} onClick={() => removeCommunity(community)}>Ondoa</AdminButton></div></td>
          </tr>) : <tr><td style={controlStyles.td} colSpan={5}>Hakuna jamii zilizosajiliwa.</td></tr>}</tbody>
        </table>
      </div>
    </section>}

    <section style={controlStyles.panel}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 14px', color: '#124c34', fontSize: 18 }}><ShieldAlert size={19} />Usimamizi wa Mijadala na Maoni</h2>
      {loading ? <AdminLoading label="Inapakia maudhui..." /> : <div style={{ display: 'grid', gap: 18 }}>
        <div>
          <h3 style={{ margin: '0 0 8px', color: '#416456', fontSize: 14 }}>Mijadala ya Hivi Karibuni</h3>
          {moderation.discussions.length ? <div style={{ display: 'grid', gap: 8 }}>{moderation.discussions.map((discussion) => <article key={discussion.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: 12, border: '1px solid #e8f0eb', borderRadius: 10 }}>
            <div style={{ minWidth: 0 }}><strong>{discussion.title}</strong><div style={{ color: '#778b81', fontSize: 12 }}>{discussion.author_name} · {discussion.community_name || 'Jamii kuu'}</div><p style={{ margin: '5px 0 0', color: '#496257', fontSize: 12 }}>{discussion.content}</p></div>
            <AdminButton danger disabled={working} onClick={() => removeDiscussion(discussion)}>Ondoa</AdminButton>
          </article>)}</div> : <p style={{ color: '#688075' }}>Hakuna mijadala.</p>}
        </div>
        <div>
          <h3 style={{ margin: '0 0 8px', color: '#416456', fontSize: 14 }}>Maoni ya Hivi Karibuni</h3>
          {moderation.comments.length ? <div style={{ display: 'grid', gap: 8 }}>{moderation.comments.map((comment) => <article key={comment.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: 12, border: '1px solid #e8f0eb', borderRadius: 10 }}>
            <div style={{ minWidth: 0 }}><strong>{comment.author_name}</strong><div style={{ color: '#778b81', fontSize: 12 }}>Kwenye: {comment.discussion_title}</div><p style={{ margin: '5px 0 0', color: '#496257', fontSize: 12 }}>{comment.content}</p></div>
            <AdminButton danger disabled={working} onClick={() => removeComment(comment)}>Ondoa</AdminButton>
          </article>)}</div> : <p style={{ color: '#688075' }}>Hakuna maoni.</p>}
        </div>
      </div>}
    </section>
  </section>;
}
