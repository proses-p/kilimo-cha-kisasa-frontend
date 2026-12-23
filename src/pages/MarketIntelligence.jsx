import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, BarChart3, CheckCircle2, Database, Leaf, MapPin, Menu, RefreshCw, ShieldCheck, WifiOff, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLeafLoader from '../components/BrandLeafLoader';
import MarketTicker from './market/MarketTicker';
import ArbitrageOpportunities from './market/ArbitrageOpportunities';
import RegionPriceExplorer from './market/RegionPriceExplorer';
import TransportProfitCalculator from './market/TransportProfitCalculator';
import PriceForecastChart from './market/PriceForecastChart';
import { fetchMarketPrices } from '../services/marketPriceService';
import { formatTZS, marketPrice } from './market/tanzaniaMarketData';
import './MarketIntelligence.css';
import './MarketIntelligence.palette.css';

export default function MarketIntelligence() {
  const [marketData, setMarketData] = useState({ markets: [], priceRecords: [], source: 'loading', updatedAt: null, warning: '' });
  const [refreshing, setRefreshing] = useState(false);
  const [crop, setCrop] = useState('maize');
  const [sourceId, setSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [tons, setTons] = useState(5);
  const [vehicleId, setVehicleId] = useState('fuso');
  const [menuOpen, setMenuOpen] = useState(false);

  const refreshMarketPrices = useCallback(async () => {
    setRefreshing(true);
    try {
      setMarketData(await fetchMarketPrices());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMarketPrices().then((result) => {
      if (!active) return;
      setMarketData(result);
      if (result.markets.length) {
        const cropMarkets = result.markets.filter((market) => Number(market.prices.maize) > 0);
        const source = cropMarkets[0] || result.markets[0];
        setSourceId((current) => result.markets.some((market) => market.id === current) ? current : source.id);
        setDestinationId((current) => result.markets.some((market) => market.id === current && market.id !== source.id)
          ? current
          : cropMarkets.find((market) => market.id !== source.id)?.id || '');
      }
    });
    return () => { active = false; };
  }, []);

  const changeCrop = (nextCrop) => {
    setCrop(nextCrop);
    const cropMarkets = marketData.markets.filter((market) => Number(market.prices[nextCrop]) > 0);
    if (cropMarkets.length) {
      const source = cropMarkets[0];
      setSourceId((current) => cropMarkets.some((market) => market.id === current) ? current : source.id);
      setDestinationId((current) => cropMarkets.some((market) => market.id === current && market.id !== source.id)
        ? current
        : cropMarkets.find((market) => market.id !== source.id)?.id || '');
    }
  };

  const calculateOpportunity = (selectedCrop, source, destination) => {
    setCrop(selectedCrop);
    setSourceId(source);
    setDestinationId(destination);
    setTons(10);
    setVehicleId('fuso');
    document.getElementById('kikokotoo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const updatedLabel = marketData.updatedAt
    ? new Date(marketData.updatedAt).toLocaleString('sw-TZ', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Sasisho halijapatikana';
  const featuredMarkets = marketData.markets
    .filter((market) => market.prices.maize !== undefined)
    .slice(0, 3);

  return <main className="market-page">
    <header className="market-header">
      <div className="market-header-inner">
        <Link to="/" className="market-brand"><span className="market-brand-icon"><Leaf size={17} /></span><span>Kilimo<span>Cha Kisasa</span></span></Link>
        <div className={`market-sync-status ${marketData.source === 'baseline' ? 'stale' : marketData.source}`} title={marketData.warning || `Sasisho la mwisho: ${updatedLabel}`} role="status">
          {marketData.source === 'loading' ? <BrandLeafLoader size={13} compact /> : marketData.source === 'error' ? <WifiOff size={13} /> : marketData.source === 'live' ? <Database size={13} /> : <CheckCircle2 size={13} />}
          <span><strong>{marketData.source === 'loading' ? 'Inapakia bei za soko' : marketData.source === 'error' ? 'Bei hazipatikani' : marketData.source === 'live' ? 'Live' : marketData.source === 'baseline' ? 'Makadirio ya msingi' : 'Bei za mwisho zilizorekodiwa'}</strong><small>{updatedLabel}</small></span>
          <button type="button" onClick={refreshMarketPrices} disabled={refreshing} aria-label="Onyesha upya bei za soko" title="Onyesha upya bei">
            {refreshing ? <BrandLeafLoader size={13} compact /> : <RefreshCw size={13} />}
          </button>
        </div>
        <button className="market-menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Fungua menyu">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
        <nav className={`market-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Urambazaji wa soko">
          <a href="#fursa" onClick={() => setMenuOpen(false)}>Fursa za leo</a>
          <a href="#masoko" onClick={() => setMenuOpen(false)}>Bei za masoko</a>
          <a href="#kikokotoo" onClick={() => setMenuOpen(false)}>Kikokotoo</a>
          <a href="#utabiri" onClick={() => setMenuOpen(false)}>Utabiri</a>
          <Link className="market-back-link" to="/marketplace">Soko la Wakulima</Link>
          <Link className="market-back-link" to="/">Kilimo Cha Kisasa <ArrowRight size={14} /></Link>
        </nav>
      </div>
    </header>
    <MarketTicker markets={marketData.markets} live={marketData.source === 'live'} />
    {marketData.source === 'loading' && <div className="market-data-state loading" role="status"><BrandLeafLoader size={19} compact /><div><strong>Inapakia bei za soko</strong><span>Inasasisha taarifa za masoko na kusasisha makadirio.</span></div></div>}
    {marketData.source === 'error' && <div className="market-data-state error" role="alert"><WifiOff size={19} /><div><strong>Bei za soko hazipatikani</strong><span>{marketData.warning || 'Hakikisha huduma ya bei ya soko inapatikana.'}</span></div><button type="button" className="market-action" onClick={refreshMarketPrices} disabled={refreshing}>{refreshing ? <BrandLeafLoader size={14} compact /> : <RefreshCw size={14} />} Jaribu tena</button></div>}
    {(marketData.source === 'stale' || marketData.source === 'baseline') && <div className="market-data-state stale" role="status"><Database size={17} /><div><strong>{marketData.source === 'baseline' ? 'Bei za makadirio ya msingi' : 'Bei za mwisho zilizorekodiwa'}</strong><span>{marketData.warning || 'Usawazishaji haukufanikiwa.'} · Sasisho la mwisho: {updatedLabel}</span></div><button type="button" className="market-action" onClick={refreshMarketPrices} disabled={refreshing}>{refreshing ? <BrandLeafLoader size={14} compact /> : <RefreshCw size={14} />} Jaribu tena</button></div>}
    <section className="market-hero">
      <div className="market-hero-grain" />
      <div className="market-hero-inner market-shell">
        <div className="market-hero-copy">
          <p className="market-eyebrow">{marketData.source === 'live' && <span className="live-pulse" />} SOKO LA TANZANIA · DATA YA SOKO</p>
          <h1>Nunua kwa akili.<br /><em>Uza kwa faida.</em></h1>
          <p className="market-hero-description">Bei za mazao, fursa za biashara na gharama za usafirishaji—taarifa za kukusaidia kufanya uamuzi unaoeleweka kabla ya kuwekeza.</p>
          <div className="market-hero-actions"><a className="market-action" href="#fursa">Angalia fursa za leo <ArrowRight size={16} /></a><a className="market-text-action" href="#kikokotoo">Kokotoa faida <ArrowDown size={15} /></a></div>
          <div className="market-hero-trust"><span><ShieldCheck size={15} /> Bei za Soko za Sasa</span><span><MapPin size={15} /> Masoko {marketData.markets.length} Tanzania</span></div>
        </div>
        <div className="market-hero-visual">
          <div className="hero-visual-glow" />
          <div className="hero-chart-card">
            <div className="hero-chart-top"><span>{marketData.source === 'live' && <i className="live-pulse" />} MAHINDI · LIVE</span><small>Gunia la 100kg · TZS</small></div>
            <div className="hero-market-price"><strong>{featuredMarkets[0] ? formatTZS(marketPrice(featuredMarkets[0], 'maize') * 100) : '—'}</strong><span>{featuredMarkets[0]?.market || 'Hakuna bei'}</span></div>
            <div className="hero-live-market-list">{featuredMarkets.map((market) => <div className="hero-visual-market-row" key={market.id}><span><i /> {market.market}, {market.region}</span><strong>{formatTZS(marketPrice(market, 'maize') * 100)} <small>/ gunia</small></strong></div>)}</div>
          </div>
        </div>
      </div>
      <div className="hero-bottom-note market-shell"><span>Bei za Soko za Sasa · Sasisho la mwisho: {updatedLabel}</span><span>Uza kwa taarifa. Biashara kwa uelewa.</span></div>
    </section>
    {marketData.markets.length > 0 && <>
      <ArbitrageOpportunities onCalculate={calculateOpportunity} markets={marketData.markets} source={marketData.source} crop={crop} />
      <RegionPriceExplorer crop={crop} onCropChange={changeCrop} markets={marketData.markets} priceRecords={marketData.priceRecords} />
      <TransportProfitCalculator crop={crop} onCropChange={changeCrop} sourceId={sourceId} onSourceChange={setSourceId} destinationId={destinationId} onDestinationChange={setDestinationId} tons={tons} onTonsChange={setTons} vehicleId={vehicleId} onVehicleChange={setVehicleId} markets={marketData.markets} />
      <PriceForecastChart crop={crop} destinationId={destinationId} markets={marketData.markets} />
    </>}
    <footer className="market-footer"><div className="market-shell"><Link to="/" className="market-brand"><span className="market-brand-icon"><Leaf size={16} /></span><span>Kilimo<span>Cha Kisasa</span></span></Link><p>Bei zilizoonyeshwa ni makadirio ya mfano kwa madhumuni ya taarifa; hakiki bei na gharama halisi moja kwa moja sokoni kabla ya kufanya biashara.</p><span><BarChart3 size={14} /> Uamuzi bora huanza na taarifa.</span></div></footer>
  </main>;
}
