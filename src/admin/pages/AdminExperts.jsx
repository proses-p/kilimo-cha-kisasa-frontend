import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Search, UserRoundPlus } from 'lucide-react';
import {
  createAdminExpert,
  deleteAdminExpert,
  fetchAdminExperts,
  updateAdminExpert,
} from '../../services/adminApi';
import {
  AdminButton,
  AdminLoading,
  AdminNotice,
  PageHeader,
} from '../components/controlCenterUi';
import { controlStyles } from '../components/controlCenterUtils';

const blankForm = {
  user_id: '',
  name: '',
  phone: '',
  region: '',
  specialty: '',
  availability_status: 'available',
  is_verified_agronomist: false,
};

const availabilityLabel = {
  available: 'Anapatikana',
  busy: 'Ana shughuli',
  offline: 'Hapatikani kwa sasa',
};

export default function AdminExperts() {
  const [experts, setExperts] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async (term = '') => {
    try {
      const response = await fetchAdminExperts(term ? { q: term } : {});
      setExperts(response.data.data || []);
      setCandidates(response.data.candidates || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia orodha ya wataalamu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminExperts()
      .then((response) => {
        if (!active) return;
        setExperts(response.data.data || []);
        setCandidates(response.data.candidates || []);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia orodha ya wataalamu.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const changeField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const chooseExpert = (expert) => {
    setEditingId(expert.id);
    setForm({
      user_id: String(expert.id),
      name: expert.name || '',
      phone: expert.phone || '',
      region: expert.region || '',
      specialty: expert.specialty || '',
      availability_status: expert.availability_status || 'offline',
      is_verified_agronomist: Boolean(expert.is_verified_agronomist),
    });
  };

  const addExpertFromCandidate = (userId) => {
    const candidate = candidates.find((item) => String(item.id) === String(userId));
    if (!candidate) {
      setForm({ ...blankForm, user_id: userId });
      return;
    }
    setEditingId(null);
    setForm({
      ...blankForm,
      user_id: String(candidate.id),
      name: candidate.name || '',
      phone: candidate.phone || '',
      region: candidate.region || '',
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        user_id: form.user_id ? Number(form.user_id) : undefined,
      };
      if (editingId) {
        await updateAdminExpert(editingId, payload);
        setNotice('Taarifa za mtaalamu zimesasishwa.');
      } else {
        await createAdminExpert(payload);
        setNotice('Mtaalamu ameongezwa kwenye orodha.');
      }
      setForm(blankForm);
      setEditingId(null);
      await load(search);
    } catch (requestError) {
      const firstError = Object.values(requestError.response?.data?.errors || {}).flat()[0];
      setError(firstError || requestError.response?.data?.message || 'Imeshindikana kuhifadhi mtaalamu.');
    } finally {
      setWorking(false);
    }
  };

  const remove = async (expert) => {
    if (!window.confirm(`Ondoa ${expert.name} kwenye orodha ya wataalamu?`)) return;
    setWorking(true);
    setError('');
    try {
      await deleteAdminExpert(expert.id);
      setNotice('Mtaalamu ameondolewa kwenye orodha.');
      setForm(blankForm);
      setEditingId(null);
      await load(search);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kumwondoa mtaalamu.');
    } finally {
      setWorking(false);
    }
  };

  const runSearch = (event) => {
    event.preventDefault();
    load(search);
  };

  return <section style={controlStyles.page}>
    <PageHeader title="Mabwana Shamba na Wataalamu" subtitle="Ongeza wataalamu, thibitisha taarifa zao na dhibiti upatikanaji wao." />
    <AdminNotice error={Boolean(error)}>{error || notice}</AdminNotice>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 15px', color: '#124c34', fontSize: 18 }}>{editingId ? 'Hariri Taarifa za Mtaalamu' : 'Ongeza Mtaalamu'}</h2>
      <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        {!editingId && <label style={controlStyles.label}>Chagua akaunti ya mkulima
          <select required style={controlStyles.input} value={form.user_id} onChange={(event) => addExpertFromCandidate(event.target.value)}>
            <option value="">Chagua akaunti</option>
            {candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} · {candidate.email}</option>)}
          </select>
        </label>}
        <label style={controlStyles.label}>Jina kamili<input required maxLength={100} style={controlStyles.input} value={form.name} onChange={(event) => changeField('name', event.target.value)} /></label>
        <label style={controlStyles.label}>Simu / WhatsApp<input maxLength={30} style={controlStyles.input} value={form.phone} onChange={(event) => changeField('phone', event.target.value)} /></label>
        <label style={controlStyles.label}>Mkoa<input maxLength={120} style={controlStyles.input} value={form.region} onChange={(event) => changeField('region', event.target.value)} /></label>
        <label style={controlStyles.label}>Utaalamu<input required maxLength={120} placeholder="Mazao, mifugo, udongo..." style={controlStyles.input} value={form.specialty} onChange={(event) => changeField('specialty', event.target.value)} /></label>
        <label style={controlStyles.label}>Upatikanaji<select style={controlStyles.input} value={form.availability_status} onChange={(event) => changeField('availability_status', event.target.value)}>
          <option value="available">Anapatikana</option><option value="busy">Ana shughuli</option><option value="offline">Hapatikani kwa sasa</option>
        </select></label>
        <label style={{ ...controlStyles.label, display: 'flex', alignItems: 'center', gap: 9, paddingTop: 24 }}>
          <input type="checkbox" checked={form.is_verified_agronomist} onChange={(event) => changeField('is_verified_agronomist', event.target.checked)} /> Thibitisha mtaalamu
        </label>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', gridColumn: '1 / -1' }}>
          {editingId && <AdminButton secondary onClick={() => { setEditingId(null); setForm(blankForm); }}>Ghairi</AdminButton>}
          <AdminButton type="submit" disabled={working}><span style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}><UserRoundPlus size={15} />{working ? 'Inahifadhi...' : editingId ? 'Hifadhi Mabadiliko' : 'Ongeza Mtaalamu'}</span></AdminButton>
        </div>
      </form>
    </section>

    <section style={controlStyles.panel}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <h2 style={{ margin: 0, color: '#124c34', fontSize: 18 }}>Orodha ya Wataalamu</h2>
        <form onSubmit={runSearch} style={{ display: 'flex', gap: 8 }}>
          <input aria-label="Tafuta akaunti" style={{ ...controlStyles.input, minWidth: 210 }} placeholder="Tafuta akaunti mpya" value={search} onChange={(event) => setSearch(event.target.value)} />
          <AdminButton type="submit" secondary><Search size={16} /></AdminButton>
        </form>
      </div>
      {loading ? <AdminLoading /> : experts.length ? <div style={controlStyles.tableWrap}>
        <table style={controlStyles.table}>
          <thead><tr>{['Mtaalamu', 'Utaalamu', 'Mawasiliano', 'Upatikanaji', 'Uthibitisho', 'Vitendo'].map((title) => <th key={title} style={controlStyles.th}>{title}</th>)}</tr></thead>
          <tbody>{experts.map((expert) => <tr key={expert.id}>
            <td style={controlStyles.td}><strong>{expert.name}</strong></td>
            <td style={controlStyles.td}>{expert.specialty || '—'}</td>
            <td style={controlStyles.td}>{expert.phone || '—'}</td>
            <td style={controlStyles.td}>{availabilityLabel[expert.availability_status] || 'Haijawekwa'}</td>
            <td style={controlStyles.td}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: expert.is_verified_agronomist ? '#087548' : '#9a6b24' }}><BadgeCheck size={15} />{expert.is_verified_agronomist ? 'Imethibitishwa' : 'Haijathibitishwa'}</span></td>
            <td style={controlStyles.td}><div style={{ display: 'flex', gap: 7 }}><AdminButton secondary onClick={() => chooseExpert(expert)}>Hariri</AdminButton><AdminButton danger disabled={working} onClick={() => remove(expert)}>Ondoa</AdminButton></div></td>
          </tr>)}</tbody>
        </table>
      </div> : <p style={{ color: '#688075' }}>Hakuna wataalamu waliosajiliwa.</p>}
    </section>
  </section>;
}
