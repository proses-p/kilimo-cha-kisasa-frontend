import { ArrowDown, ArrowRight, BadgePercent, Database, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { calculateArbitrageOpportunities } from '../../utils/arbitrageEngine';
import { formatTZS } from './tanzaniaMarketData';
import PpmAdvisor from './PpmAdvisor';

export default function ArbitrageOpportunities({ onCalculate, markets, source, crop }) {
  const opportunities = calculateArbitrageOpportunities(markets, crop);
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
    <PpmAdvisor opportunities={opportunities} source={source} crop={crop} />
    <div className="opportunity-grid">
      {opportunities.map((deal, index) => <article className={`opportunity-card opportunity-card-${index + 1}`} key={deal.id}>
        <div className="opportunity-card-top"><span className="opportunity-rank">0{index + 1} · {deal.cropName}</span><span className="opportunity-rating"><Sparkles size={12} /> {deal.rating}</span></div>
        <div className="opportunity-metrics"><span className="opportunity-roi"><BadgePercent size={14} /> {deal.roiPercentage.toFixed(1)}% ROI</span><span className="opportunity-supply">{deal.supplySignal}</span></div>
        <div className="trade-route"><div><small>Nunua · BUY</small><strong>{deal.source.market}</strong><span>{deal.source.region}</span></div><div className="route-arrow"><ArrowRight size={17} /></div><div><small>Uza · SELL</small><strong>{deal.destination.market}</strong><span>{deal.destination.region}</span></div></div>
        <div className="opportunity-distance"><MapPin size={13} /> Umbali wa barabara <strong>{deal.distanceKm.toLocaleString()} km</strong></div>
        <div className="opportunity-profit-details"><div><small>Faida halisi · kwa tani</small><strong>{formatTZS(deal.netProfitPerTon)}</strong></div><div><small>Faida jumla · tani 10</small><strong>{formatTZS(deal.netProfit)}</strong></div></div>
        <div className="opportunity-confidence"><ShieldCheck size={13} /> Uhakika wa data <strong>{deal.confidenceScore}%</strong></div>
        <button className="market-action opportunity-action" onClick={() => onCalculate(deal.cropId, deal.source.id, deal.destination.id)} type="button">Kokotoa fursa hii <ArrowDown size={15} /></button>
      </article>)}
    </div>
    {!opportunities.length && <div className="opportunity-empty">Hakuna fursa inayofikia ROI ya 8% kwa bei za sasa. Jaribu tena baada ya bei kusasishwa.</div>}
  </section>;
}
