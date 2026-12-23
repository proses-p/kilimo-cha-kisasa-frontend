import { useCallback, useEffect, useState } from 'react';
import { BusFront, Save, Tags } from 'lucide-react';
import {
  createAdminPrice,
  createAdminTransportRate,
  deleteAdminTransportRate,
  fetchAdminPrices,
  fetchAdminTransportRates,
  syncKcpPrices,
  updateAdminPrice,
  updateAdminTransportRate,
} from '../../services/adminApi';
import {
  AdminButton,
  AdminLoading,
  AdminNotice,
  PageHeader,
} from '../components/controlCenterUi';
import { controlStyles, formatTzs } from '../components/controlCenterUtils';

const today = new Date().toISOString().slice(0, 10);
const emptyPrice = { crop: '', region: '', market: '', district: '', price_type: 'farm_gate', price_per_kg: '', recorded_at: today };
const emptyRate = { origin_region: '', destination_region: '', cost_per_bag: '', transit_days: 1, settlement_days: 7, source: '' };

export default function AdminMarketManagement() {
  const [prices, setPrices] = useState([]);
  const [rates, setRates] = useState([]);
  const [priceForm, setPriceForm] = useState(emptyPrice);
  const [rateForm, setRateForm] = useState(emptyRate);
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [editingRateId, setEditingRateId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [priceResponse, rateResponse] = await Promise.all([
        fetchAdminPrices(),
        fetchAdminTransportRates(),
      ]);
      setPrices(priceResponse.data.data || []);
      setRates(rateResponse.data.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia bei au viwango vya usafiri.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminPrices(), fetchAdminTransportRates()])
      .then(([priceResponse, rateResponse]) => {
        if (!active) return;
        setPrices(priceResponse.data.data || []);
        setRates(rateResponse.data.data || []);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia bei au viwango vya usafiri.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const savePrice = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const payload = { ...priceForm, price_per_kg: Number(priceForm.price_per_kg) };
      if (editingPriceId) {
        await updateAdminPrice(editingPriceId, payload);
        setNotice('Bei ya mkulima imebadilishwa.');
      } else {
        await createAdminPrice(payload);
        setNotice('Bei mpya ya mkulima imehifadhiwa.');
      }
      setPriceForm(emptyPrice);
      setEditingPriceId(null);
      await load();
    } catch (requestError) {
      const firstError = Object.values(requestError.response?.data?.errors || {}).flat()[0];
      setError(firstError || requestError.response?.data?.message || 'Imeshindikana kuhifadhi bei.');
    } finally {
      setWorking(false);
    }
  };

  const editPrice = (price) => {
    setEditingPriceId(price.id);
    setPriceForm({
      crop: price.crop || '',
      region: price.region || '',
      market: price.market || '',
      district: price.district || '',
      price_type: price.price_type === 'retail' ? 'retail' : 'farm_gate',
      price_per_kg: price.price_per_kg || '',
      recorded_at: price.recorded_at || today,
    });
  };

  const saveRate = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...rateForm,
        cost_per_bag: Number(rateForm.cost_per_bag),
        transit_days: Number(rateForm.transit_days),
        settlement_days: Number(rateForm.settlement_days),
      };
      if (editingRateId) {
        await updateAdminTransportRate(editingRateId, payload);
        setNotice('Kiwango cha usafiri kimesasishwa.');
      } else {
        await createAdminTransportRate(payload);
        setNotice('Kiwango kipya cha usafiri kimeongezwa.');
      }
      setRateForm(emptyRate);
      setEditingRateId(null);
      await load();
    } catch (requestError) {
      const firstError = Object.values(requestError.response?.data?.errors || {}).flat()[0];
      setError(firstError || requestError.response?.data?.message || 'Imeshindikana kuhifadhi kiwango cha usafiri.');
    } finally {
      setWorking(false);
    }
  };

  const editRate = (rate) => {
    setEditingRateId(rate.id);
    setRateForm({
      origin_region: rate.origin_region || '',
      destination_region: rate.destination_region || '',
      cost_per_bag: rate.cost_per_bag || '',
      transit_days: rate.transit_days ?? 1,
      settlement_days: rate.settlement_days ?? 7,
      source: rate.source || '',
    });
  };

  const removeRate = async (rate) => {
    if (!window.confirm(`Ondoa nauli ya ${rate.origin_region} kwenda ${rate.destination_region}?`)) return;
    setWorking(true);
    setError('');
    try {
      await deleteAdminTransportRate(rate.id);
      setNotice('Kiwango cha usafiri kimeondolewa.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kuondoa kiwango.');
    } finally {
      setWorking(false);
    }
  };

  const runSync = async () => {
    setSyncing(true);
    setError('');
    setNotice('');
    try {
      const response = await syncKcpPrices();
      setNotice(response.data.message || 'Bei za jumla zimesasishwa.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kusasisha bei za KCP.');
    } finally {
      setSyncing(false);
    }
  };

  return <section style={controlStyles.page}>
    <PageHeader
      title="Bei za Soko na Nauli"
      subtitle="Tazama bei zilizosawazishwa, rekebisha bei za shambani na dhibiti gharama za usafiri."
      action={<AdminButton onClick={runSync} disabled={syncing}><span style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}><Tags size={15} />{syncing ? 'Inasawazisha...' : 'Sasisha Bei za KCP'}</span></AdminButton>}
    />
    <AdminNotice error={Boolean(error)}>{error || notice}</AdminNotice>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 14px', color: '#124c34', fontSize: 18 }}>{editingPriceId ? 'Hariri Bei ya Shambani' : 'Ongeza Bei ya Shambani au Rejareja'}</h2>
      <form onSubmit={savePrice} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 11, alignItems: 'end' }}>
        <label style={controlStyles.label}>Zao<input required maxLength={60} style={controlStyles.input} value={priceForm.crop} onChange={(event) => setPriceForm({ ...priceForm, crop: event.target.value })} /></label>
        <label style={controlStyles.label}>Mkoa<input required maxLength={120} style={controlStyles.input} value={priceForm.region} onChange={(event) => setPriceForm({ ...priceForm, region: event.target.value })} /></label>
        <label style={controlStyles.label}>Soko<input required maxLength={180} style={controlStyles.input} value={priceForm.market} onChange={(event) => setPriceForm({ ...priceForm, market: event.target.value })} /></label>
        <label style={controlStyles.label}>Wilaya<input maxLength={120} style={controlStyles.input} value={priceForm.district} onChange={(event) => setPriceForm({ ...priceForm, district: event.target.value })} /></label>
        <label style={controlStyles.label}>Aina ya bei<select style={controlStyles.input} value={priceForm.price_type} onChange={(event) => setPriceForm({ ...priceForm, price_type: event.target.value })}>
          <option value="farm_gate">Bei ya shambani</option><option value="retail">Rejareja</option>
        </select></label>
        <label style={controlStyles.label}>Bei kwa kilo (TSh)<input required type="number" min="0.01" step="0.01" style={controlStyles.input} value={priceForm.price_per_kg} onChange={(event) => setPriceForm({ ...priceForm, price_per_kg: event.target.value })} /></label>
        <label style={controlStyles.label}>Tarehe<input required type="date" max={today} style={controlStyles.input} value={priceForm.recorded_at} onChange={(event) => setPriceForm({ ...priceForm, recorded_at: event.target.value })} /></label>
        <div style={{ display: 'flex', gap: 8 }}>
          {editingPriceId && <AdminButton secondary onClick={() => { setEditingPriceId(null); setPriceForm(emptyPrice); }}>Ghairi</AdminButton>}
          <AdminButton type="submit" disabled={working}><Save size={15} /> Hifadhi Bei</AdminButton>
        </div>
      </form>
      <p style={{ margin: '10px 0 0', color: '#71877c', fontSize: 12 }}>Rekodi za KCP zinaonekana kwa ajili ya marejeo na haziwezi kuhaririwa hapa.</p>
    </section>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 14px', color: '#124c34', fontSize: 18 }}>Bei Zilizosawazishwa na Rekodi za Soko</h2>
      {loading ? <AdminLoading /> : <div style={controlStyles.tableWrap}>
        <table style={controlStyles.table}>
          <thead><tr>{['Zao', 'Soko / Mkoa', 'Aina', 'Bei kwa kilo', 'Tarehe', 'Chanzo', 'Kitendo'].map((title) => <th key={title} style={controlStyles.th}>{title}</th>)}</tr></thead>
          <tbody>{prices.length ? prices.map((price) => <tr key={`${price.record_source}-${price.id}`}>
            <td style={controlStyles.td}><strong>{price.crop}</strong></td>
            <td style={controlStyles.td}>{price.market || price.region}<div style={{ color: '#81958b', fontSize: 11 }}>{price.region}</div></td>
            <td style={controlStyles.td}>{price.price_type === 'farm_gate' ? 'Shambani' : price.price_type === 'retail' ? 'Rejareja' : 'Jumla'}</td>
            <td style={controlStyles.td}>{formatTzs(price.price_per_kg)}</td>
            <td style={controlStyles.td}>{price.recorded_at || '—'}</td>
            <td style={controlStyles.td}>{price.source_name || (price.record_source === 'kcp' ? 'KCP' : 'Rekodi ya jukwaa')}</td>
            <td style={controlStyles.td}>{price.editable && <AdminButton secondary onClick={() => editPrice(price)}>Hariri</AdminButton>}</td>
          </tr>) : <tr><td style={controlStyles.td} colSpan={7}>Hakuna rekodi za bei.</td></tr>}</tbody>
        </table>
      </div>}
    </section>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 14px', color: '#124c34', fontSize: 18 }}>{editingRateId ? 'Hariri Kiwango cha Nauli' : 'Ongeza Nauli ya Usafiri kwa Gunia la kilo 100'}</h2>
      <form onSubmit={saveRate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 11, alignItems: 'end' }}>
        <label style={controlStyles.label}>Mkoa wa kuanzia<input required maxLength={120} style={controlStyles.input} value={rateForm.origin_region} onChange={(event) => setRateForm({ ...rateForm, origin_region: event.target.value })} /></label>
        <label style={controlStyles.label}>Mkoa wa kwenda<input required maxLength={120} style={controlStyles.input} value={rateForm.destination_region} onChange={(event) => setRateForm({ ...rateForm, destination_region: event.target.value })} /></label>
        <label style={controlStyles.label}>Nauli kwa gunia (TSh)<input required type="number" min="0" step="0.01" style={controlStyles.input} value={rateForm.cost_per_bag} onChange={(event) => setRateForm({ ...rateForm, cost_per_bag: event.target.value })} /></label>
        <label style={controlStyles.label}>Siku za safari<input required type="number" min="0" style={controlStyles.input} value={rateForm.transit_days} onChange={(event) => setRateForm({ ...rateForm, transit_days: event.target.value })} /></label>
        <label style={controlStyles.label}>Siku za malipo<input required type="number" min="0" style={controlStyles.input} value={rateForm.settlement_days} onChange={(event) => setRateForm({ ...rateForm, settlement_days: event.target.value })} /></label>
        <label style={controlStyles.label}>Chanzo<input maxLength={150} style={controlStyles.input} value={rateForm.source} onChange={(event) => setRateForm({ ...rateForm, source: event.target.value })} /></label>
        <div style={{ display: 'flex', gap: 8 }}>
          {editingRateId && <AdminButton secondary onClick={() => { setEditingRateId(null); setRateForm(emptyRate); }}>Ghairi</AdminButton>}
          <AdminButton type="submit" disabled={working}><BusFront size={15} /> Hifadhi Nauli</AdminButton>
        </div>
      </form>
      {loading ? <AdminLoading label="Inapakia nauli..." /> : <div style={{ ...controlStyles.tableWrap, marginTop: 16 }}>
        <table style={controlStyles.table}>
          <thead><tr>{['Safari', 'Nauli / gunia', 'Nauli / kilo', 'Safari', 'Malipo', 'Tarehe ya kuanza', 'Vitendo'].map((title) => <th key={title} style={controlStyles.th}>{title}</th>)}</tr></thead>
          <tbody>{rates.length ? rates.map((rate) => <tr key={rate.id}>
            <td style={controlStyles.td}><strong>{rate.origin_region} → {rate.destination_region}</strong></td>
            <td style={controlStyles.td}>{formatTzs(rate.cost_per_bag)}</td>
            <td style={controlStyles.td}>{formatTzs(rate.cost_per_kg)}</td>
            <td style={controlStyles.td}>{rate.transit_days} siku</td>
            <td style={controlStyles.td}>{rate.settlement_days} siku</td>
            <td style={controlStyles.td}>{new Date(rate.effective_at).toLocaleDateString('sw-TZ')}</td>
            <td style={controlStyles.td}><div style={{ display: 'flex', gap: 7 }}><AdminButton secondary onClick={() => editRate(rate)}>Hariri</AdminButton><AdminButton danger disabled={working} onClick={() => removeRate(rate)}>Ondoa</AdminButton></div></td>
          </tr>) : <tr><td style={controlStyles.td} colSpan={7}>Hakuna viwango vya usafiri vilivyosajiliwa.</td></tr>}</tbody>
        </table>
      </div>}
    </section>
  </section>;
}
