import { ArrowDown, ArrowRight, BadgePercent, MapPin, Sparkles } from 'lucide-react';
import { calculateTrade, CROPS, formatTZS, MARKETS, VEHICLES } from './tanzaniaMarketData';

function findOpportunities() {
  const crop = CROPS[0].id;
  const vehicle = VEHICLES[1];
  return MARKETS.flatMap((source) => MARKETS.filter((destination) => destination.id !== source.id).map((destination) => ({
    source, destination, ...calculateTrade(source, destination, crop, 10, vehicle),
  }))).filter((trade) => trade.profit > 0).sort((a, b) => b.roi - a.roi).slice(0, 3);
}

const opportunities = findOpportunities();

export default function ArbitrageOpportunities({ onCalculate }) {
  return <section className="opportunity-section market-shell" id="fursa">
    <div className="market-section-heading">
      <div><p className="market-eyebrow"><Sparkles size={14} /> Fursa za leo kwa vijana</p><h2>Fursa zinazolipa.<br /><em>Hatua inayofuata ni yako.</em></h2></div>
      <p className="market-heading-note">Njia 3 zenye nafasi nzuri ya faida, zikikadiriwa kwa shehena ya tani 10 na gharama za kawaida za usafiri.</p>
    </div>
    <div className="opportunity-grid">
      {opportunities.map((deal, index) => <article className={`opportunity-card opportunity-card-${index + 1}`} key={`${deal.source.id}-${deal.destination.id}`}>
        <div className="opportunity-card-top"><span className="opportunity-rank">0{index + 1}</span><span className="opportunity-roi"><BadgePercent size={14} /> {deal.roi.toFixed(1)}% ROI</span></div>
        <div className="trade-route"><div><small>Nunua · BUY</small><strong>{deal.source.market}</strong><span>{deal.source.region}</span></div><div className="route-arrow"><ArrowRight size={17} /></div><div><small>Uza · SELL</small><strong>{deal.destination.market}</strong><span>{deal.destination.region}</span></div></div>
        <div className="opportunity-bottom"><div><small>Faida halisi inayokadiriwa · kwa tani</small><strong>{formatTZS(deal.profit / 10)}</strong></div><span className="opportunity-distance"><MapPin size={13} /> {deal.distance.toLocaleString()} km</span></div>
        <button className="market-action opportunity-action" onClick={() => onCalculate(deal.source.id, deal.destination.id)} type="button">Kokotoa fursa hii <ArrowDown size={15} /></button>
      </article>)}
    </div>
  </section>;
}
