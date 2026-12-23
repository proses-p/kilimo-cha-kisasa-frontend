import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, BarChart3, Camera, Leaf, Mail, MapPin, Menu, MessageCircle, Package, ShieldCheck, Store, TrendingUp, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { fetchMarketplaceListings, fetchPublicMarketplaceStats } from '../services/cooperativeMarketplaceService';
import './SokoLaWakulima.css';

const stories = [
  {
    title: 'Uuzaji wa pamoja',
    text: 'Vyama hupanga mavuno na kuwasilisha orodha ya jumla kwa wanunuzi.',
    image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1400&q=88',
  },
  {
    title: 'Mavuno yaliyo kusanywa',
    text: 'Magunia yanarekodiwa kwa uwazi kabla ya safari kuelekea sokoni.',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=88',
  },
  {
    title: 'Uchambuzi wa mavuno kwa AI',
    text: 'Taarifa za masoko husaidia vikundi kupanga mauzo na kufuatilia thamani ya mazao.',
    image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=1400&q=88',
  },
];

const fallbackCropCatalog = ['Mahindi', 'Mpunga', 'Maharage', 'Alizeti', 'Kahawa'];

function cropLabel(crop) {
  const normalized = String(crop || '').trim().toLowerCase();
  const knownCrops = {
    maize: 'Mahindi',
    'maize-white': 'Mahindi meupe',
    corn: 'Mahindi',
    mahindi: 'Mahindi',
    rice: 'Mpunga',
    mchele: 'Mpunga',
    paddy: 'Mpunga',
    mpunga: 'Mpunga',
    bean: 'Maharage',
    beans: 'Maharage',
    'beans-dry': 'Maharage makavu',
    'beans-green': 'Maharage mabichi',
    maharage: 'Maharage',
    sunflower: 'Alizeti',
    alizeti: 'Alizeti',
    coffee: 'Kahawa',
    kahawa: 'Kahawa',
    sorghum: 'Mtama',
    mtama: 'Mtama',
    'millet-bulrush': 'Uwele',
    uwele: 'Uwele',
    'millet-finger': 'Wimbi',
    wimbi: 'Wimbi',
    'potatoes-irish': 'Viazi mviringo',
    'viazi mviringo': 'Viazi mviringo',
    'viazi-mviringo': 'Viazi mviringo',
  };
  return knownCrops[normalized] || String(crop || 'Zao').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function demandStatus(market) {
  const supply = String(market.supply_status || '').toLowerCase();
  if (supply.includes('uhaba') || supply.includes('scarcity') || supply.includes('shortage')) {
    return { label: 'Uhitaji Mkubwa', type: 'demand' };
  }
  const currentPrice = Number(market.price_per_kg);
  const previousPrice = Number(market.previous_price_per_kg);
  if (previousPrice > 0 && currentPrice > previousPrice) {
    return { label: 'Bei Imepanda', type: 'rising' };
  }
  return { label: 'Uhitaji Mkubwa', type: 'demand' };
}

function buildPriceCrops(rows) {
  const crops = new Map();
  rows.filter((row) => (row.price_type || 'wholesale') === 'wholesale').forEach((row) => {
    const crop = cropLabel(row.crop_name || row.crop);
    const price = Number(row.display_price_per_kg ?? row.wholesale_price ?? row.price_per_kg);
    if (!crop || !Number.isFinite(price) || price <= 0) return;
    const entry = crops.get(crop) || { crop, markets: [] };
    entry.markets.push({ ...row, price_per_kg: price });
    crops.set(crop, entry);
  });

  return [...crops.values()]
    .map(({ crop, markets }) => {
      const topMarketByRegion = new Map();
      markets.forEach((market) => {
        const current = topMarketByRegion.get(market.region);
        if (!current || market.price_per_kg > current.price_per_kg) {
          topMarketByRegion.set(market.region, market);
        }
      });
      const sortedMarkets = [...topMarketByRegion.values()]
        .sort((left, right) => right.price_per_kg - left.price_per_kg);
      const topMarket = sortedMarkets[0] || markets[0];
      return {
        crop,
        hasPrice: true,
        pricePerKg: topMarket.price_per_kg,
        priceDate: topMarket.recorded_at_label || topMarket.recorded_at || topMarket.price_date,
        sourceName: topMarket.source_name,
        status: demandStatus(topMarket),
        regions: [...new Set(sortedMarkets.map((market) => market.region).filter(Boolean))].slice(0, 3),
      };
    })
    .sort((left, right) => right.pricePerKg - left.pricePerKg)
    .slice(0, 5);
}

function Counter({ value }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) {
      setShown(0);
      return undefined;
    }
    const duration = 900;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setShown(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toLocaleString('sw-TZ')}</>;
}

export default function SokoLaWakulima() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [storyIndex, setStoryIndex] = useState(0);
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [marketCrops, setMarketCrops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      fetchPublicMarketplaceStats(),
      fetchMarketplaceListings(),
      api.get('/market-prices'),
    ])
      .then(([statsResult, listingsResult, pricesResult]) => {
        if (statsResult.status === 'fulfilled') setStats(statsResult.value);
        if (listingsResult.status === 'fulfilled') setListings(listingsResult.value.data || []);
        if (pricesResult.status === 'fulfilled') {
          setMarketCrops(buildPriceCrops(pricesResult.value.data?.data || []));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setStoryIndex((current) => (current + 1) % stories.length), 5200);
    return () => window.clearInterval(timer);
  }, []);

  const story = stories[storyIndex];
  const inventoryFallback = (stats?.top_crops || []).slice(0, 5).map((item) => ({
    crop: cropLabel(item.crop),
    hasPrice: false,
    availableQuantity: Number(item.available_quantity || 0),
    status: { label: 'Bei inasubiri', type: 'pending' },
    regions: [],
  }));
  const topCrops = marketCrops.length
    ? marketCrops
    : inventoryFallback.length
      ? inventoryFallback
      : fallbackCropCatalog.map((crop) => ({
        crop,
        hasPrice: false,
        status: { label: 'Bei inasubiri', type: 'pending' },
        regions: [],
      }));
  return <main className="soko-public">
    <header className="soko-public-header">
      <Link className="soko-public-brand" to="/" aria-label="Kilimo Cha Kisasa"><span><Leaf size={18} /></span><b>Kilimo Cha Kisasa</b></Link>
      <button className="soko-public-menu" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Fungua menyu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      <nav className={menuOpen ? 'open' : ''}>
        <a href="#faida" onClick={() => setMenuOpen(false)}>Faida</a>
        <a href="#mazao" onClick={() => setMenuOpen(false)}>Mazao</a>
        <a href="#msaada" onClick={() => setMenuOpen(false)}>Msaada</a>
        <Link to="/vyama" onClick={() => setMenuOpen(false)}>Vyama vya Ushirika</Link>
        <Link to="/login">Ingia</Link>
        <Link className="soko-public-primary" to="/register">Jiunge</Link>
      </nav>
    </header>

    <section className="soko-public-hero">
      <div className="soko-public-hero-copy">
        <p className="soko-public-eyebrow"><span /> Soko la Wakulima</p>
        <h1>Unganisha mavuno.<br /><em>Uinue thamani.</em></h1>
        <p className="soko-public-lead">Wakulima wanajiunga na vyama vya ushirika vilivyothibitishwa ili kukusanya mazao, kulinganisha masoko na kufuatilia malipo kwa uwazi.</p>
        <div className="soko-public-actions">
          <Link className="soko-public-primary" to="/register">Jiunge na Kikundi Sasa <ArrowRight size={17} /></Link>
          <a className="soko-public-secondary" href="#msaada"><MessageCircle size={16} /> Jinsi Inavyofanya Kazi</a>
        </div>
      </div>
      <div className="soko-public-story" aria-live="polite">
        <div className="soko-public-story-image" key={storyIndex}>
          <img
            src={story.image}
            alt={story.title}
            onError={(event) => {
              const fallback = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=88';
              if (event.currentTarget.src === fallback) event.currentTarget.style.display = 'none';
              else event.currentTarget.src = fallback;
            }}
          />
          <div className="soko-public-story-gradient" />
          <span>Umoja wa wakulima</span>
          <div className="soko-public-story-copy"><h2>{story.title}</h2><p>{story.text}</p></div>
        </div>
        <div className="soko-public-story-dots">{stories.map((item, index) => <button type="button" key={item.title} className={index === storyIndex ? 'active' : ''} onClick={() => setStoryIndex(index)} aria-label={`Onyesha ${item.title}`} />)}</div>
      </div>
    </section>

    <section className="soko-public-trust" aria-label="Taarifa za mfumo">
      <div><ShieldCheck size={18} /><span><b>Kanuni za Kikundi</b><small>Uanachama kwa kukubali sheria</small></span></div>
      <div><Store size={18} /><span><b>Uuzaji wa Pamoja</b><small>Shughuli kwa msingi wa hesabu</small></span></div>
      <div><BarChart3 size={18} /><span><b>Bei na Uchambuzi</b><small>Taarifa za mfumo na AI</small></span></div>
      <div><BadgeCheck size={18} /><span><b>Malipo Yanayofuatiliwa</b><small>Hali ya kila hatua ya mauzo</small></span></div>
    </section>

    <section className="soko-public-stats">
      {[
        ['Vikundi vilivyohakikiwa', stats?.verified_cooperatives ?? 0, Users],
        ['Wakulima walio hai', stats?.active_members ?? 0, BadgeCheck],
        ['Hesabu iliyothibitishwa', stats?.verified_inventory ?? 0, Package],
      ].map(([label, value, Icon]) => <article key={label}><div><Icon size={20} /></div><span>{label}</span><strong><Counter value={value} /></strong><small>{loading ? 'Inapakia...' : 'Inatokana na kumbukumbu za mfumo'}</small></article>)}
    </section>

    <section className="soko-public-section" id="faida">
      <div className="soko-public-section-heading"><div><p className="soko-public-kicker">Faida za Soko</p><h2>Uzuri unaoleta thamani<br /><em>kwa kila wakulima.</em></h2></div><p>Chukua hatua kwa taarifa, ushirikiano na ufuatiliaji wa moja kwa moja.</p></div>
      <div className="soko-public-feature-grid">
        {[
          [ShieldCheck, 'Uthibitisho wa Ushirika', 'Vyama vilivyothibitishwa vinaonyesha taarifa ya usajili na mamlaka ya viongozi.'],
          [Store, 'Nguvu ya Mauzo ya Pamoja', 'Mavuno ya washiriki yanajumuishwa kuwa orodha kubwa yenye uwezo wa mazungumzo.'],
          [BarChart3, 'Uchambuzi wa Bei kwa AI', 'Bei za masoko, usafirishaji na uwezekano wa faida hutolewa kwa msingi wa data.'],
          [BadgeCheck, 'Uwazi wa Malipo', 'Kila mwanachama anaweza kufuatilia mchango, mgawanyo na hali ya malipo.'],
        ].map(([Icon, title, text]) => <article key={title}><div className="soko-public-feature-icon"><Icon size={21} /></div><span>0{1}</span><h3>{title}</h3><p>{text}</p><ArrowRight size={17} /></article>)}
      </div>
    </section>

    <section className="soko-public-section soko-public-crops" id="mazao">
      <div className="soko-public-section-heading"><div><p className="soko-public-kicker">Mwenendo wa bidhaa</p><h2>Bidhaa zinazohitajika<br /><em>kwa sasa.</em></h2></div><Link to="/vyama">Kusanya Kupitia Kikundi <ArrowRight size={15} /></Link></div>
      {loading ? <div className="soko-public-empty">Inapakia bei za masoko...</div> : <div className="soko-public-crop-grid">{topCrops.map((item, index) => {
        const stepsFromRight = topCrops.length - index - 1;
        const waveDelay = stepsFromRight === 0 ? 0 : -(4.2 - stepsFromRight * 0.45);
        return <article key={item.crop} style={{ '--delay': `${index * 90}ms`, '--wave-delay': `${waveDelay}s` }}>
        <span className={`soko-crop-demand-badge ${item.status.type}`}>{item.status.label}</span>
        <div>
          <span>{item.hasPrice ? 'Bei ya jumla sokoni' : 'Taarifa za soko'}</span>
          <h3>{item.crop}</h3>
          {item.hasPrice
            ? <p>Tsh {Number(item.pricePerKg).toLocaleString('sw-TZ', { maximumFractionDigits: 0 })}/kg <small>· Tsh {(Number(item.pricePerKg) * 100).toLocaleString('sw-TZ', { maximumFractionDigits: 0 })}/gunia la 100kg</small></p>
            : item.availableQuantity
              ? <p>{item.availableQuantity.toLocaleString('sw-TZ')} kg inapatikana</p>
              : <p>Bei inasubiri taarifa mpya</p>}
          {item.regions.length > 0
            ? <small>Mikoa inayolipa zaidi: {item.regions.join(', ')}</small>
            : <small>Masoko yataonekana bei zikisasishwa</small>}
          {item.priceDate && <small className="soko-crop-date">Tarehe ya bei: {item.priceDate}</small>}
          <Link to="/vyama">Kusanya Kupitia Kikundi <ArrowRight size={13} /></Link>
        </div>
      </article>;
      })}</div>}
    </section>

    <section className="soko-public-help" id="msaada">
      <div className="soko-public-help-heading"><p className="soko-public-kicker">Hatua za kujiunga</p><h2>Anza kwa hatua nne<br /><em>rahisi.</em></h2></div>
      <div className="soko-public-steps">
        {[
          ['01', 'Jisajili', 'Tengeneza akaunti yako ya Kilimo Cha Kisasa.'],
          ['02', 'Tafuta ushirika', 'Chagua mkoa, wilaya, kijiji au makutano ya GPS.'],
          ['03', 'Kubali sheria', 'Soma masharti na jiunge mara moja bila malipo ya sasa.'],
          ['04', 'Rekodi magunia', 'Weka mavuno yako na ufuatilie hesabu na malipo.'],
        ].map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
      </div>
    </section>

    <footer className="soko-public-footer">
      <div className="soko-public-footer-grid">
        <div><Link className="soko-public-brand" to="/"><span><Leaf size={18} /></span><b>Kilimo Cha Kisasa</b></Link><p>Soko la Wakulima huleta pamoja vyama, wanunuzi na taarifa za bei kwa ushirikiano wa kilimo.</p></div>
        <div><h3>Jukwaa</h3><Link to="/soko-la-wakulima">Soko la Wakulima</Link><Link to="/soko-na-fursa">Uchambuzi wa Masoko</Link></div>
        <div><h3>Msaada na Sheria</h3><a href="#msaada">Jinsi ya Kujiunga</a><Link to="/login">Ingia kwenye Akaunti</Link><Link to="/register">Fungua Akaunti</Link></div>
        <div><h3>Mawasiliano</h3><a href="https://www.instagram.com/prosesp1/" target="_blank" rel="noreferrer"><Camera size={15} /> @prosesp1</a><a href="https://wa.me/255780686067" target="_blank" rel="noreferrer"><MessageCircle size={15} /> 0780686067</a><a href="mailto:prosesprojestus0@gmail.com"><Mail size={15} /> prosesprojestus0@gmail.com</a></div>
      </div>
      <div className="soko-public-footer-bottom"><span>© {new Date().getFullYear()} Kilimo Cha Kisasa</span><span><MapPin size={14} /> Tanzania</span></div>
    </footer>
  </main>;
}
