import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Plus,
  Scale,
  Search,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../api/axios';
import BrandLeafLoader from '../components/BrandLeafLoader';
import NotificationBell from '../components/NotificationBell';
import './CollectorDashboard.css';

const money = (value) => `TSh ${Number(value || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 2 })}`;
const weight = (value) => `${Number(value || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 2 })} kg`;
const dateLabel = (value) => {
  if (!value) return 'Haijawekwa';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Haijawekwa';
  return new Intl.DateTimeFormat('sw-TZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};
const requestError = (error, fallback) =>
  Object.values(error?.response?.data?.errors || {}).flat()[0]
  || error?.response?.data?.message
  || fallback;

const navigation = [
  { id: 'collector-overview', label: 'Muhtasari wa kituo', icon: LayoutDashboard },
  { id: 'collector-intake', label: 'Uhakiki wa mizigo', icon: ClipboardCheck },
  { id: 'collector-settlement', label: 'Mauzo na hesabu', icon: Truck },
  { id: 'collector-farmer-ledger', label: 'Leja ya wakulima', icon: Wallet },
];
const EMPTY_ROWS = [];

export default function CollectorDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState(navigation[0].id);
  const [search, setSearch] = useState('');
  const [weights, setWeights] = useState({});
  const [showDirectEntry, setShowDirectEntry] = useState(false);
  const [settlement, setSettlement] = useState({
    crop_type: '',
    destination_market: '',
    actual_selling_price: '',
    price_unit: 'kg',
    actual_transport_cost_total: '0',
    membership_and_other_deductions_total: '0',
    deduction_unit: 'amount',
    payout_date: new Date().toISOString().slice(0, 10),
  });

  const loadWorkspace = useCallback(async () => {
    try {
      const response = await api.get('/collector/workspace');
      setWorkspace(response.data.data);
      setError('');
    } catch (requestErrorValue) {
      setError(requestError(requestErrorValue, 'Imeshindikana kupakia taarifa za kituo.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadWorkspace);
  }, [loadWorkspace]);

  const contributions = workspace?.contributions || EMPTY_ROWS;
  const settlementCrops = workspace?.settlement_crops || EMPTY_ROWS;
  const selectedCrop = settlementCrops.find((crop) => crop.crop_type === settlement.crop_type)
    || settlementCrops[0];
  const cropOptions = [...new Set(contributions.map((row) => row.crop).filter(Boolean))];
  const directCropOptions = cropOptions.length
    ? cropOptions
    : ['Mahindi', 'Mpunga', 'Maharage', 'Alizeti', 'Mtama', 'Ulezi'];
  const filteredContributions = contributions.filter((row) =>
    `${row.farmer_name || ''} ${row.crop || ''}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const salePrice = Number(settlement.actual_selling_price || 0);
  const saleBasis = settlement.price_unit === 'bag'
    ? Number(selectedCrop?.total_bags || 0)
    : Number(selectedCrop?.total_weight_kg || 0);
  const grossRevenue = Math.round(salePrice * saleBasis * 100) / 100;
  const deductionInput = Number(settlement.membership_and_other_deductions_total || 0);
  const deductionsAmount = settlement.deduction_unit === 'percent'
    ? Math.round(grossRevenue * deductionInput) / 100
    : deductionInput;
  const totalCosts = Number(settlement.actual_transport_cost_total || 0) + deductionsAmount;
  const netProfit = Math.round((grossRevenue - totalCosts) * 100) / 100;
  const netPerKg = Number(selectedCrop?.total_weight_kg || 0) > 0
    ? netProfit / Number(selectedCrop.total_weight_kg)
    : 0;
  const netPerBag = Number(selectedCrop?.total_bags || 0) > 0
    ? netProfit / Number(selectedCrop.total_bags)
    : 0;

  const clearMessages = () => {
    setError('');
    setNotice('');
  };

  const verifyIntake = async (contribution) => {
    clearMessages();
    setWorking(`intake-${contribution.id}`);
    try {
      const response = await api.patch(`/collector/contributions/${contribution.id}/intake`, {
        verified_weight_kg: weights[contribution.id] ?? contribution.declared_weight_kg,
      });
      setNotice(response.data.message || 'Mizigo imehakikiwa.');
      await loadWorkspace();
    } catch (requestErrorValue) {
      setError(requestError(requestErrorValue, 'Imeshindikana kuhakiki mzigo.'));
    } finally {
      setWorking('');
    }
  };

  const createDirectIntake = async (event) => {
    event.preventDefault();
    clearMessages();
    setWorking('direct-intake');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      product: form.get('product'),
      bags: form.get('bags'),
      verified_weight_kg: form.get('verified_weight_kg'),
    };
    if (form.get('farmer_id')) payload.farmer_id = form.get('farmer_id');
    try {
      const response = await api.post('/collector/direct-intakes', payload);
      setNotice(response.data.message || 'Mchango wa kituoni umehifadhiwa.');
      formElement.reset();
      setShowDirectEntry(false);
      await loadWorkspace();
    } catch (requestErrorValue) {
      setError(requestError(requestErrorValue, 'Imeshindikana kuhifadhi mchango wa kituoni.'));
    } finally {
      setWorking('');
    }
  };

  const submitSettlement = async (event) => {
    event.preventDefault();
    clearMessages();
    if (!selectedCrop) {
      setError('Hakuna mzigo uliohakikiwa wa kufunga kwa sasa.');
      return;
    }
    setWorking('settlement');
    const settlementData = Object.fromEntries(
      Object.entries(settlement).filter(([key]) => key !== 'deduction_unit'),
    );
    try {
      const response = await api.post('/collector/settlements', {
        ...settlementData,
        crop_type: selectedCrop.crop_type,
        membership_and_other_deductions_total: deductionsAmount,
      });
      setNotice(response.data.message || 'Hesabu imefungwa na leja zimesasishwa.');
      setSettlement((current) => ({
        ...current,
        actual_selling_price: '',
        actual_transport_cost_total: '0',
        membership_and_other_deductions_total: '0',
      }));
      await loadWorkspace();
    } catch (requestErrorValue) {
      setError(requestError(requestErrorValue, 'Imeshindikana kufunga hesabu ya mauzo.'));
    } finally {
      setWorking('');
    }
  };

  const markDisbursed = async (batchId) => {
    clearMessages();
    setWorking(`batch-${batchId}`);
    try {
      const response = await api.post(`/collector/batches/${batchId}/disburse`);
      setNotice(response.data.message || 'Malipo yamethibitishwa.');
      await loadWorkspace();
    } catch (requestErrorValue) {
      setError(requestError(requestErrorValue, 'Imeshindikana kuthibitisha malipo.'));
    } finally {
      setWorking('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const goToSection = (id) => {
    setActiveTab(id);
    setSidebarOpen(false);
    document.querySelector('.collector-main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return <main className="collector-loading"><BrandLeafLoader label="Inapakia kituo cha ukusanyaji..." /></main>;
  }

  const summary = workspace?.summary || {};
  const batches = workspace?.batches || [];
  const members = workspace?.members || [];

  return <div className="collector-shell">
    <button
      type="button"
      className={`collector-overlay ${sidebarOpen ? 'visible' : ''}`}
      aria-label="Funga menyu"
      onClick={() => setSidebarOpen(false)}
    />
    <aside
      className={`collector-sidebar ${sidebarOpen ? 'is-open' : ''} ${sidebarExpanded ? 'is-expanded' : ''}`}
      onMouseEnter={() => setSidebarExpanded(true)}
      onMouseLeave={() => setSidebarExpanded(false)}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') setSidebarExpanded((current) => !current);
      }}
    >
      <div className="collector-brand">
        <span className="collector-brand-icon"><PackageCheck size={21} /></span>
        <strong>Kituo cha Ukusanyaji</strong>
        <button type="button" className="collector-close" aria-label="Funga menyu" onClick={() => setSidebarOpen(false)}><X size={19} /></button>
      </div>
      <p className="collector-nav-label">KAZI ZA KITUO</p>
      <nav aria-label="Menyu ya kituo">
        {navigation.map(({ id, label, icon: Icon }) => <button
          type="button"
          key={id}
          className={`collector-nav-link ${activeTab === id ? 'active' : ''}`}
          onClick={() => goToSection(id)}
          title={label}
          aria-label={label}
        >
          <Icon size={19} />
          <span>{label}</span>
        </button>)}
      </nav>
      <div className="collector-sidebar-spacer" />
      <div className="collector-sidebar-profile">
        <span className="collector-avatar">{user?.name?.charAt(0) || 'M'}</span>
        <span><strong>{user?.name || 'Mkusanyaji'}</strong><small>Mkusanyaji wa kituo</small></span>
      </div>
      <button type="button" className="collector-logout" onClick={handleLogout}><LogOut size={17} /><span>Toka</span></button>
    </aside>

    <main className="collector-main">
      <header className="collector-topbar">
        <button type="button" className="collector-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Fungua menyu"><Menu size={21} /></button>
        <div className="collector-cooperative-heading">
          <span>KITUO CHA UKUSANYAJI</span>
          <strong>{workspace?.cooperative?.name || 'Kituo chako'}</strong>
          <span className="collector-verified"><BadgeCheck size={15} /> Ushirika {workspace?.cooperative?.verification_status === 'verified' ? 'umeidhinishwa' : 'unasubiri uthibitisho'}</span>
        </div>
        <div className="collector-topbar-actions">
          <NotificationBell />
        </div>
      </header>

      <div className="collector-content">
        {error && <div className="collector-message error" role="alert">{error}</div>}
        {notice && <div className="collector-message success" role="status">{notice}</div>}

        {activeTab === 'collector-overview' && <section id="collector-overview" className="collector-section collector-overview">
          <div className="collector-welcome">
            <div>
              <p className="collector-eyebrow">KITUO CHA UKUSANYAJI MAZAO</p>
              <h1>Muhtasari wa Kituo</h1>
              <p>Dhibiti mapokezi, uzani halisi na malipo ya wakulima katika <strong>{workspace?.cooperative?.name || 'ushirika wako'}</strong>.</p>
              <span className="collector-location"><MapPin size={15} /> {[workspace?.cooperative?.district, workspace?.cooperative?.region].filter(Boolean).join(', ') || 'Eneo la kituo'}</span>
            </div>
            <span className="collector-welcome-mark"><PackageCheck size={35} /></span>
          </div>

          <div className="collector-kpis">
            <article><span className="collector-kpi-icon amber"><ClipboardCheck size={19} /></span><div><small>Magunia yaliyowasilishwa</small><strong>{Number(summary.pending_intake_bags || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</strong><span>Yanasubiri kupimwa</span></div></article>
            <article><span className="collector-kpi-icon green"><Scale size={19} /></span><div><small>Yaliyohakikiwa ghalani</small><strong>{Number(summary.verified_stock_bags || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</strong><span>Yanasubiri mauzo</span></div></article>
            <article><span className="collector-kpi-icon purple"><Truck size={19} /></span><div><small>Mzigo uliouzwa</small><strong>{Number(summary.dispatched_or_sold_bags || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</strong><span>Magunia yaliyofungwa</span></div></article>
            <article><span className="collector-kpi-icon mint"><Wallet size={19} /></span><div><small>Faida kamili iliyofungwa</small><strong>{money(summary.confirmed_net_payouts)}</strong><span>Faida halisi ya wakulima</span></div></article>
          </div>
        </section>}

        {activeTab === 'collector-intake' && <section id="collector-intake" className="collector-section collector-panel">
          <div className="collector-section-heading">
            <div><p className="collector-eyebrow">MAPOKEZI NA MIZANI</p><h2>Uhakiki wa Mizigo Ghalani</h2><span>Pima mizigo kwa mizani na thibitisha uzito halisi kabla ya mauzo.</span></div>
            <button type="button" className="collector-button secondary" onClick={() => setShowDirectEntry((value) => !value)}><Plus size={16} /> Ingiza Mzigo wa Kituoni</button>
          </div>
          {showDirectEntry && <form className="collector-direct-form" onSubmit={createDirectIntake}>
            <label>Mwanachama<select name="farmer_id" defaultValue=""><option value="">Mimi / Mkusanyaji</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
            <label>Zao<select name="product" required>{directCropOptions.map((crop) => <option value={crop} key={crop}>{crop}</option>)}</select></label>
            <label>Idadi ya magunia<input type="number" name="bags" required min="1" step="1" defaultValue="1" /></label>
            <label>Uzito halisi (kg)<input type="number" name="verified_weight_kg" required min="0.01" step="0.01" /></label>
            <button type="submit" className="collector-button primary" disabled={working === 'direct-intake'}>{working === 'direct-intake' ? <BrandLeafLoader size={16} compact /> : <CheckCircle2 size={16} />} Hifadhi Mzigo</button>
          </form>}
          <div className="collector-table-toolbar">
            <label className="collector-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tafuta mwanachama au zao" /></label>
            <span>{filteredContributions.length} michango</span>
          </div>
          <div className="collector-table-wrap">
            <table className="collector-table">
              <thead><tr><th>Mwanachama</th><th>Zao</th><th>Magunia</th><th>Uzito uliotajwa (kg)</th><th>Uzito wa mizani (kg)</th><th>Hali</th><th>Kitendo</th></tr></thead>
              <tbody>
                {filteredContributions.length === 0
                  ? <tr><td colSpan="7" className="collector-empty">Hakuna mizigo iliyopatikana.</td></tr>
                  : filteredContributions.map((row) => <tr key={row.id}>
                    <td><strong>{row.farmer_name || 'Mwanachama'}</strong></td>
                    <td>{row.crop}</td>
                    <td>{Number(row.bags || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</td>
                    <td>{weight(row.declared_weight_kg)}</td>
                    <td>{row.is_verified_at_center
                      ? weight(row.verified_weight_kg)
                      : <input
                        className="collector-weight-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        aria-label={`Uzito halisi wa ${row.farmer_name || 'mwanachama'} kwa ${row.crop}`}
                        value={weights[row.id] ?? (row.declared_weight_kg || '')}
                        onChange={(event) => setWeights((current) => ({ ...current, [row.id]: event.target.value }))}
                      />}</td>
                    <td><span className={`collector-status ${row.is_verified_at_center ? 'verified' : 'pending'}`}>{row.is_verified_at_center ? 'Imethibitishwa' : 'Inasubiri kupimwa'}</span></td>
                    <td>{row.is_verified_at_center
                      ? <span className="collector-done"><CheckCircle2 size={15} /> Tayari</span>
                      : <button
                        type="button"
                        className="collector-button small primary"
                        disabled={working === `intake-${row.id}`}
                        onClick={() => verifyIntake(row)}
                      >
                        {working === `intake-${row.id}` ? <BrandLeafLoader size={14} compact /> : <Scale size={14} />}
                        Hakiki Mzigo
                      </button>}</td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </section>}

        {activeTab === 'collector-settlement' && <section id="collector-settlement" className="collector-section collector-panel">
          <div className="collector-section-heading">
            <div><p className="collector-eyebrow">MAUZO NA MAKATO</p><h2>Usafirishaji na Hesabu Halisi</h2><span>Funga hesabu kwa kutumia bei ya mauzo na gharama halisi za mzigo.</span></div>
            <span className="collector-live-tag"><span /> Hesabu ya moja kwa moja</span>
          </div>
          {settlementCrops.length === 0
            ? <div className="collector-empty-state"><PackageCheck size={25} /><strong>Hakuna mzigo ulio tayari kuuzwa</strong><span>Thibitisha kwanza uzito wa magunia ghalani.</span></div>
            : <form className="collector-settlement-layout" onSubmit={submitSettlement}>
              <div className="collector-settlement-fields">
                <label>Zao na mzigo<select value={selectedCrop?.crop_type || ''} onChange={(event) => setSettlement((current) => ({ ...current, crop_type: event.target.value }))}>
                  {settlementCrops.map((crop) => <option value={crop.crop_type} key={crop.crop_type}>{crop.crop_type} · {crop.total_bags} magunia</option>)}
                </select></label>
                <div className="collector-stock-chip"><PackageCheck size={16} /><span>{selectedCrop?.contribution_count || 0} michango</span><strong>{weight(selectedCrop?.total_weight_kg)}</strong></div>
                <label>Soko lililopelekwa mzigo<input value={settlement.destination_market} onChange={(event) => setSettlement((current) => ({ ...current, destination_market: event.target.value }))} placeholder="Mf. Dar es Salaam - Tandale" required maxLength={180} /></label>
                <div className="collector-price-row">
                  <label>Bei halisi ya mauzo<select value={settlement.price_unit} onChange={(event) => setSettlement((current) => ({ ...current, price_unit: event.target.value }))}><option value="kg">Kwa kilo (TSh/kg)</option><option value="bag">Kwa gunia (TSh/gunia)</option></select></label>
                  <label>Kiasi (TSh)<input type="number" min="0.01" step="0.01" value={settlement.actual_selling_price} onChange={(event) => setSettlement((current) => ({ ...current, actual_selling_price: event.target.value }))} required /></label>
                </div>
                <label>Gharama halisi ya usafiri (TSh)<input type="number" min="0" step="0.01" value={settlement.actual_transport_cost_total} onChange={(event) => setSettlement((current) => ({ ...current, actual_transport_cost_total: event.target.value }))} required /></label>
                <div className="collector-deduction-row">
                  <label>Makato ya uanachama na ushuru<select value={settlement.deduction_unit} onChange={(event) => setSettlement((current) => ({ ...current, deduction_unit: event.target.value }))}><option value="amount">Kiasi (TSh)</option><option value="percent">Asilimia (%)</option></select></label>
                  <label>{settlement.deduction_unit === 'percent' ? 'Kiwango (%)' : 'Kiasi (TSh)'}<input type="number" min="0" max={settlement.deduction_unit === 'percent' ? 100 : undefined} step="0.01" value={settlement.membership_and_other_deductions_total} onChange={(event) => setSettlement((current) => ({ ...current, membership_and_other_deductions_total: event.target.value }))} required /></label>
                </div>
                <label>Tarehe ya malipo kwa wakulima<input type="date" value={settlement.payout_date} onChange={(event) => setSettlement((current) => ({ ...current, payout_date: event.target.value }))} required /></label>
              </div>
              <aside className="collector-preview">
                <p className="collector-eyebrow">MUHTASARI WA MAUZO</p>
                <h3>Makadirio ya hesabu halisi</h3>
                <div><span>Jumla ya mauzo</span><strong>{money(grossRevenue)}</strong></div>
                <div><span>Usafiri na makato</span><strong className="cost">{money(totalCosts)}</strong></div>
                <div className="net"><span>Faida kamili halisi</span><strong>{money(netProfit)}</strong></div>
                <div><span>Faida halisi kwa kilo</span><strong>{money(netPerKg)} / kg</strong></div>
                <div><span>Faida halisi kwa gunia</span><strong>{money(netPerBag)} / gunia</strong></div>
                <p className="collector-preview-note">Faida itagawiwa kwa uwiano wa uzito wa mizani wa kila mwanachama.</p>
                <button type="submit" className="collector-button primary wide" disabled={working === 'settlement' || !selectedCrop || netProfit < 0}>
                  {working === 'settlement' ? <BrandLeafLoader size={16} compact /> : <CheckCircle2 size={17} />}
                  Funga Hesabu &amp; Chapisha Faida Kamili Kwa Wakulima
                </button>
              </aside>
            </form>}
        </section>}

        {activeTab === 'collector-farmer-ledger' && <section id="collector-farmer-ledger" className="collector-section collector-panel">
          <div className="collector-section-heading">
            <div><p className="collector-eyebrow">LEJA YA WAKULIMA</p><h2>Faida na Malipo Yaliyofungwa</h2><span>Hesabu iliyothibitishwa husawazishwa moja kwa moja kwenye leja ya ushirika ya kila mkulima.</span></div>
            <span className="collector-sync-badge"><CheckCircle2 size={15} /> Inasawazishwa</span>
          </div>
          <div className="collector-table-wrap">
            <table className="collector-table">
              <thead><tr><th>Soko na zao</th><th>Uzito uliouzwa</th><th>Jumla ya faida</th><th>Tarehe ya malipo</th><th>Hali</th><th>Kitendo</th></tr></thead>
              <tbody>{batches.length === 0
                ? <tr><td colSpan="6" className="collector-empty">Bado hakuna hesabu ya mauzo iliyofungwa.</td></tr>
                : batches.map((batch) => <tr key={batch.id}>
                  <td><strong>{batch.destination_market}</strong><small>{batch.crop_type} · {batch.contributions_count || 0} michango</small></td>
                  <td>{weight(batch.total_weight_kg)}</td>
                  <td><strong className="collector-money-positive">{money(batch.net_profit_total)}</strong></td>
                  <td>{dateLabel(batch.payout_date)}</td>
                  <td><span className={`collector-status ${batch.status === 'disbursed' ? 'verified' : 'pending'}`}>{batch.status === 'disbursed' ? 'Imelipwa' : 'Imethibitishwa'}</span></td>
                  <td>{batch.status === 'sold_settled'
                    ? <button type="button" className="collector-button small secondary" disabled={working === `batch-${batch.id}`} onClick={() => markDisbursed(batch.id)}>{working === `batch-${batch.id}` ? <BrandLeafLoader size={14} compact /> : <Wallet size={14} />} Thibitisha Malipo</button>
                    : <span className="collector-done"><CheckCircle2 size={15} /> Imekamilika</span>}</td>
                </tr>)}</tbody>
            </table>
          </div>
          <div className="collector-farmer-sync-note"><Users size={17} /><span>Kila mkulima anaona kiasi chake kilichogawiwa, soko halisi na tarehe ya malipo kwenye <strong>Soko la Wakulima</strong>.</span><ChevronRight size={17} /></div>
        </section>}

        <footer className="collector-footer"><Clock3 size={14} /> Taarifa husasishwa baada ya kila uhakiki na kufungwa kwa hesabu.</footer>
      </div>
    </main>
  </div>;
}
