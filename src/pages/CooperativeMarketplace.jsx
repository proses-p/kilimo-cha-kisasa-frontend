import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, Bot, CalendarDays, CheckCircle2, Clock3, MapPin, Package, Plus, RefreshCw, Scale, ShieldCheck, SlidersHorizontal, Sprout, Users, Wallet, X } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import BrandLeafLoader from '../components/BrandLeafLoader';
import { fetchCooperatives, fetchMyCooperatives, requestCooperativeMembership } from '../services/cooperativeService';
import { fetchSokoWorkspace, submitSokoBags } from '../services/sokoWorkspaceService';
import api from '../api/axios';
import './CooperativeMarketplace.css';

const swahiliError = (error, fallback) => Object.values(error?.response?.data?.errors || {}).flat()[0] || error?.response?.data?.message || fallback;
const money = (value) => `TZS ${Number(value || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 0 })}`;
const estimateMoney = (value) => {
  const amount = Number(value || 0);
  return `${amount < 0 ? '-Tsh ' : 'Tsh '}${Math.abs(amount).toLocaleString('sw-TZ', { maximumFractionDigits: 0 })}`;
};
const fallbackCropOptions = ['Mahindi', 'Mpunga', 'Maharage', 'Alizeti', 'Mtama', 'Ulezi', 'Karanga', 'Kahawa'];
const fallbackCooperativeImage = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=240&q=82';
const cooperativeRegions = [
  'Arusha', 'Dar es Salaam', 'Dodoma', 'Geita', 'Iringa', 'Kagera', 'Katavi',
  'Kigoma', 'Kilimanjaro', 'Lindi', 'Manyara', 'Mara', 'Mbeya', 'Morogoro',
  'Mtwara', 'Mwanza', 'Njombe', 'Pemba Kaskazini', 'Pemba Kusini', 'Pwani',
  'Rukwa', 'Ruvuma', 'Shinyanga', 'Simiyu', 'Singida', 'Songwe', 'Tabora',
  'Tanga', 'Unguja Kaskazini', 'Unguja Kusini', 'Mjini Magharibi',
];
const cooperativeJourney = [
  {
    title: 'Jiunge na Ushirika',
    description: 'Jiunge na chama cha ushirika kilichothibitishwa na uongozi wa eneo lako kwa uwazi na usalama.',
    image: 'https://images.unsplash.com/photo-1592982537447-6f2a6a0a7f0d?auto=format&fit=crop&w=1400&q=88',
    alt: 'Mkulima akifanya kazi shambani',
  },
  {
    title: 'Pata Mavuno Yako',
    description: 'Vuna mazao yako, funga magunia yako kwa ubora, na uyarekodi moja kwa moja kwenye mfumo.',
    image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=1400&q=88',
    alt: 'Mahindi yakiwa tayari kuvunwa shambani',
  },
  {
    title: 'Peleka Mavuno Ghalani',
    description: 'Peleka mzigo wako kwenye kituo au ghala la ukusanyaji lililo karibu nawe ili uhakikiwe uzito.',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=88',
    alt: 'Mashamba ya mazao yanayoelekea kituo cha ukusanyaji',
  },
  {
    title: 'Uza na Upate Faida',
    description: 'Uza kwa bei kubwa ya soko la pamoja na upokee faida yako kamili moja kwa moja baada ya mauzo.',
    image: 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=1400&q=88',
    alt: 'Mavuno na mapato ya mkulima',
  },
];
const cropImages = [
  { terms: ['mahindi', 'maize', 'corn', 'nafaka'], url: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=240&q=82' },
  { terms: ['alizeti', 'sunflower', 'mafuta'], url: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=240&q=82' },
  { terms: ['mpunga', 'rice', 'paddy'], url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=240&q=82' },
  { terms: ['maharage', 'beans', 'bean'], url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=240&q=82' },
];
const cropAliases = {
  mahindi: 'maize',
  'mahindi meupe': 'maize',
  maize: 'maize',
  'maize-white': 'maize',
  corn: 'maize',
  mpunga: 'rice',
  mchele: 'rice',
  rice: 'rice',
  paddy: 'rice',
  maharage: 'beans',
  'maharage makavu': 'beans',
  'maharage mabichi': 'beans',
  beans: 'beans',
  bean: 'beans',
  'beans-dry': 'beans',
  'beans-green': 'beans',
  'beans-spotted': 'beans',
  kabichi: 'cabbage',
  cabbage: 'cabbage',
  karoti: 'carrots',
  carrot: 'carrots',
  carrots: 'carrots',
  letusi: 'lettuce',
  lettuce: 'lettuce',
  vitunguu: 'onions',
  onion: 'onions',
  onions: 'onions',
  'viazi mviringo': 'potatoes-irish',
  'potatoes-irish': 'potatoes-irish',
  'viazi vitamu': 'sweet-potatoes',
  'sweet-potatoes': 'sweet-potatoes',
  alizeti: 'sunflower',
  sunflower: 'sunflower',
  kahawa: 'coffee',
  coffee: 'coffee',
  ngano: 'wheat',
  wheat: 'wheat',
  soya: 'soybeans',
  soybeans: 'soybeans',
  mtama: 'sorghum',
  sorghum: 'sorghum',
  ulezi: 'millet',
  'ulezi wa vidole': 'millet',
  millet: 'millet',
  'millet-bulrush': 'millet',
  'millet-finger': 'millet',
  karanga: 'groundnut',
  groundnut: 'groundnut',
  groundnuts: 'groundnut',
  peanut: 'groundnut',
  tomatoes: 'tomatoes',
  tomato: 'tomatoes',
  nyanya: 'tomatoes',
  'tomatoes-bitter': 'tomatoes',
};
const cropKey = (crop) => {
  const normalized = String(crop || '').trim().toLowerCase();
  return cropAliases[normalized] || normalized;
};
const isHarvestCrop = (crop) => {
  const normalized = String(crop || '').trim().toLowerCase();
  return Boolean(normalized)
    && !normalized.includes('flour')
    && !normalized.startsWith('meat-')
    && !normalized.includes('fish')
    && normalized !== 'sugar';
};
const resolvePublicAsset = (path) => {
  if (!path || /^(https?:|data:|blob:)/i.test(path)) return path;
  const apiRoot = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '').replace(/\/+$/, '');
  return `${apiRoot}${String(path).startsWith('/') ? path : `/${path}`}`;
};
const cropName = (crop) => ({
  maize: 'Mahindi',
  corn: 'Mahindi',
  'maize-white': 'Mahindi meupe',
  rice: 'Mpunga',
  paddy: 'Mpunga',
  beans: 'Maharage',
  bean: 'Maharage',
  'beans-dry': 'Maharage makavu',
  'beans-green': 'Maharage mabichi',
  'beans-spotted': 'Maharage yenye madoa',
  sunflower: 'Alizeti',
  coffee: 'Kahawa',
  sorghum: 'Mtama',
  millet: 'Ulezi',
  'millet-bulrush': 'Ulezi wa bulrush',
  'millet-finger': 'Ulezi wa vidole',
  groundnut: 'Karanga',
  groundnuts: 'Karanga',
  peanut: 'Karanga',
  cabbage: 'Kabichi',
  carrots: 'Karoti',
  lettuce: 'Letusi',
  onions: 'Vitunguu',
  'potatoes-irish': 'Viazi mviringo',
  soybeans: 'Soya',
  'sweet-potatoes': 'Viazi vitamu',
  tomatoes: 'Nyanya',
  'tomatoes-bitter': 'Nyanya chungu',
  wheat: 'Ngano',
}[String(crop || '').trim().toLowerCase()] || crop || 'Zao');
const cooperativeCropImage = (cooperative) => {
  const crop = (cooperative.primary_crops || []).join(' ').toLowerCase();
  return cropImages.find(({ terms }) => terms.some((term) => crop.includes(term)))?.url
    || cooperative.cover_image_path
    || fallbackCooperativeImage;
};
const harvestStatus = (status) => ({
  verified: 'Imethibitishwa',
  corrected: 'Imerekebishwa',
  pending_verification: 'Inasubiri uhakiki',
  submitted: 'Imewasilishwa',
}[status] || 'Inasubiri uhakiki');

function formattedDate(date) {
  if (!date) return null;
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat('sw-TZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

function PpmMarketInsight({ crop, market }) {
  const hasNetEstimate = market?.net_profit !== null && market?.net_profit !== undefined;
  const hasMarketPrice = Boolean(market);
  const fallbackMessage = !hasMarketPrice
    ? 'Bei za soko za zao hili hazijapatikana kwa sasa. Hakuna faida wala tarehe ya malipo inayokadiriwa bila bei iliyorekodiwa.'
    : !hasNetEstimate
      ? 'Bei za soko zinaonekana, lakini kiwango cha usafiri kilichothibitishwa hakipo kwa njia hii. Faida halisi na tarehe ya malipo havikadiriwi mpaka gharama hiyo iwekwe.'
      : Number(market.net_profit) < 0
        ? 'Gharama ya usafiri na makato yanazidi mapato katika makadirio haya. Kagua bei na kiwango cha usafiri kabla ya kupanga mauzo; haya si malipo yaliyohakikishwa.'
        : 'Bei ya soko, usafiri na makato vimejumuishwa kwenye hesabu hii. Hakiki tarehe ya bei na masharti ya kikundi kabla ya kufanya uamuzi wa mauzo.';
  const [commentary, setCommentary] = useState(fallbackMessage);

  useEffect(() => {
    let cancelled = false;
    setCommentary(fallbackMessage);
    if (!hasNetEstimate || !crop || !market?.region) return () => { cancelled = true; };

    api.post('/public/market-advisor', {
      product: crop,
      question: `Kwa Kiswahili, toa ushauri mfupi kwa mkulima kuhusu zao la ${crop} katika soko la ${market.region}. Usitoe namba, bei, kiasi cha faida au tarehe. Usibuni taarifa; eleza kwa jumla kuwa makadirio yanategemea bei, usafiri na makato yaliyorekodiwa.`,
    }).then((response) => {
      if (cancelled) return;
      const reply = response.data?.reply?.trim();
      const narrative = reply?.trim();
      if (narrative && !/\d/.test(narrative)) setCommentary(narrative);
    }).catch(() => {
      if (!cancelled) setCommentary(fallbackMessage);
    });

    return () => { cancelled = true; };
  }, [crop, fallbackMessage, hasNetEstimate, market?.region]);

  return <article className="soko-ppm-insight">
    <div className="soko-ppm-heading"><span className="soko-ppm-icon"><Bot size={20} /></span><div><p>UCHAMBUZI WA AKILI BANDIA</p><h3>Ushauri wa PPM</h3></div><span className="soko-ppm-live"><i /> Hai</span></div>
    <p className="soko-ppm-message">{commentary}</p>
    {hasMarketPrice && <div className="soko-ppm-facts">
      <span>Zao: <strong>{cropName(crop)}</strong></span>
      <span>Soko: <strong>{market.region}</strong></span>
      <span>Msingi wa bei: <strong>Bei ya Jumla Sokoni</strong></span>
      <span>Tarehe ya taarifa ya bei: <strong>{formattedDate(market.price_date) || 'Haijatajwa'}</strong></span>
      {hasNetEstimate ? <>
        <span>Faida halisi / gunia: <strong className={Number(market.profit_per_bag) < 0 ? 'soko-estimate-negative' : 'soko-estimate-positive'}>{estimateMoney(market.profit_per_bag)}</strong></span>
        <span>Kiwango cha faida: <strong>{Number(market.price_per_bag) > 0 ? `${(Number(market.profit_per_bag) / Number(market.price_per_bag) * 100).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}%` : 'Haijakokotolewa'}</strong></span>
        <span>Tarehe inayokadiriwa ya malipo: <strong>{formattedDate(market.estimated_payout_date) || 'Haijakokotolewa'}</strong></span>
      </> : <span className="soko-ppm-warning">Faida halisi na muda wa malipo vinasubiri kiwango cha usafiri kilichothibitishwa.</span>}
    </div>}
  </article>;
}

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

function CooperativeDirectory({ onJoined }) {
  const [region, setRegion] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [cooperatives, setCooperatives] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, per_page: 12, total: 0 });
  const [activeParams, setActiveParams] = useState({});
  const [loading, setLoading] = useState(true);
  const [gpsStatus, setGpsStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [activeJourneyStep, setActiveJourneyStep] = useState(0);
  const [journeyPaused, setJourneyPaused] = useState(false);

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

  useEffect(() => { void Promise.resolve().then(() => load()); }, []);

  useEffect(() => {
    if (journeyPaused) return undefined;
    const interval = window.setInterval(() => {
      setActiveJourneyStep((current) => (current + 1) % cooperativeJourney.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [journeyPaused]);

  const filterByRegion = (nextRegion) => {
    setRegion(nextRegion);
    setFilterOpen(false);
    load(nextRegion ? { region: nextRegion } : {}, 1);
  };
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
          ...(region ? { region } : {}),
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
    <div className="soko-directory-heading"><div><p>TAFUTA NA UJIUNGE</p><h1>Tafuta ushirika wako</h1></div></div>
    <div className="soko-directory-toolbar">
      <button type="button" className="soko-gps" onClick={locate}><MapPin size={16} /> Tafuta Karibu Nami</button>
      <div className="soko-region-filter">
        <button
          type="button"
          className={`soko-region-filter-trigger ${region ? 'is-active' : ''}`}
          onClick={() => setFilterOpen((current) => !current)}
          aria-label="Chuja ushirika kwa mkoa"
          aria-expanded={filterOpen}
          aria-haspopup="true"
        >
          <SlidersHorizontal size={18} />
          {region && <i aria-hidden="true" />}
        </button>
        {filterOpen && <div className="soko-region-filter-popover">
          <label htmlFor="cooperative-region-filter">Chagua Mkoa</label>
          <select
            id="cooperative-region-filter"
            value={region}
            onChange={(event) => filterByRegion(event.target.value)}
          >
            <option value="">Mikoa Yote</option>
            {cooperativeRegions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <button type="button" onClick={() => filterByRegion('')}>Mikoa Yote</button>
        </div>}
      </div>
    </div>
    <section
      className="soko-journey-hero"
      aria-label="Hatua za kujiunga na ushirika"
      onMouseEnter={() => setJourneyPaused(true)}
      onMouseLeave={() => setJourneyPaused(false)}
      onFocus={() => setJourneyPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setJourneyPaused(false);
      }}
    >
      <div className="soko-journey-slides">
        {cooperativeJourney.map((step, index) => <article
          key={step.title}
          className={`soko-journey-slide ${index === activeJourneyStep ? 'is-active' : ''}`}
          aria-hidden={index !== activeJourneyStep}
        >
          <img src={step.image} alt={step.alt} />
          <div className="soko-journey-image-overlay" />
          <span className="soko-journey-step-badge">{index + 1}. {step.title}</span>
          <div className="soko-journey-copy">
            <p>SAFARI YA MKULIMA</p>
            <h2>{step.title}</h2>
            <span>{step.description}</span>
          </div>
        </article>)}
      </div>
      <div className="soko-journey-controls" role="tablist" aria-label="Chagua hatua ya safari">
        {cooperativeJourney.map((step, index) => <button
          type="button"
          key={step.title}
          className={`soko-journey-indicator ${index === activeJourneyStep ? 'is-active' : ''}`}
          role="tab"
          aria-selected={index === activeJourneyStep}
          aria-label={`Hatua ya ${index + 1}: ${step.title}`}
          onClick={() => setActiveJourneyStep(index)}
        >
          <span>{index + 1}</span>
          <small>{step.title}</small>
        </button>)}
      </div>
    </section>
    {gpsStatus && <p className="soko-directory-status">{gpsStatus}</p>}
    {notice && <p className="soko-directory-status">{notice}</p>}
    {loading ? <div className="soko-state"><BrandLeafLoader /> Inapakia vyama...</div> : cooperatives.length === 0 ? <div className="soko-state"><ShieldCheck size={32} /><h2>Hakuna ushirika uliohakikiwa unaolingana</h2><p>Badilisha kichujio au chagua eneo kwa mikono.</p></div> : <div className="soko-directory-grid">{cooperatives.map((cooperative) => <article className="soko-coop-card" key={cooperative.id}>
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

function CooperativeJoinSheet({ cooperative, onClose, onJoin }) {
  const [accepted, setAccepted] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const crops = cooperative.primary_crops || [];

  const submit = async () => {
    if (!accepted || joining) return;
    setJoining(true);
    setError('');
    try {
      await onJoin(cooperative);
    } catch (requestError) {
      setError(swahiliError(requestError, 'Imeshindikana kujiunga na ushirika.'));
    } finally {
      setJoining(false);
    }
  };

  return <div
    className="soko-coop-sheet-backdrop"
    onMouseDown={(event) => event.target === event.currentTarget && !joining && onClose()}
  >
    <section className="soko-coop-sheet" role="dialog" aria-modal="true" aria-labelledby="soko-coop-sheet-title">
      <div className="soko-coop-sheet-handle" aria-hidden="true" />
      <header className="soko-coop-sheet-header">
        <div><p>JIUNGE NA USHIRIKA</p><h2 id="soko-coop-sheet-title">{cooperative.name}</h2></div>
        <button type="button" onClick={onClose} disabled={joining} aria-label="Funga"><X size={19} /></button>
      </header>
      <div className="soko-coop-sheet-body">
        <p className="soko-coop-sheet-location"><MapPin size={15} /> {[cooperative.village, cooperative.district, cooperative.region].filter(Boolean).join(', ') || 'Eneo halijatajwa'}</p>
        <section className="soko-coop-sheet-crops">
          <h3>Maeneo ya kilimo</h3>
          <div>{crops.length
            ? crops.map((crop) => <span key={crop}><Sprout size={12} />{crop}</span>)
            : <span><Sprout size={12} />Mazao mbalimbali</span>}</div>
        </section>
        <section className="soko-coop-sheet-leader">
          <div><small>Mwenyekiti</small><strong>{cooperative.chairperson_name || 'Jina halijatajwa'}</strong><span>{cooperative.chairperson_title || 'Cheo hakijatajwa'}</span></div>
          {cooperative.signature_url
            ? <img src={resolvePublicAsset(cooperative.signature_url)} alt="Saini rasmi ya mwenyekiti" onError={(event) => { event.currentTarget.hidden = true; }} />
            : <span className="soko-coop-no-signature">Saini haijawekwa</span>}
        </section>
        <section className="soko-coop-sheet-rules">
          <h3>Sheria na Masharti ya Kikundi</h3>
          <p>{cooperative.rules || 'Ushirika huu bado haujaweka sheria za uanachama.'}</p>
        </section>
        {error && <p className="soko-coop-sheet-error" role="alert">{error}</p>}
        <label className="soko-coop-sheet-accept">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          <span>Nimesoma na nimekubali sheria zote za kikundi hiki</span>
        </label>
      </div>
      <footer className="soko-coop-sheet-actions">
        <button type="button" className="soko-coop-sheet-cancel" onClick={onClose} disabled={joining}>Ghairi</button>
        <button type="button" className="soko-primary" disabled={!accepted || joining} onClick={submit}>
          {joining ? <BrandLeafLoader size={16} compact /> : <CheckCircle2 size={16} />}
          {joining ? 'Inajiunga...' : 'Jiunge na Kikundi Sasa'}
        </button>
      </footer>
    </section>
  </div>;
}

function CooperativeCircleBar({
  cooperatives,
  joinedCooperativeIds,
  activeCooperativeId,
  onSelect,
  onJoin,
}) {
  const [selectedCooperative, setSelectedCooperative] = useState(null);
  const joinedIds = new Set((joinedCooperativeIds || []).map(String));

  return <>
    <section className="soko-cooperative-storybar" aria-label="Vyama ulivyojiunga navyo na vingine">
      <div className="soko-cooperative-storybar-heading">
        <div><p>JUMUIYA YA WAKULIMA</p><h2>Vyama vya Ushirika</h2></div>
        <span>{cooperatives.length} vyama</span>
      </div>
      <div className="soko-cooperative-storybar-scroll">
        {cooperatives.map((item) => {
          const isJoined = joinedIds.has(String(item.id));
          const isActive = String(item.id) === String(activeCooperativeId);
          const image = cooperativeCropImage(item);
          return <button
            key={item.id}
            type="button"
            className={`soko-cooperative-story ${isJoined ? 'joined' : ''} ${isActive ? 'active' : ''}`}
            onClick={() => {
              if (isJoined) onSelect(item);
              else setSelectedCooperative(item);
            }}
            aria-label={isJoined ? `Fungua ${item.name}` : `Angalia sheria na ujiunge na ${item.name}`}
            aria-current={isActive ? 'true' : undefined}
          >
            <span className="soko-cooperative-story-avatar">
              <img src={image} alt="" loading="lazy" onError={(event) => {
                if (event.currentTarget.src !== fallbackCooperativeImage) event.currentTarget.src = fallbackCooperativeImage;
                else event.currentTarget.style.visibility = 'hidden';
              }} />
              {isJoined && <span className="soko-cooperative-live"><i />LIVE</span>}
              {!isJoined && <span className="soko-cooperative-join-plus">+</span>}
            </span>
            <span className="soko-cooperative-story-name" title={item.name}>{item.name}</span>
          </button>;
        })}
      </div>
    </section>
    {selectedCooperative && <CooperativeJoinSheet
      cooperative={selectedCooperative}
      onClose={() => setSelectedCooperative(null)}
      onJoin={async (cooperative) => {
        await onJoin(cooperative);
        setSelectedCooperative(null);
      }}
    />}
  </>;
}

function CooperativeWorkspace({
  cooperative,
  allCooperatives,
  joinedCooperativeIds,
  onSelectCooperative,
  onJoinCooperative,
}) {
  const [workspace, setWorkspace] = useState(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [signatureLoadFailed, setSignatureLoadFailed] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(
    cooperative.primary_crops?.[0] || fallbackCropOptions[0]
  );
  const selectedCropRef = useRef(selectedCrop);
  useEffect(() => {
    selectedCropRef.current = selectedCrop;
  }, [selectedCrop]);

  const loadWorkspace = useCallback(async (background = false, crop) => {
    if (background) {
      setIsRefreshing(true);
    } else {
      setIsInitialLoading(true);
    }
    try {
      setWorkspace(await fetchSokoWorkspace(cooperative.id, crop || selectedCropRef.current));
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
    setIsSubmitting(true);
    setError('');
    try {
      const submission = await submitSokoBags(cooperative.id, {
        product: form.get('product'),
        bags: form.get('bags'),
        bag_weight_kg: form.get('bag_weight_kg'),
      });
      const savedContribution = submission?.contribution || submission;
      const crop = savedContribution.product;
      const marketAnalysis = submission?.market_analysis;
      setWorkspace((current) => {
        if (!current) return current;
        const ledger = submission?.ledger?.length
          ? submission.ledger
          : current.ledger || [];
        const grouped = ledger.reduce((totals, row) => {
          const cropKey = row.crop;
          const bags = Number(row.bags || 0);
          const weight = Number(row.weight_kg ?? bags * Number(row.bag_weight_kg || 0));
          totals[cropKey] ||= { crop: cropKey, bags: 0, weight_kg: 0 };
          totals[cropKey].bags += bags;
          totals[cropKey].weight_kg += weight;
          return totals;
        }, {});
        const updatedMarkets = (marketAnalysis?.markets || []).map((market) => ({
          ...market,
          crop,
          bag_weight_kg: market.price_per_kg > 0
            ? market.price_per_bag / market.price_per_kg
            : 0,
          net_profit_per_bag: market.profit_per_bag,
        }));
        return {
          ...current,
          ledger,
          bag_totals: Object.values(grouped).map(({ crop: cropName, bags }) => ({ crop: cropName, bags })),
          total_bags: Object.values(grouped).reduce((sum, item) => sum + item.bags, 0),
          total_weight_kg: Object.values(grouped).reduce((sum, item) => sum + item.weight_kg, 0),
          weight_totals: Object.values(grouped).map(({ crop: cropName, weight_kg }) => ({
            crop: cropName,
            weight_kg,
          })),
          opportunities: [
            ...(current.opportunities || []).filter((item) =>
              cropKey(item.crop) !== cropKey(crop)
            ),
            ...updatedMarkets,
          ],
        };
      });
      setNotice('Magunia yako yameongezwa kwenye leja ya kikundi.');
      formElement.elements.bags.value = '1';
      formElement.elements.bag_weight_kg.value = workspace?.cooperative?.default_bag_weight_kg
        || cooperative.default_bag_weight_kg
        || '';
      await loadWorkspace(true, crop);
    } catch (requestError) {
      setError(swahiliError(requestError, 'Imeshindikana kurekodi mavuno.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isInitialLoading) return <div className="soko-state"><BrandLeafLoader /> Inapakia leja...</div>;

  const opportunities = workspace?.opportunities || [];
  const ledger = workspace?.ledger || [];
  const cooperativeInfo = workspace?.cooperative || cooperative;
  const crops = [...new Map([
    ...(cooperativeInfo.primary_crops || []),
    ...fallbackCropOptions,
    ...(workspace?.available_crops || []).filter(isHarvestCrop),
  ].map((crop) => [String(crop).trim().toLowerCase(), String(crop).trim()])).values()];
  const activeCrop = crops.includes(selectedCrop) ? selectedCrop : crops[0];
  const cropMarkets = opportunities.filter((item) =>
    cropKey(item.crop) === cropKey(activeCrop)
  );
  const bestMarket = cropMarkets.find((item) =>
    item.net_profit !== null && item.net_profit !== undefined
  );
  const bestPriceMarket = cropMarkets[0] || null;
  const totalBags = Number(workspace?.total_bags ?? ledger.reduce((sum, row) => sum + Number(row.bags || 0), 0));
  const totalWeight = Number(workspace?.total_weight_kg ?? ledger.reduce(
    (sum, row) => sum + Number(row.weight_kg ?? Number(row.bags || 0) * Number(row.bag_weight_kg || 0)),
    0
  ));
  const ownRows = ledger.filter((row) => row.is_current_user);
  const ownActualPayouts = ownRows.filter((row) => row.actual_net_profit !== null && row.actual_net_profit !== undefined);
  const actualPayout = ownActualPayouts.length
    ? ownActualPayouts.reduce((sum, row) => sum + Number(row.actual_net_profit), 0)
    : null;
  const ownPayouts = ownRows.filter((row) => row.estimated_total_payout !== null && row.estimated_total_payout !== undefined);
  const estimatedPayout = ownPayouts.length
    ? ownPayouts.reduce((sum, row) => sum + Number(row.estimated_total_payout), 0)
    : null;
  const verificationStatus = cooperativeInfo.verification_status === 'verified';
  const fallbackHeroImage = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1600&q=88';
  const heroImage = resolvePublicAsset(cooperativeInfo.cover_image_path) || fallbackHeroImage;
  const signatureImage = resolvePublicAsset(cooperativeInfo.chairperson_signature_path);
  const hasChairpersonSignature = Boolean(signatureImage) && !signatureLoadFailed;
  const formatWeight = (weight) => `${Number(weight || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })} kg`;

  return <section className="soko-workspace">
    <CooperativeCircleBar
      cooperatives={allCooperatives}
      joinedCooperativeIds={joinedCooperativeIds}
      activeCooperativeId={cooperative.id}
      onSelect={onSelectCooperative}
      onJoin={onJoinCooperative}
    />
    {notice && <p className="soko-notice">{notice}</p>}
    {error && <p className="soko-error">{error}</p>}
    <header className="soko-workspace-hero">
      <img
        className="soko-workspace-hero-image"
        src={heroImage}
        alt=""
        onError={(event) => {
          if (event.currentTarget.src !== fallbackHeroImage) event.currentTarget.src = fallbackHeroImage;
          else event.currentTarget.style.display = 'none';
        }}
      />
      <div className="soko-workspace-hero-overlay" />
      <div className="soko-workspace-hero-copy">
        <p>ENEO LA USHIRIKA WAKO</p>
        <h1>{cooperativeInfo.name}</h1>
        <span className="soko-workspace-location"><MapPin size={15} /> {[cooperativeInfo.village, cooperativeInfo.district, cooperativeInfo.region].filter(Boolean).join(', ') || 'Eneo halijatajwa'}</span>
        {cooperativeInfo.registration_number && <span className="soko-workspace-registration">Usajili: {cooperativeInfo.registration_number}</span>}
        <div className="soko-workspace-badges">
          <span className={verificationStatus ? 'soko-workspace-verified' : 'soko-workspace-unverified'}>
            {verificationStatus ? <BadgeCheck size={14} /> : <ShieldCheck size={14} />}
            {verificationStatus ? 'Imeidhinishwa' : 'Hali ya uthibitisho haijulikani'}
          </span>
          <span className="soko-workspace-member"><Users size={14} /> Mwanachama hai</span>
        </div>
      </div>
      <aside className="soko-workspace-chairperson">
        {hasChairpersonSignature
          ? <img src={signatureImage} alt="Saini rasmi ya mwenyekiti" onError={() => setSignatureLoadFailed(true)} />
          : <span className="soko-workspace-signature-empty"><ShieldCheck size={18} /></span>}
        <div><small>Mwenyekiti</small><strong>{cooperativeInfo.chairperson_name || 'Jina halijatajwa'}</strong><span>{cooperativeInfo.chairperson_title || 'Cheo hakijatajwa'}</span></div>
        <span className={hasChairpersonSignature ? 'soko-chair-signature' : 'soko-chair-signature missing'}>
          {hasChairpersonSignature ? <CheckCircle2 size={12} /> : <ShieldCheck size={12} />}
          {hasChairpersonSignature ? 'Saini rasmi' : 'Saini haijawekwa'}
        </span>
      </aside>
    </header>

    <section className="soko-workspace-kpis" aria-label="Muhtasari wa ushirika">
      <article><span className="soko-kpi-icon"><Package size={18} /></span><div><small>Jumla ya magunia</small><strong>{totalBags.toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</strong><span>Ya wanachama wote</span></div></article>
      <article><span className="soko-kpi-icon"><Scale size={18} /></span><div><small>Jumla ya uzito</small><strong>{formatWeight(totalWeight)}</strong><span>Uzito wa mavuno yote</span></div></article>
      <article><span className="soko-kpi-icon"><MapPin size={18} /></span><div><small>Soko bora lililopendekezwa</small><strong>{bestMarket?.region || 'Usafiri haujakadiriwa'}</strong><span>{bestMarket ? cropName(activeCrop) : 'Kiwango cha njia kinahitajika'}</span></div></article>
      <article><span className="soko-kpi-icon"><Wallet size={18} /></span><div><small>{actualPayout !== null ? 'Faida kamili iliyothibitishwa' : 'Makadirio ya faida yako'}</small><strong className={actualPayout !== null ? 'soko-actual-profit' : estimatedPayout !== null && estimatedPayout < 0 ? 'soko-estimate-negative' : ''}>{actualPayout !== null ? estimateMoney(actualPayout) : estimatedPayout !== null ? estimateMoney(estimatedPayout) : ownRows.length ? 'Haijakokotolewa' : 'Bado hakuna mavuno'}</strong><span>{actualPayout !== null ? 'Malipo halisi yaliyofungwa' : 'Makadirio, si malipo ya mwisho'}</span></div></article>
    </section>

    <section className="soko-intelligence">
      <div className="soko-market-analysis">
        <div className="soko-market-analysis-heading">
          <div><p>UCHAMBUZI WA MASOKO</p><h2>{bestMarket ? 'Masoko 5 Bora kwa Faida' : 'Mikoa 5 Yenye Bei Nzuri'}</h2><span>Bei za {cropName(activeCrop)} kwa mikoa mbalimbali</span></div>
          <div className="soko-analysis-crop"><Sprout size={15} /><strong>{cropName(activeCrop)}</strong></div>
        </div>
        {cropMarkets.length > 0 && !bestMarket && <p className="soko-rate-warning">Bei zinaonekana, lakini viwango vya usafiri vilivyothibitishwa havipo. Faida halisi na malipo vimeachwa bila makadirio.</p>}
        {cropMarkets.length === 0
          ? <div className="soko-market-empty"><Package size={25} /><h3>{isRefreshing ? 'Inatafuta bei za zao hili...' : 'Bei za zao hili hazijapatikana'}</h3><p>{isRefreshing ? 'Tunasawazisha zao hili na taarifa zilizopo sokoni.' : 'Bei itaonekana mara tu taarifa ya soko itakapopatikana kwa zao hili.'}</p></div>
          : <div className="soko-opportunity-grid">{cropMarkets.slice(0, 5).map((item, index) => {
            const hasNet = item.net_profit !== null && item.net_profit !== undefined;
            const isRecommended = Boolean(bestMarket && item.region === bestMarket.region && item.crop === bestMarket.crop);
            const grossLabel = item.analysis_basis === 'one_bag_scenario'
              ? 'Mauzo ya mfano (gunia 1)'
              : `Jumla ya mauzo (${Number(item.total_bags).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })} magunia)`;
            const todayInTanzania = new Intl.DateTimeFormat('en-CA', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              timeZone: 'Africa/Dar_es_Salaam',
            }).format(new Date());
            const priceFresh = item.price_date === todayInTanzania;
            return <article key={`${item.crop}-${item.region}`} className={isRecommended ? 'soko-recommended-market' : ''}>
              <div className="soko-market-card-top"><span className="soko-rank">{String(index + 1).padStart(2, '0')}</span>
                <span className={isRecommended ? 'soko-best-market' : 'soko-market-status'}>
                  {isRecommended ? 'Soko bora la faida' : item.transport_rate_available ? 'Bei na usafiri vipo' : 'Usafiri haujathibitishwa'}
                </span>
              </div>
              <h3>{item.region}</h3><p className="soko-market-name">{item.market || 'Soko la mkoa'}</p>
              <dl>
                <div><dt>Bei ya jumla sokoni / kg</dt><dd>{money(item.price_per_kg)}</dd></div>
                <div><dt>Bei ya gunia</dt><dd>{money(item.price_per_bag)}</dd></div>
                <div><dt>{grossLabel}</dt><dd>{money(item.gross_revenue)}</dd></div>
                <div><dt>Gharama ya usafiri</dt><dd>{item.transport_cost === null ? 'Haijarekodiwa' : money(item.transport_cost)}</dd></div>
                <div><dt>Makato ya kikundi ({item.development_fund_percent}%)</dt><dd>{estimateMoney(item.group_deductions)}</dd></div>
                <div><dt>Faida halisi</dt><dd className={hasNet ? Number(item.net_profit) < 0 ? 'soko-estimate-negative' : 'soko-estimate-positive' : 'soko-profit-unavailable'}>{hasNet ? estimateMoney(item.net_profit) : 'Haijakokotolewa'}</dd></div>
              </dl>
              <div className="soko-market-card-footer">
                <span className={priceFresh ? 'soko-price-date' : 'soko-price-date stale'}>
                  <CalendarDays size={13} /> Bei ya {formattedDate(item.price_date) || 'tarehe haijatajwa'}{priceFresh ? '' : ' · Ya zamani'}
                </span>
                <span><Clock3 size={13} /> {item.estimated_payout_date ? `Malipo: ${formattedDate(item.estimated_payout_date)}` : 'Tarehe ya malipo haijakadiriwa'}</span>
              </div>
            </article>;
          })}</div>}
      </div>
      <PpmMarketInsight crop={activeCrop} market={bestMarket || bestPriceMarket} />
    </section>

    <form className="soko-harvest-widget" onSubmit={submit}>
      <div className="soko-harvest-title">
        <div className="soko-harvest-icon"><Sprout size={20} /></div>
        <div><p>INGIZO LA MAVUNO</p><h2>Rekodi Mavuno</h2><span>Mchango utaunganishwa na akaunti yako.</span></div>
      </div>
      <div className="soko-harvest-scroll">
        <div className="soko-harvest-entry-row">
          <label>Aina ya zao<select name="product" value={activeCrop} onChange={(event) => {
            const crop = event.target.value;
            setSelectedCrop(crop);
            void loadWorkspace(true, crop);
          }} required>
            {crops.map((crop) => <option key={crop} value={crop}>{cropName(crop)}</option>)}
          </select></label>
          <label>Idadi ya magunia<input name="bags" type="number" min="1" step="1" defaultValue="1" required /></label>
          <label>Uzito (Kg)<input name="bag_weight_kg" type="number" min="0.001" max="1000" step="0.001" placeholder="Kwa kila gunia" defaultValue={cooperativeInfo.default_bag_weight_kg || ''} required /></label>
          <button type="submit" className="soko-primary soko-harvest-submit" disabled={isSubmitting}>
            {isSubmitting ? <BrandLeafLoader size={16} compact /> : <Plus size={16} />}
            {isSubmitting ? 'Inawasilisha...' : 'Wasilisha'}
          </button>
        </div>
      </div>
    </form>

    <section className="soko-ledger">
      <div className="soko-panel-heading">
        <div><p>TAARIFA ZA MAVUNO</p><h2>Leja ya Wanachama</h2></div>
        <div className="soko-ledger-actions">
          <div className="soko-live"><span /> Husasishwa kila sekunde 45</div>
          <button type="button" className="soko-refresh" onClick={() => loadWorkspace(true, activeCrop)} disabled={isRefreshing} aria-label="Sasisha leja" title="Sasisha leja">
            {isRefreshing ? <BrandLeafLoader size={14} compact /> : <RefreshCw size={14} />}<span>Sasisha</span>
          </button>
        </div>
      </div>
      {ledger.length === 0
        ? <div className="soko-state"><Package size={28} /><p>Bado hakuna mavuno yaliyorekodiwa.</p></div>
        : <div className="soko-table-wrap"><table>
          <thead><tr><th>Mwanachama</th><th>Zao</th><th>Magunia</th><th>Uzito (Kg)</th><th>Faida / Gunia</th><th>Faida Halisi / Makadirio</th><th>Hali</th></tr></thead>
          <tbody>{ledger.map((row) => {
            const hasActualPayout = row.actual_net_profit !== null && row.actual_net_profit !== undefined;
            const hasPerBagEstimate = row.estimated_profit_per_bag !== null && row.estimated_profit_per_bag !== undefined;
            const hasPayoutEstimate = row.estimated_total_payout !== null && row.estimated_total_payout !== undefined;
            const rowWeight = row.weight_kg ?? Number(row.bags || 0) * Number(row.bag_weight_kg || 0);
            const perBagProfit = hasActualPayout
              ? row.actual_net_profit_per_bag
              : row.estimated_profit_per_bag;
            return <tr key={row.id}>
              <td><strong>{row.farmer_name || 'Mwanachama'}</strong>{row.is_current_user && <small className="soko-current-member">Wewe</small>}</td>
              <td>{cropName(row.crop)}</td>
              <td>{Number(row.bags || 0).toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</td>
              <td>{formatWeight(rowWeight)}</td>
              <td><span className={hasActualPayout ? 'soko-actual-profit' : hasPerBagEstimate && Number(row.estimated_profit_per_bag) < 0 ? 'soko-estimate-negative' : 'soko-estimate-positive'}>{perBagProfit !== null && perBagProfit !== undefined ? estimateMoney(perBagProfit) : 'Haijakokotolewa'}</span><small className={hasActualPayout ? 'soko-actual-badge' : 'soko-estimate-badge'}>{hasActualPayout ? 'Faida Kamili (Imethibitishwa)' : 'Makadirio (AI)'}</small></td>
              <td><strong className={hasActualPayout ? 'soko-actual-profit' : hasPayoutEstimate && Number(row.estimated_total_payout) < 0 ? 'soko-estimate-negative' : 'soko-estimate-positive'}>{hasActualPayout ? estimateMoney(row.actual_net_profit) : hasPayoutEstimate ? estimateMoney(row.estimated_total_payout) : 'Haijakokotolewa'}</strong>{hasActualPayout
                ? <small className="soko-actual-market">{row.actual_market || 'Soko halisi'} · Malipo: {formattedDate(row.payout_date) || 'Haijawekwa'}</small>
                : row.recommended_market && <small className="soko-estimate-market">Soko bora: {row.recommended_market}</small>}</td>
              <td><span className={hasActualPayout ? 'soko-payment-state soko-payment-confirmed' : 'soko-payment-state'}>{row.settlement_status === 'paid' ? 'Imelipwa' : hasActualPayout ? 'Faida Kamili (Imethibitishwa)' : harvestStatus(row.status)}</span></td>
            </tr>;
          })}</tbody>
        </table></div>}
    </section>

    <section className="soko-progress"><div className="soko-panel-heading"><div><p>HATUA ZA MAUZO</p><h2>Safari ya Mavuno</h2></div></div><div className="soko-stepper">{['Ukusanyaji wa mavuno', 'Usafirishaji', 'Mauzo sokoni', 'Malipo kwa wakulima'].map((step, index) => <div className={index === 0 ? 'active' : ''} key={step}><span>{index + 1}</span><strong>{step}</strong></div>)}</div></section>
  </section>;
}

export default function CooperativeMarketplace() {
  const [mine, setMine] = useState({ memberships: { data: [] }, submitted: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCooperativeId = searchParams.get('cooperative_id');

  const loadMine = useCallback(async (cooperativeId) => {
    setLoading(true);
    setLoadError('');
    try {
      setMine(await fetchMyCooperatives(cooperativeId));
    } catch (requestError) {
      setMine({
        memberships: { data: [] },
        submitted: [],
        all_cooperatives: [],
        joined_cooperative_ids: [],
        active_cooperative: null,
      });
      setLoadError(swahiliError(requestError, 'Imeshindikana kupakia taarifa za ushirika.'));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(() => loadMine(selectedCooperativeId));
  }, [loadMine, selectedCooperativeId]);

  const selectCooperative = (cooperative) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('cooperative_id', String(cooperative.id));
      return next;
    });
  };
  const joinCooperative = async (cooperative) => {
    await requestCooperativeMembership(cooperative.id, cooperative.current_rule?.id);
    selectCooperative(cooperative);
  };
  const activeCooperative = mine.active_cooperative;
  const content = loading
    ? <div className="soko-state"><BrandLeafLoader /> Inapakia eneo lako...</div>
    : activeCooperative
      ? <CooperativeWorkspace
        key={activeCooperative.id}
        cooperative={activeCooperative}
        allCooperatives={mine.all_cooperatives || []}
        joinedCooperativeIds={mine.joined_cooperative_ids || []}
        onSelectCooperative={selectCooperative}
        onJoinCooperative={joinCooperative}
      />
      : <>{loadError && <p className="soko-error" role="alert">{loadError}</p>}<CooperativeDirectory onJoined={() => loadMine(selectedCooperativeId)} /></>;
  return <DashboardLayout breadcrumb="Soko la Wakulima" activeAction="cooperative-market">{content}</DashboardLayout>;
}
