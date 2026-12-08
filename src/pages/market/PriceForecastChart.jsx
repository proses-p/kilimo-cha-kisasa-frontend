import { useMemo } from 'react';
import { Activity, CloudRain, Lightbulb, TrendingUp } from 'lucide-react';
import { CROPS, MARKETS, marketPrice } from './tanzaniaMarketData';

const chartPoint = (value, index, min, max) => `${28 + (index / 27) * 650},${160 - ((value - min) / (max - min || 1)) * 125}`;

export default function PriceForecastChart({ crop, destinationId }) {
  const destination = MARKETS.find((item) => item.id === destinationId) || MARKETS[0];
  const cropLabel = CROPS.find((item) => item.id === crop)?.label;
  const { points, historicalLine, projectionLine, area, minimum, maximum, uplift } = useMemo(() => {
    const currentPrice = marketPrice(destination, crop);
    const upliftValue = destination.supply === 'Uhaba' ? 0.12 : destination.supply === 'Msimu wa Mavuno' ? 0.04 : 0.08;
    const values = Array.from({ length: 28 }, (_, index) => {
      const trend = index < 14
        ? -0.035 + (index / 13) * 0.035
        : (index - 13) / 14 * upliftValue;
      return Math.round(currentPrice * (1 + trend + Math.sin(index * 1.17) * 0.009));
    });
    const low = Math.min(...values) * 0.96;
    const high = Math.max(...values) * 1.04;
    const coords = values.map((value, index) => chartPoint(value, index, low, high));
    const historyCoords = coords.slice(0, 14);
    const futureCoords = coords.slice(13);
    return {
      historical: values.slice(0, 14), projected: values.slice(14), points: values,
      historicalLine: historyCoords.join(' '),
      projectionLine: futureCoords.join(' '),
      area: `${historyCoords[0]} ${historyCoords.slice(1).join(' ')} ${coords[27]} 678,160 28,160`,
      minimum: Math.floor(low / 100) * 100, maximum: Math.ceil(high / 100) * 100, uplift: upliftValue,
    };
  }, [crop, destination]);
  const currentPrice = points[13];
  const forecastPrice = points[27];
  const insight = destination.supply === 'Uhaba'
    ? `Ugavi wa ${cropLabel?.toLowerCase()} ni mdogo ${destination.region}; mahitaji ya masoko ya mijini yanaweza kuongeza bei kwa takriban ${(uplift * 100).toFixed(0)}% ndani ya wiki mbili.`
    : destination.supply === 'Msimu wa Mavuno'
      ? `Mavuno yanaongeza upatikanaji wa ${cropLabel?.toLowerCase()} ${destination.region}; bei inatarajiwa kubaki tulivu huku mahitaji yakipanda taratibu.`
      : `Ugavi wa ${cropLabel?.toLowerCase()} ${destination.region} uko wastani. Mabadiliko ya mahitaji na gharama za usafiri yanaweza kusukuma bei juu kwa karibu ${(uplift * 100).toFixed(0)}%.`;

  return <section className="forecast-section market-shell" id="utabiri">
    <div className="market-section-heading"><div><p className="market-eyebrow"><Activity size={14} /> Utabiri wa bei · Siku 30</p><h2>Jiandae mapema.<br /><em>Soma mwelekeo wa soko.</em></h2></div><p className="market-heading-note">Historia na makadirio ya bei katika soko ulilochagua kwenye kikokotoo.</p></div>
    <div className="forecast-layout">
      <article className="forecast-chart-card">
        <div className="forecast-chart-head"><div><span>SOKO LINALOCHAGULIWA</span><h3>{destination.market} <small>· {destination.region}</small></h3></div><span className="forecast-crop">{cropLabel}</span></div>
        <div className="chart-legend"><span><i className="legend-history" /> Bei ya nyuma · siku 14</span><span><i className="legend-projection" /> Makadirio · siku 14</span></div>
        <div className="forecast-svg-wrap"><svg className="forecast-svg" viewBox="0 0 700 195" role="img" aria-label={`Mwenendo na utabiri wa bei za ${cropLabel} katika ${destination.market}`}>
          <defs><linearGradient id="forecast-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#80a975" stopOpacity=".2" /><stop offset="100%" stopColor="#80a975" stopOpacity="0" /></linearGradient></defs>
          {[0, 1, 2, 3].map((line) => <g key={line}><line x1="28" x2="678" y1={25 + line * 40} y2={25 + line * 40} className="chart-gridline" /><text x="0" y={29 + line * 40} className="chart-axis-label">{Math.round(maximum - ((maximum - minimum) / 3) * line)}</text></g>)}
          <polygon points={area} className="chart-area" />
          <polyline points={historicalLine} className="chart-history-line" />
          <polyline points={projectionLine} className="chart-projection-line" />
          <line x1={points.length > 13 ? 28 + (13 / 27) * 650 : 0} x2={28 + (13 / 27) * 650} y1="25" y2="160" className="chart-now-marker" />
          <text x="28" y="185" className="chart-date-label">Siku -14</text><text x="320" y="185" className="chart-date-label">Leo</text><text x="628" y="185" className="chart-date-label">Siku +14</text>
        </svg></div>
        <div className="forecast-values"><div><span>Bei ya sasa · kwa kg</span><strong>{new Intl.NumberFormat('en-TZ').format(currentPrice)} TZS</strong></div><TrendingUp size={18} /><div><span>Makadirio · siku 14</span><strong>{new Intl.NumberFormat('en-TZ').format(forecastPrice)} TZS <small>(+{(uplift * 100).toFixed(0)}%)</small></strong></div></div>
      </article>
      <aside className="market-insight-card"><span className="insight-icon"><Lightbulb size={20} /></span><span className="insight-label">AI MARKET INSIGHT</span><h3>Ushauri wa soko</h3><p>{insight}</p><div className="insight-supply"><CloudRain size={15} /><span>Hali ya ugavi <strong>{destination.supply}</strong></span></div><small className="forecast-disclaimer">Utabiri ni makadirio ya mfano, si dhamana ya bei ya baadaye.</small></aside>
    </div>
  </section>;
}
