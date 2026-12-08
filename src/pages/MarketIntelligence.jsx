import { useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, Leaf, MapPin, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import MarketTicker from './market/MarketTicker';
import ArbitrageOpportunities from './market/ArbitrageOpportunities';
import RegionPriceExplorer from './market/RegionPriceExplorer';
import TransportProfitCalculator from './market/TransportProfitCalculator';
import PriceForecastChart from './market/PriceForecastChart';
import './MarketIntelligence.css';
import './MarketIntelligence.palette.css';

export default function MarketIntelligence() {
  const [crop, setCrop] = useState('maize');
  const [sourceId, setSourceId] = useState('kilosa');
  const [destinationId, setDestinationId] = useState('bukoba');
  const [tons, setTons] = useState(5);
  const [vehicleId, setVehicleId] = useState('fuso');
  const [menuOpen, setMenuOpen] = useState(false);

  const calculateOpportunity = (source, destination) => {
    setSourceId(source);
    setDestinationId(destination);
    setTons(10);
    setVehicleId('fuso');
    document.getElementById('kikokotoo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return <main className="market-page">
    <header className="market-header">
      <div className="market-header-inner">
        <Link to="/" className="market-brand"><span className="market-brand-icon"><Leaf size={17} /></span><span>Kilimo<span>Cha Kisasa</span></span></Link>
        <button className="market-menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Fungua menyu">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
        <nav className={`market-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Urambazaji wa soko">
          <a href="#fursa" onClick={() => setMenuOpen(false)}>Fursa za leo</a>
          <a href="#masoko" onClick={() => setMenuOpen(false)}>Bei za masoko</a>
          <a href="#kikokotoo" onClick={() => setMenuOpen(false)}>Kikokotoo</a>
          <a href="#utabiri" onClick={() => setMenuOpen(false)}>Utabiri</a>
          <Link className="market-back-link" to="/">Kilimo Cha Kisasa <ArrowRight size={14} /></Link>
        </nav>
      </div>
    </header>
    <MarketTicker />
    <section className="market-hero">
      <div className="market-hero-grain" />
      <div className="market-hero-inner market-shell">
        <div className="market-hero-copy">
          <p className="market-eyebrow"><span className="live-pulse" /> SOKO LA TANZANIA · DATA YA SOKO</p>
          <h1>Nunua kwa akili.<br /><em>Uza kwa faida.</em></h1>
          <p className="market-hero-description">Bei za mazao, fursa za biashara na gharama za usafirishaji—taarifa za kukusaidia kufanya uamuzi unaoeleweka kabla ya kuwekeza.</p>
          <div className="market-hero-actions"><a className="market-action" href="#fursa">Angalia fursa za leo <ArrowRight size={16} /></a><a className="market-text-action" href="#kikokotoo">Kokotoa faida <ArrowDown size={15} /></a></div>
          <div className="market-hero-trust"><span><ShieldCheck size={15} /> Makadirio wazi</span><span><MapPin size={15} /> Masoko 18 Tanzania</span></div>
        </div>
        <div className="market-hero-visual">
          <div className="hero-visual-glow" />
          <div className="hero-chart-card">
            <div className="hero-chart-top"><span><i className="live-pulse" /> SOKO LA MAHINDI</span><small>Gunia la 100kg · TZS</small></div>
            <div className="hero-market-price"><strong>82,000</strong><span>+4.8% <ArrowUpRight size={14} /></span></div>
            <svg viewBox="0 0 420 150" role="img" aria-label="Mwelekeo wa bei ya mahindi unaopanda"><defs><linearGradient id="hero-chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#92bb80" stopOpacity=".33" /><stop offset="100%" stopColor="#92bb80" stopOpacity="0" /></linearGradient></defs><path d="M0 117 C 30 104, 35 108, 57 99 S 88 110, 110 86 S 142 94, 163 75 S 191 87, 213 63 S 249 71, 272 54 S 304 66, 326 40 S 365 49, 388 22 S 408 29, 420 13 L420 150 L0 150Z" fill="url(#hero-chart-fill)" /><path d="M0 117 C 30 104, 35 108, 57 99 S 88 110, 110 86 S 142 94, 163 75 S 191 87, 213 63 S 249 71, 272 54 S 304 66, 326 40 S 365 49, 388 22 S 408 29, 420 13" fill="none" stroke="#88ae75" strokeWidth="3" strokeLinecap="round" /></svg>
            <div className="hero-chart-labels"><span>Jumatatu</span><span>Jumatano</span><span>Ijumaa</span><span>Leo</span></div>
            <div className="hero-visual-market-row"><span><i /> Kibaigwa, Dodoma</span><strong>69,000 <small>/ gunia</small></strong></div>
            <div className="hero-visual-market-row"><span><i /> Songea, Ruvuma</span><strong>62,000 <small>/ gunia</small></strong></div>
          </div>
          <div className="hero-opportunity-float"><span><Sparkles size={16} /></span><div><small>FURSA INAYOONGOZA</small><strong>+{new Intl.NumberFormat('en-TZ').format(243000)} <i>TZS / tani</i></strong></div><ArrowUpRight size={17} /></div>
        </div>
      </div>
      <div className="hero-bottom-note market-shell"><span>Bei elekezi za mfano · Sasisho la mwisho: 08 Desemba 2026</span><span>Uza kwa taarifa. Biashara kwa uelewa.</span></div>
    </section>
    <ArbitrageOpportunities onCalculate={calculateOpportunity} />
    <RegionPriceExplorer crop={crop} onCropChange={setCrop} />
    <TransportProfitCalculator crop={crop} onCropChange={setCrop} sourceId={sourceId} onSourceChange={setSourceId} destinationId={destinationId} onDestinationChange={setDestinationId} tons={tons} onTonsChange={setTons} vehicleId={vehicleId} onVehicleChange={setVehicleId} />
    <PriceForecastChart crop={crop} destinationId={destinationId} />
    <footer className="market-footer"><div className="market-shell"><Link to="/" className="market-brand"><span className="market-brand-icon"><Leaf size={16} /></span><span>Kilimo<span>Cha Kisasa</span></span></Link><p>Bei zilizoonyeshwa ni makadirio ya mfano kwa madhumuni ya taarifa; hakiki bei na gharama halisi moja kwa moja sokoni kabla ya kufanya biashara.</p><span><BarChart3 size={14} /> Uamuzi bora huanza na taarifa.</span></div></footer>
  </main>;
}
