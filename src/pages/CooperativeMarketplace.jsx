import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, LoaderCircle, MapPin, Package, Plus, RefreshCw, Search, ShieldCheck, Sprout, TrendingUp, Users } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/useAuth';
import { fetchCooperatives, fetchMyCooperatives, requestCooperativeMembership } from '../services/cooperativeService';
import { fetchSokoWorkspace, submitSokoBags } from '../services/sokoWorkspaceService';
import './CooperativeMarketplace.css';

const swahiliError = (error, fallback) => Object.values(error?.response?.data?.errors || {}).flat()[0] || error?.response?.data?.message || fallback;
const money = (value) => `TZS ${Number(value || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 0 })}`;

function RulesModal({ cooperative, onClose, onJoin }) {
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submit = async () => {
    if (!accepted) return;
    setSubmitting(true);
    await onJoin(cooperative);
    setSubmitting(false);
  };
  return <div className="soko-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="soko-modal" role="dialog" aria-modal="true" aria-label="Sheria za kikundi">
      <div className="soko-modal-header"><div><span>Sheria za Ushirika</span><h2>{cooperative.name}</h2></div><button type="button" onClick={onClose} aria-label="Funga">×</button></div>
      <div className="soko-modal-rules">
        <h3>Sheria na Masharti ya Kikundi</h3>
        <p>{cooperative.current_rule?.rules || cooperative.proposed_membership_rules || 'Ushirika haujaweka sheria ya mwanachama bado.'}</p>
      </div>
      <label className="soko-modal-accept"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>Nimesoma na nimekubali sheria zote za kikundi</span></label>
      <div className="soko-modal-actions"><button type="button" className="soko-secondary" onClick={onClose}>Ghairi</button><button type="button" className="soko-primary" disabled={!accepted || submitting} onClick={submit}>{submitting ? 'Inajiunga...' : 'Jiunge na Kikundi'}</button></div>
    </section>
  </div>;
}

function CooperativeDirectory({ onJoined, onOpenCoop }) {
  const [filters, setFilters] = useState({ search: '', region: '', district: '', village: '', crop: '' });
  const [cooperatives, setCooperatives] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, per_page: 12, total: 0 });
  const [activeParams, setActiveParams] = useState({});
  const [loading, setLoading] = useState(true);
  const [gpsStatus, setGpsStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async (params = {}, page = 1) => {
    setLoading(true);
    try {
      const result = await fetchCooperatives({ ...params, page, per_page: 12 });
      setCooperatives(result.data || []);
      setPagination({
        current_page: result.current_page || page,
        last_page: result.last_page || 1,
        per_page: result.per_page || 12,
        total: result.total || 0,
      });
      setActiveParams(params);
    } catch (error) {
      setNotice(swahiliError(error, 'Imeshindikana kupakia vyama.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const update = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  const search = (event) => { event.preventDefault(); load(filters, 1); };
  const locate = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS haipatikani kwenye kivinjari hiki.');
      return;
    }
    setGpsStatus('Inapata eneo lako...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsStatus('Vyama vimepangwa kwa umbali wa karibu.');
        load({
          ...filters,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          radius_km: 200,
        }, 1);
      },
      () => setGpsStatus('GPS imekataliwa. Chagua mkoa, wilaya au kijiji mwenyewe.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  };
  const join = async (cooperative) => {
    try {
      await requestCooperativeMembership(cooperative.id, cooperative.current_rule?.id);
      setSelected(null);
      setNotice('Umejiunga na kikundi kikamilifu.');
      await onJoined();
    } catch (error) {
      setNotice(swahiliError(error, 'Imeshindikana kujiunga na kikundi.'));
    }
  };

  return <section className="soko-directory">
    <div className="soko-directory-heading"><div><p>Find & Join</p><h1>Tafuta Ushirika Wako</h1></div><button type="button" className="soko-gps" onClick={locate}><MapPin size={16} /> Tafuta Karibu Nami</button></div>
    {gpsStatus && <p className="soko-directory-status">{gpsStatus}</p>}
    {notice && <p className="soko-directory-status">{notice}</p>}
    <form className="soko-directory-filters" onSubmit={search}>
      <label><Search size={16} /><input value={filters.search} onChange={update('search')} placeholder="Jina au namba ya usajili" /></label>
      <input value={filters.region} onChange={update('region')} placeholder="Mkoa" />
      <input value={filters.district} onChange={update('district')} placeholder="Wilaya" />
      <input value={filters.village} onChange={update('village')} placeholder="Kijiji" />
      <input value={filters.crop} onChange={update('crop')} placeholder="Zao" />
      <button type="submit" className="soko-primary">Tafuta</button>
    </form>
    {loading ? <div className="soko-state"><LoaderCircle className="soko-spin" /> Inapakia vyama...</div> : cooperatives.length === 0 ? <div className="soko-state"><ShieldCheck size={32} /><h2>Hakuna ushirika uliohakikiwa unaolingana</h2><p>Badilisha kichujio au chagua eneo kwa mikono.</p></div> : <div className="soko-directory-grid">{cooperatives.map((cooperative) => <article className="soko-coop-card" key={cooperative.id}>
      <div className="soko-coop-cover"><span className="soko-verified"><BadgeCheck size={14} /> {cooperative.source === 'TFC Directory' ? 'Imeorodheshwa TFC' : 'Imethibitishwa'}</span><b className="soko-category">{cooperative.category || 'Haijatajwa'}</b></div>
      <div className="soko-coop-content"><h2>{cooperative.name}</h2>
        {cooperative.registration_number && <p className="soko-coop-registration">Usajili: {cooperative.registration_number}</p>}
        <p className="soko-coop-location"><MapPin size={14} /> {[cooperative.village, cooperative.district, cooperative.region].filter((place) => place && place !== 'Haijatajwa').join(', ') || 'Eneo halijatajwa'}</p>
        <div className="soko-coop-crops">{(cooperative.primary_crops || []).slice(0, 4).map((crop) => <span key={crop}>{crop}</span>)}</div>
        {cooperative.economic_activities && <p className="soko-coop-activities"><strong>Shughuli:</strong> {cooperative.economic_activities}</p>}
        <div className="soko-coop-leader"><strong>{cooperative.chairperson_name || 'Mwenyekiti hajatajwa kwenye chanzo'}</strong><span>{cooperative.chairperson_title || 'Taarifa ya cheo haipo'}</span>{cooperative.chairperson_signature_path ? <img src={cooperative.chairperson_signature_path} alt="Saini rasmi ya mwenyekiti" /> : <small>Saini rasmi haijatolewa kwenye saraka</small>}</div>
        <div className="soko-coop-footer"><span><Users size={14} /> Wanachama: {Number(cooperative.members_count ?? cooperative.memberships_count ?? 0).toLocaleString('sw-TZ')}</span><button type="button" className="soko-card-action" onClick={() => setSelected(cooperative)}>Angalia Sheria &amp; Jiunge</button></div>
      </div>
    </article>)}</div>}
    {!loading && pagination.total > 0 && <div className="soko-directory-pagination">
      <span>Inaonyesha {(pagination.current_page - 1) * pagination.per_page + 1}–{Math.min(pagination.current_page * pagination.per_page, pagination.total)} kati ya {pagination.total}</span>
      <nav aria-label="Kurasa za vyama">
        <button type="button" disabled={pagination.current_page <= 1} onClick={() => load(activeParams, pagination.current_page - 1)}>Iliyotangulia</button>
        {Array.from({ length: pagination.last_page }, (_, index) => index + 1).map((page) => <button type="button" key={page} className={page === pagination.current_page ? 'active' : ''} aria-current={page === pagination.current_page ? 'page' : undefined} onClick={() => load(activeParams, page)}>{page}</button>)}
        <button type="button" disabled={pagination.current_page >= pagination.last_page} onClick={() => load(activeParams, pagination.current_page + 1)}>Inayofuata</button>
      </nav>
    </div>}
    {selected && <RulesModal cooperative={selected} onClose={() => setSelected(null)} onJoin={join} />}
  </section>;
}

function CooperativeWorkspace({ cooperative, user }) {
  const [workspace, setWorkspace] = useState(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [bagCount, setBagCount] = useState(1);

  const loadWorkspace = useCallback(async (background = false) => {
    if (background) {
      setIsRefreshing(true);
    } else {
      setIsInitialLoading(true);
    }
    try {
      setWorkspace(await fetchSokoWorkspace(cooperative.id));
      setError('');
    } catch (requestError) {
      setError(swahiliError(requestError, 'Imeshindikana kupakia leja ya kikundi.'));
    } finally {
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }
  }, [cooperative.id]);

  useEffect(() => {
    void loadWorkspace();
    const timer = window.setInterval(() => { void loadWorkspace(true); }, 45000);
    return () => window.clearInterval(timer);
  }, [loadWorkspace]);

  const submit = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const savedContribution = await submitSokoBags(cooperative.id, {
        product: form.get('product'),
        bags: bagCount,
        bag_weight_kg: form.get('bag_weight_kg'),
        harvest_date: form.get('harvest_date'),
        quality: form.get('quality'),
        notes: form.get('notes'),
      });
      const crop = savedContribution.product;
      const bags = Number(savedContribution.quantity ?? bagCount);
      const ledgerRow = {
        id: savedContribution.id,
        farmer_name: user?.name || 'Mkulima',
        farmer_phone: user?.phone || '—',
        crop,
        bags,
        bag_weight_kg: Number(savedContribution.bag_weight_kg || form.get('bag_weight_kg')),
        harvest_date: savedContribution.harvest_date || form.get('harvest_date'),
        status: savedContribution.status || 'submitted',
      };
      setWorkspace((current) => {
        if (!current) return current;
        const totals = current.bag_totals || [];
        const existingTotal = totals.find((item) => item.crop === crop);
        const bagTotals = existingTotal
          ? totals.map((item) => item.crop === crop
            ? { ...item, bags: Number(item.bags || 0) + bags }
            : item)
          : [...totals, { crop, bags }];
        return {
          ...current,
          ledger: [ledgerRow, ...(current.ledger || []).filter((row) => row.id !== ledgerRow.id)],
          bag_totals: bagTotals,
        };
      });
      setNotice('Magunia yako yameongezwa kwenye leja ya kikundi.');
      formElement.reset();
      setBagCount(1);
      await loadWorkspace(true);
    } catch (requestError) {
      setError(swahiliError(requestError, 'Imeshindikana kurekodi mavuno.'));
    }
  };

  if (isInitialLoading) return <div className="soko-state"><LoaderCircle className="soko-spin" /> Inapakia leja...</div>;

  const opportunities = workspace?.opportunities || [];
  const ledger = workspace?.ledger || [];
  const totals = workspace?.bag_totals || [];
  return <section className="soko-workspace">
    {notice && <p className="soko-notice">{notice}</p>}
    {error && <p className="soko-error">{error}</p>}
    <div className="soko-workspace-heading"><div><p>SEHEMU YA USHIRIKA</p><h1>{workspace?.cooperative?.name}</h1><span><MapPin size={14} /> {workspace?.cooperative?.village}, {workspace?.cooperative?.district}, {workspace?.cooperative?.region}</span></div><div className="soko-workspace-total"><Package size={19} /><span>Jumla ya Magunia<strong>{totals.reduce((sum, item) => sum + Number(item.bags || 0), 0).toLocaleString('sw-TZ')}</strong></span></div></div>

    <form className="soko-harvest-widget" onSubmit={submit}>
      <div className="soko-harvest-title"><div className="soko-harvest-icon"><Sprout size={20} /></div><div><span>Ingizo la mavuno</span><h2>Ongeza Magunia Yako</h2></div></div>
      <label>Aina ya Zao<select name="product" required><option value="">Chagua zao</option>{(workspace?.cooperative?.primary_crops || []).map((crop) => <option key={crop}>{crop}</option>)}</select></label>
      <label>Idadi ya Magunia<div className="soko-bag-counter"><button type="button" onClick={() => setBagCount((count) => Math.max(1, count - 1))}>−</button><strong>{bagCount}</strong><button type="button" onClick={() => setBagCount((count) => count + 1)}>+</button></div></label>
      <div className="soko-bag-quick">{[1, 5, 10].map((amount) => <button type="button" key={amount} onClick={() => setBagCount((count) => count + amount)}>+{amount}</button>)}</div>
      <label>Uzito halisi wa gunia (kg)<input name="bag_weight_kg" type="number" min="0.001" step="0.001" defaultValue={workspace?.cooperative?.default_bag_weight_kg || ''} required /></label>
      <label>Tarehe ya mavuno<input name="harvest_date" type="date" required /></label>
      <label>Ubora wa mavuno<input name="quality" placeholder="Mfano: Daraja A" /></label>
      <label className="soko-harvest-wide">Maelezo (si lazima)<input name="notes" maxLength={3000} /></label>
      <button type="submit" className="soko-primary soko-harvest-submit"><Plus size={16} /> Weka Mavuno</button>
    </form>

    <section className="soko-ledger">
      <div className="soko-panel-heading"><div><p>LEJA YA KWELI YA KIKUNDI</p><h2>Mavuno ya Wanachama</h2></div><div className="soko-ledger-actions"><div className="soko-live"><span /> Sasisho kila sekunde 45</div><button type="button" className="soko-refresh" onClick={() => loadWorkspace(true)} disabled={isRefreshing} aria-label="Sasisha leja" title="Sasisha leja"><RefreshCw size={14} className={isRefreshing ? 'soko-refreshing' : ''} /><span>Sasisha</span></button></div></div>
      {ledger.length === 0 ? <div className="soko-state"><Package size={28} /><p>Bado hakuna mchango uliorekodiwa.</p></div> : <div className="soko-table-wrap"><table><thead><tr><th>Jina la Mkulima</th><th>Namba ya Simu</th><th>Aina ya Zao</th><th>Magunia</th><th>Tarehe</th><th>Hali ya Malipo</th></tr></thead><tbody>{ledger.map((row) => <tr key={row.id}><td>{row.farmer_name}</td><td>{row.farmer_phone || '—'}</td><td>{row.crop}</td><td>{row.bags} × {row.bag_weight_kg}kg</td><td>{row.harvest_date}</td><td><span className="soko-payment-state">{row.status === 'verified' ? 'Imethibitishwa' : 'Inakusanywa'}</span></td></tr>)}</tbody></table></div>}
    </section>

    <section className="soko-opportunities">
      <div className="soko-panel-heading"><div><p>UCHANGANUZI WA MASOKO</p><h2>Mikoa 5 Bora</h2></div><TrendingUp size={20} /></div>
      {opportunities.length === 0 ? <div className="soko-state"><Package size={28} /><h3>Haitoshi kutengeneza uorodheshaji wa kikamilifu</h3><p>Bei za kweli na viwango vya usafirishaji vinahitajika kabla ya hesabu ya faida.</p></div> : <div className="soko-opportunity-grid">{opportunities.map((item, index) => <article key={`${item.crop}-${item.region}`}><div className="soko-rank">0{index + 1}</div><span className="soko-market-source">Taarifa: {item.source}</span><h3>{item.region}</h3><p>{item.crop} · {item.market}</p><dl><div><dt>Bei ya gunia</dt><dd>{money(item.price_per_kg * item.bag_weight_kg)}</dd></div><div><dt>Jumla ya mauzo</dt><dd>{money(item.gross_revenue)}</dd></div><div><dt>Usafirishaji</dt><dd>{money(item.transport_cost)}</dd></div><div><dt>Makato ya maendeleo</dt><dd>{item.development_fund_percent}% · {money(item.development_fund_amount)}</dd></div><div><dt>Faida halisi</dt><dd>{money(item.net_profit)}</dd></div></dl><div className="soko-payout"><span>Tarehe ya malipo inayokadiriwa</span><strong>{item.estimated_payout_date}</strong></div></article>)}</div>}
    </section>

    <section className="soko-progress"><div className="soko-panel-heading"><div><p>FUATILIA UENDELEAJI</p><h2>Safari ya Mauzo</h2></div></div><div className="soko-stepper">{['Ukusanyaji Mavuno', 'Usafirishaji', 'Mauzo Sokoni', 'Malipo kwa Wakulima'].map((step, index) => <div className={index === 0 ? 'active' : ''} key={step}><span>{index + 1}</span><strong>{step}</strong></div>)}</div></section>
  </section>;
}

export default function CooperativeMarketplace() {
  const { user } = useAuth();
  const [mine, setMine] = useState({ memberships: { data: [] }, submitted: [] });
  const [loading, setLoading] = useState(true);

  const loadMine = async () => {
    setLoading(true);
    try { setMine(await fetchMyCooperatives()); } finally { setLoading(false); }
  };
  useEffect(() => { loadMine(); }, []);

  const activeMembership = (mine.memberships?.data || []).find((membership) => membership.status === 'active');
  const content = loading ? <div className="soko-state"><LoaderCircle className="soko-spin" /> Inapakia eneo lako...</div> : activeMembership?.cooperative ? <CooperativeWorkspace cooperative={activeMembership.cooperative} user={user} /> : <CooperativeDirectory onJoined={loadMine} />;
  return <DashboardLayout breadcrumb="Soko la Wakulima" activeAction="cooperative-market">{content}</DashboardLayout>;
}
