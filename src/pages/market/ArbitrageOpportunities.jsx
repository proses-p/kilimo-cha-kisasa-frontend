import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BadgePercent, Database, ShieldCheck, Sparkles, X } from 'lucide-react';
import { calculateArbitrageOpportunities } from '../../utils/arbitrageEngine';
import { formatTZS } from './tanzaniaMarketData';
import PpmAdvisor from './PpmAdvisor';

function formatRecordedDate(value) {
  if (!value) return 'Tarehe haijapatikana';
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return 'Tarehe haijapatikana';
  return new Intl.DateTimeFormat('sw-TZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Dar_es_Salaam',
  }).format(date);
}

export default function ArbitrageOpportunities({ onCalculate, markets, source, crop }) {
  const opportunities = calculateArbitrageOpportunities(markets, crop);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [isClosing, setIsClosing] = useState(false);
  const closingRef = useRef(false);
  const closeTimer = useRef(null);
  const triggerElement = useRef(null);
  const closeButton = useRef(null);

  const closeDetails = useCallback(() => {
    if (!selectedOpportunity || closingRef.current) return;
    closingRef.current = true;
    setIsClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setSelectedOpportunity(null);
      setIsClosing(false);
      closingRef.current = false;
      triggerElement.current?.focus();
      triggerElement.current = null;
    }, 240);
  }, [selectedOpportunity]);

  const openDetails = (opportunity, event) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closingRef.current = false;
    setIsClosing(false);
    triggerElement.current = event.currentTarget;
    setSelectedOpportunity(opportunity);
  };

  useEffect(() => {
    if (!selectedOpportunity) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeDetails();
    };
    document.addEventListener('keydown', onKeyDown);
    closeButton.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [closeDetails, selectedOpportunity]);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  const calculateSelectedRoute = () => {
    if (!selectedOpportunity) return;
    const opportunity = selectedOpportunity;
    closeDetails();
    window.setTimeout(() => {
      onCalculate(opportunity.cropId, opportunity.source.id, opportunity.destination.id);
    }, 250);
  };

  const sourceDate = selectedOpportunity?.sourcePriceType === 'farm_gate'
    ? selectedOpportunity.source.farmGatePriceDates?.[selectedOpportunity.cropId]
      || selectedOpportunity.source.priceDates?.[selectedOpportunity.cropId]
    : selectedOpportunity?.source.priceDates?.[selectedOpportunity.cropId];
  const destinationDate = selectedOpportunity?.destination.priceDates?.[selectedOpportunity.cropId];

  return <section className="opportunity-section market-shell" id="fursa">
    <div className="market-section-heading">
      <div><p className="market-eyebrow"><Sparkles size={14} /> Fursa za leo kwa vijana</p><h2>Fursa zinazolipa.<br /><em>Hatua inayofuata ni yako.</em></h2></div>
      <p className="market-heading-note">Njia bora za mazao yote, zilizopangwa kwa faida halisi na ROI kwa shehena sanifu ya tani 10.</p>
    </div>
    <div className="opportunity-source-badge" role="note">
      <Database size={13} />
      <span>Bei za Soko za Sasa <span aria-hidden="true">•</span> Mwenendo wa Soko</span>
      {source === 'baseline' && <small>Makadirio ya msingi</small>}
    </div>

    <div className="opportunity-grid">
      {opportunities.map((deal) => <button
        className="opportunity-card opportunity-mini-card"
        key={deal.id}
        onClick={(event) => openDetails(deal, event)}
        type="button"
        aria-label={`Fungua mchanganuo wa ${deal.cropName}, ${deal.source.region} hadi ${deal.destination.region}`}
      >
        <span className="opportunity-mini-crop">{deal.cropName}</span>
        <strong className="opportunity-mini-route">{deal.source.region} <ArrowRight size={14} /> {deal.destination.region}</strong>
        <span className="opportunity-mini-profit">
          <strong>+{formatTZS(deal.netProfitPerKg)}/kg</strong>
          <small>+{formatTZS(deal.netProfitPerBag)}/gunia</small>
        </span>
        <span className="opportunity-mini-action">Gusa kuona mchanganuo <ArrowRight size={13} /></span>
      </button>)}
    </div>
    {!opportunities.length && <div className="opportunity-empty">Hakuna njia yenye faida chanya baada ya gharama zilizokokotolewa. Kagua bei na gharama za usafiri kabla ya kupanga mauzo.</div>}

    <div className="opportunity-ppm-advisor">
      <PpmAdvisor opportunities={opportunities} source={source} crop={crop} />
    </div>

    {selectedOpportunity && <div
      className={`opportunity-detail-backdrop${isClosing ? ' is-closing' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDetails();
      }}
      role="presentation"
    >
      <section
        className={`opportunity-detail-panel${isClosing ? ' is-closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="opportunity-detail-title"
        aria-describedby="opportunity-detail-description"
      >
        <header className="opportunity-detail-header">
          <div className="opportunity-detail-heading">
            <p><Sparkles size={14} /> MCHANGANUO WA FURSA</p>
            <h2 id="opportunity-detail-title">{selectedOpportunity.cropName}</h2>
            <span>{selectedOpportunity.source.region} <ArrowRight size={15} /> {selectedOpportunity.destination.region}</span>
          </div>
          <button ref={closeButton} type="button" onClick={closeDetails} aria-label="Funga mchanganuo"><X size={20} /></button>
        </header>
        <div className="opportunity-detail-content">
          <p id="opportunity-detail-description" className="opportunity-detail-intro">Makadirio ya usafirishaji wa tani 10, yakitumia bei ya ununuzi na bei ya jumla sokoni.</p>
          <div className="opportunity-detail-profit">
            <div><small>Faida halisi kwa kilo</small><strong>+{formatTZS(selectedOpportunity.netProfitPerKg)}/kg</strong></div>
            <div><small>Faida kwa gunia la 100kg</small><strong>+{formatTZS(selectedOpportunity.netProfitPerBag)}</strong></div>
          </div>
          <div className="opportunity-detail-route">
            <div><small>Ununuzi · {selectedOpportunity.sourcePriceType === 'farm_gate' ? 'Bei ya shambani' : 'Bei ya jumla'}</small><strong>{selectedOpportunity.source.market}</strong><span>{selectedOpportunity.source.region}</span></div>
            <ArrowRight size={18} />
            <div><small>Mauzo · Bei ya jumla</small><strong>{selectedOpportunity.destination.market}</strong><span>{selectedOpportunity.destination.region}</span></div>
          </div>
          <dl className="opportunity-detail-breakdown">
            <div><dt>Bei ya ununuzi / kg</dt><dd>{formatTZS(selectedOpportunity.sourcePricePerKg)}</dd></div>
            <div><dt>Bei ya jumla ya mauzo / kg</dt><dd>{formatTZS(selectedOpportunity.destinationPricePerKg)}</dd></div>
            <div><dt>Tofauti ya bei / kg</dt><dd>{formatTZS(selectedOpportunity.grossSpreadPerKg)}</dd></div>
            <div><dt>Usafiri / kg</dt><dd>{formatTZS(selectedOpportunity.transportCostPerKg)}</dd></div>
            <div><dt>Usafiri / gunia (100kg)</dt><dd>{formatTZS(selectedOpportunity.transportCostPerBag)}</dd></div>
            <div><dt>Umbali wa barabara</dt><dd>{selectedOpportunity.distanceKm.toLocaleString()} km</dd></div>
            <div><dt>Faida kwa shehena ya tani 10</dt><dd>{formatTZS(selectedOpportunity.netProfit)}</dd></div>
            <div><dt>ROI ya makadirio</dt><dd><BadgePercent size={14} /> {selectedOpportunity.roiPercentage.toFixed(1)}%</dd></div>
            <div><dt>Tarehe ya bei ya ununuzi</dt><dd>{formatRecordedDate(sourceDate)}</dd></div>
            <div><dt>Tarehe ya bei ya mauzo</dt><dd>{formatRecordedDate(destinationDate)}</dd></div>
          </dl>
          <p className="opportunity-detail-note"><ShieldCheck size={15} /> Makadirio yanategemea usafiri uliokadiriwa; hakiki bei na gharama halisi kabla ya kusafirisha.</p>
          <button className="market-action opportunity-detail-action" onClick={calculateSelectedRoute} type="button">Fungua kikokotoo cha safari <ArrowRight size={15} /></button>
        </div>
      </section>
    </div>}
  </section>;
}
