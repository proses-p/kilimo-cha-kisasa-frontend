import { useEffect, useState } from 'react';
import { BadgeCheck, DownloadCloud, Search, ShieldCheck } from 'lucide-react';
import api from '../../api/axios';
import BrandLeafLoader from '../../components/BrandLeafLoader';
import { syncTfcCooperatives } from '../../services/adminApi';

const statuses = {
  pending_verification: 'Inasubiri ukaguzi',
  under_review: 'Inakaguliwa',
  verified: 'Imehakikiwa',
  rejected: 'Imekataliwa',
  suspended: 'Imesimamishwa',
};

const emptyForm = {
  name: '',
  description: '',
  registration_number: '',
  region: '',
  district: '',
  village: '',
  address: '',
  primary_crops: '',
  chairperson_name: '',
  chairperson_title: 'Mwenyekiti wa Ushirika',
  chairperson_phone: '',
  contact_phone: '',
  contact_email: '',
  proposed_membership_rules: '',
  development_fund_percent: '10',
  default_bag_weight_kg: '100',
};

export default function AdminCooperatives() {
  const [cooperatives, setCooperatives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(null);
  const [syncingTfc, setSyncingTfc] = useState(false);
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async (targetPage = page, searchQuery = query, selectedRegion = regionFilter) => {
    try {
      const response = await api.get('/admin/cooperatives', {
        params: {
          page: targetPage,
          per_page: 25,
          q: searchQuery || undefined,
          region: selectedRegion || undefined,
        },
      });
      setCooperatives(response.data.data.data || []);
      setPage(response.data.data.current_page || targetPage);
      setLastPage(response.data.data.last_page || 1);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia vyama.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get('/admin/cooperatives', { params: { page: 1, per_page: 25 } })
      .then((response) => {
        if (!active) return;
        setCooperatives(response.data.data.data || []);
        setLastPage(response.data.data.last_page || 1);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia vyama.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (cooperative) => {
    setEditing(cooperative);
    setForm({
      name: cooperative.name || '',
      description: cooperative.description || '',
      registration_number: cooperative.registration_number || '',
      region: cooperative.region || '',
      district: cooperative.district || '',
      village: cooperative.village || '',
      address: cooperative.address || '',
      primary_crops: Array.isArray(cooperative.primary_crops) ? cooperative.primary_crops.join(', ') : '',
      chairperson_name: cooperative.chairperson_name || '',
      chairperson_title: cooperative.chairperson_title || 'Mwenyekiti wa Ushirika',
      chairperson_phone: cooperative.chairperson_phone || '',
      contact_phone: cooperative.contact_phone || '',
      contact_email: cooperative.contact_email || '',
      proposed_membership_rules: cooperative.current_rule?.rules || cooperative.proposed_membership_rules || '',
      development_fund_percent: String(cooperative.development_fund_percent ?? '10'),
      default_bag_weight_kg: String(cooperative.default_bag_weight_kg ?? '100'),
    });
    setShowForm(true);
  };

  const updateField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setWorking(editing ? editing.id : 'create');
    setError('');
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value !== '' && value !== null) payload.append(key, value);
      });
      if (form.primary_crops) {
        payload.delete('primary_crops');
        form.primary_crops.split(',').map((crop) => crop.trim()).filter(Boolean).forEach((crop) => payload.append('primary_crops[]', crop));
      }
      const signature = event.currentTarget.elements.chairperson_signature?.files?.[0];
      if (signature) payload.append('chairperson_signature', signature);

      if (editing) {
        payload.append('_method', 'PATCH');
        await api.post(`/admin/cooperatives/${editing.id}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/admin/cooperatives', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
      await load();
    } catch (requestError) {
      const first = Object.values(requestError.response?.data?.errors || {}).flat()[0];
      setError(first || requestError.response?.data?.message || 'Imeshindikana kuhifadhi ushirika.');
    } finally {
      setWorking(null);
    }
  };

  const decide = async (cooperative, status) => {
    const notes = window.prompt(
      status === 'verified' ? 'Maelezo ya ukaguzi (si lazima)' : 'Sababu au maelezo ya uamuzi',
      '',
    );
    if (notes === null) return;
    setWorking(cooperative.id);
    setError('');
    try {
      await api.patch(`/admin/cooperatives/${cooperative.id}/verification`, { status, notes });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kusasisha uamuzi.');
    } finally {
      setWorking(null);
    }
  };

  const remove = async (cooperative) => {
    if (!window.confirm(`Ondoa ushirika wa ${cooperative.name}?`)) return;
    setWorking(cooperative.id);
    setError('');
    try {
      await api.delete(`/admin/cooperatives/${cooperative.id}`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kuondoa ushirika.');
    } finally {
      setWorking(null);
    }
  };

  const syncTfc = async () => {
    setSyncingTfc(true);
    setError('');
    try {
      const response = await syncTfcCooperatives();
      window.alert(response.data.message || 'Orodha ya TFC imesawazishwa.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kusawazisha orodha ya TFC.');
    } finally {
      setSyncingTfc(false);
    }
  };

  const searchCooperatives = (event) => {
    event.preventDefault();
    setPage(1);
    load(1, query, regionFilter);
  };

  return <section>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ShieldCheck size={22} color="#047857" />
        <h1 style={{ margin: 0, fontSize: 22 }}>Vyama vya Ushirika</h1>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" disabled={syncingTfc} onClick={syncTfc} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, border: '1px solid #b9d8c6', borderRadius: 8, background: '#fff', color: '#047857', padding: '10px 14px', fontWeight: 700, cursor: 'pointer' }}>
          <DownloadCloud size={15} />{syncingTfc ? 'Inasawazisha...' : 'Vuta Orodha ya TFC'}
        </button>
        <button type="button" onClick={openCreate} style={{ border: 0, borderRadius: 8, background: '#047857', color: '#fff', padding: '10px 14px', fontWeight: 700, cursor: 'pointer' }}>Sajili Ushirika</button>
      </div>
    </div>
    <p style={{ margin: '-10px 0 16px', color: '#708078', fontSize: 12 }}>Vyama vinavyoletwa kutoka TFC huingia kwenye foleni ya ukaguzi wa ndani; uingizaji hauviidhinishi moja kwa moja.</p>
    <form onSubmit={searchCooperatives} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 16 }}>
      <label style={{ display: 'grid', gap: 5, color: '#40564a', fontSize: 11, fontWeight: 700 }}>Tafuta ushirika, usajili au wilaya
        <span style={{ display: 'flex', gap: 6, alignItems: 'center', border: '1px solid #dfe7df', borderRadius: 8, padding: '0 10px', background: '#fff' }}><Search size={15} color="#708078" /><input value={query} onChange={(event) => setQuery(event.target.value)} style={{ width: '100%', minHeight: 40, border: 0, outline: 0 }} /></span>
      </label>
      <label style={{ display: 'grid', gap: 5, color: '#40564a', fontSize: 11, fontWeight: 700 }}>Chuja kwa mkoa
        <input value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)} placeholder="Andika jina la mkoa" style={{ minHeight: 40, border: '1px solid #dfe7df', borderRadius: 8, padding: '8px 10px' }} />
      </label>
      <div style={{ display: 'flex', alignItems: 'end', gap: 8 }}>
        <button type="submit" style={{ border: 0, borderRadius: 8, background: '#047857', color: '#fff', padding: '10px 14px', fontWeight: 700, cursor: 'pointer' }}>Tafuta</button>
        <button type="button" onClick={() => { setQuery(''); setRegionFilter(''); setPage(1); load(1, '', ''); }} style={{ border: '1px solid #cfe2d7', borderRadius: 8, background: '#fff', color: '#047857', padding: '9px 14px', cursor: 'pointer' }}>Futa Vichujio</button>
      </div>
    </form>
    {error && <p style={{ padding: 12, borderRadius: 8, background: '#fef2f2', color: '#b42318' }}>{error}</p>}
    {showForm && <form onSubmit={submit} encType="multipart/form-data" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12, marginBottom: 18, padding: 18, border: '1px solid #e5ece5', borderRadius: 10, background: '#fff' }}>
      <h2 style={{ gridColumn: '1/-1', margin: 0, fontSize: 16 }}>{editing ? 'Hariri Ushirika' : 'Sajili Ushirika Jipya'}</h2>
      {[['name', 'Jina la Ushirika', 'text'], ['registration_number', 'Namba ya Usajili', 'text'], ['region', 'Mkoa', 'text'], ['district', 'Wilaya', 'text'], ['village', 'Kijiji', 'text'], ['address', 'Anwani', 'text'], ['primary_crops', 'Mazao Makuu (tenganisha kwa koma)', 'text'], ['chairperson_name', 'Jina la Mwenyekiti', 'text'], ['chairperson_title', 'Cheo cha Mwenyekiti', 'text'], ['chairperson_phone', 'Simu ya Mwenyekiti', 'tel'], ['contact_phone', 'Simu ya Ushirika', 'tel'], ['contact_email', 'Barua Pepe ya Ushirika', 'email'], ['development_fund_percent', 'Asilimia ya Mfuko wa Maendeleo', 'number'], ['default_bag_weight_kg', 'Uzito wa Gunia (kg)', 'number']].map(([key, label, type]) => <label key={key} style={{ display: 'grid', gap: 6, color: '#40564a', fontSize: 11, fontWeight: 700 }}>{label}<input name={key} type={type} value={form[key]} onChange={updateField(key)} required={['name','region','district','village','chairperson_name','chairperson_title','development_fund_percent'].includes(key)} style={{ minHeight: 40, border: '1px solid #dfe7df', borderRadius: 8, padding: '8px 10px' }} /></label>)}
      <label style={{ gridColumn: '1/-1', display: 'grid', gap: 6, color: '#40564a', fontSize: 11, fontWeight: 700 }}>Sheria na Kanuni za Kikundi<textarea name="proposed_membership_rules" value={form.proposed_membership_rules} onChange={updateField('proposed_membership_rules')} required rows={5} style={{ border: '1px solid #dfe7df', borderRadius: 8, padding: '8px 10px' }} /></label>
      <label style={{ gridColumn: '1/-1', display: 'grid', gap: 6, color: '#40564a', fontSize: 11, fontWeight: 700 }}>Maelezo ya Ushirika<textarea name="description" value={form.description} onChange={updateField('description')} rows={3} style={{ border: '1px solid #dfe7df', borderRadius: 8, padding: '8px 10px' }} /></label>
      <label style={{ gridColumn: '1/-1', display: 'grid', gap: 6, color: '#40564a', fontSize: 11, fontWeight: 700 }}>Saini / Muhuri Rasmi wa Mwenyekiti<input name="chairperson_signature" type="file" accept="image/jpeg,image/png,image/webp" required={!editing} /></label>
      <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" onClick={() => { setShowForm(false); setEditing(null); }} style={{ border: '1px solid #dfe7df', borderRadius: 8, background: '#fff', color: '#047857', padding: '10px 14px' }}>Ghairi</button>
        <button type="submit" disabled={working === 'create' || (editing && working === editing.id)} style={{ border: 0, borderRadius: 8, background: '#047857', color: '#fff', padding: '10px 14px', fontWeight: 700 }}>{working ? 'Inahifadhi...' : editing ? 'Hifadhi Mabadiliko' : 'Sajili kwa Ukaguzi'}</button>
      </div>
    </form>}
    {loading ? <p><BrandLeafLoader size={17} compact /> Inapakia...</p> :
      cooperatives.length === 0 ? <p>Hakuna vyama vinavyolingana na utafutaji.</p> :
      <div style={{ display: 'grid', gap: 12 }}>
        {cooperatives.map((cooperative) => <article key={cooperative.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, padding: 16, border: '1px solid #e5ece5', borderRadius: 10, background: '#fff' }}>
          <div>
            <strong>{cooperative.name}</strong>
            <div style={{ color: '#708078', fontSize: 12, marginTop: 5 }}>{cooperative.region}, {cooperative.district}, {cooperative.village}</div>
            <div style={{ color: '#708078', fontSize: 12, marginTop: 5 }}>{cooperative.chairperson_name} · {cooperative.chairperson_title}</div>
            <div style={{ color: '#047857', fontSize: 12, marginTop: 6 }}>Hali: {statuses[cooperative.verification_status] || cooperative.verification_status}</div>
            {cooperative.chairperson_signature_path && <img src={cooperative.chairperson_signature_path} alt="Saini rasmi" style={{ width: 70, height: 38, objectFit: 'contain', marginTop: 8 }} />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => openEdit(cooperative)}>Hariri</button>
            {cooperative.verification_status !== 'under_review' && <button type="button" disabled={working === cooperative.id} onClick={() => decide(cooperative, 'under_review')}>Weka Kukaguliwa</button>}
            {cooperative.verification_status !== 'verified' && <button type="button" disabled={working === cooperative.id} onClick={() => decide(cooperative, 'verified')}><BadgeCheck size={14} /> Hakikisha</button>}
            {cooperative.verification_status !== 'rejected' && <button type="button" disabled={working === cooperative.id} onClick={() => decide(cooperative, 'rejected')}>Kataa</button>}
            {cooperative.verification_status !== 'suspended' && <button type="button" disabled={working === cooperative.id} onClick={() => decide(cooperative, 'suspended')}>Simamisha</button>}
            <button type="button" disabled={working === cooperative.id} onClick={() => remove(cooperative)} style={{ color: '#b42318' }}>Ondoa</button>
          </div>
        </article>)}
      </div>}
    {!loading && <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 14 }}>
      <span style={{ color: '#708078', fontSize: 12 }}>Ukurasa {page} kati ya {lastPage}</span>
      <button type="button" disabled={page <= 1} onClick={() => { setPage(page - 1); load(page - 1); }} style={{ border: '1px solid #cfe2d7', borderRadius: 8, background: '#fff', padding: '8px 12px' }}>Nyuma</button>
      <button type="button" disabled={page >= lastPage} onClick={() => { setPage(page + 1); load(page + 1); }} style={{ border: '1px solid #cfe2d7', borderRadius: 8, background: '#fff', padding: '8px 12px' }}>Mbele</button>
    </div>}
  </section>;
}
