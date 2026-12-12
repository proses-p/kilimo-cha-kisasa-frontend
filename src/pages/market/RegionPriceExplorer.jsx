import { useMemo, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowDownUp, ArrowUp, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { cropsForMarkets, formatTZS, marketPrice, marketTrend } from './tanzaniaMarketData';

const supplyStyle = (supply) => supply === 'Uhaba' ? 'scarcity' : supply === 'Msimu wa Mavuno' ? 'harvest' : 'normal';

function Sparkline({ values }) {
  if (values.length < 2) return <span className="market-sparkline-empty">—</span>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${30 - ((value - min) / (max - min || 1)) * 24}`).join(' ');
  return <svg className="market-sparkline" style={{ color: values[values.length - 1] >= values[0] ? '#10B981' : '#EF4444' }} viewBox="0 0 100 34" role="img" aria-label="Mwelekeo wa bei siku 7">
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export default function RegionPriceExplorer({ crop, onCropChange, markets }) {
  const [region, setRegion] = useState('Zote');
  const [market, setMarket] = useState('Zote');
  const [sort, setSort] = useState({ key: 'price', direction: 'asc' });
  const cropOptions = cropsForMarkets(markets);
  const regions = useMemo(() => ['Zote', ...new Set(markets.map((item) => item.region))], [markets]);
  const regionMarkets = useMemo(() => markets.filter((item) => region === 'Zote' || item.region === region), [markets, region]);
  const filtered = useMemo(() => markets
    .filter((item) => region === 'Zote' || item.region === region)
    .filter((item) => market === 'Zote' || item.id === market)
    .sort((a, b) => {
      const first = sort.key === 'market' ? a.market.localeCompare(b.market) : sort.key === 'region' ? a.region.localeCompare(b.region) : sort.key === 'supply' ? a.supply.localeCompare(b.supply) : marketPrice(a, crop) - marketPrice(b, crop);
      return first * sort.direction;
    }), [crop, market, markets, region, sort]);
  const updateSort = (key) => setSort((current) => ({ key, direction: current.key === key ? current.direction * -1 : 1 }));
  const sortIcon = (key) => sort.key === key ? (sort.direction === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowDownUp size={13} />;
  const handleRegion = (value) => { setRegion(value); setMarket('Zote'); };

  return <section className="explorer-section market-shell" id="masoko">
    <div className="market-section-heading explorer-heading"><div><p className="market-eyebrow"><SlidersHorizontal size={14} /> Mkoa kwa mkoa · Wilaya &amp; masoko</p><h2>Bei sahihi,<br /><em>mahali sahihi.</em></h2></div><p className="market-heading-note">Linganisha bei za masoko ya ndani kabla ya kuamua ununue wapi na uuze wapi.</p></div>
    <div className="market-filter-bar">
      <label><span>UZAJI · CROP</span><select value={crop} onChange={(event) => onCropChange(event.target.value)}>{cropOptions.map((item) => <option value={item.id} key={item.id}>{item.label} · {item.english}</option>)}</select></label>
      <label><span>MKOA · REGION</span><select value={region} onChange={(event) => handleRegion(event.target.value)}>{regions.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><span>SOKO · MARKET</span><select value={market} onChange={(event) => setMarket(event.target.value)}><option value="Zote">Masoko yote</option>{regionMarkets.map((item) => <option value={item.id} key={item.id}>{item.market}</option>)}</select></label>
      <div className="market-result-count">{filtered.length} masoko <span>yameorodheshwa</span></div>
    </div>
    <div className="market-card-grid">
      {filtered.slice(0, 4).map((item) => {
        const price = marketPrice(item, crop);
        const change = item.priceChanges?.[crop];
        const rising = change === null || change === undefined ? null : change >= 0;
        return <article className="price-card" key={item.id}><div className="price-card-heading"><div><span>{item.region}</span><h3>{item.market}</h3></div><span className={`supply-badge ${supplyStyle(item.supply)}`}>{item.supply}</span></div><div className="price-card-price"><strong>{formatTZS(price)}</strong><span>/ kg</span><Sparkline values={marketTrend(item, crop)} /></div><div className="price-card-footer"><span>{formatTZS(price * 100)} <small>/ Gunia 100kg</small></span><span className={`market-price-change ${rising === null ? '' : rising ? 'is-up' : 'is-down'}`}>{rising === null ? '—' : <>{rising ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} {Math.abs(change).toFixed(1)}%</>}</span></div></article>;
      })}
    </div>
    <div className="market-table-wrap"><table className="market-table"><thead><tr>
      <th><button onClick={() => updateSort('region')}>Mkoa {sortIcon('region')}</button></th>
      <th><button onClick={() => updateSort('market')}>Wilaya / Soko {sortIcon('market')}</button></th>
      <th><button onClick={() => updateSort('price')}>Bei / Kg {sortIcon('price')}</button></th>
      <th>Gunia / 100kg</th><th><button onClick={() => updateSort('supply')}>Hali ya ugavi {sortIcon('supply')}</button></th><th>Mwenendo · siku 7</th>
    </tr></thead><tbody>{filtered.map((item) => {
      const price = marketPrice(item, crop);
      return <tr key={item.id}><td>{item.region}</td><td className="market-table-place">{item.market}</td><td className="market-table-price">{formatTZS(price)}</td><td>{formatTZS(price * 100)}</td><td><span className={`supply-badge ${supplyStyle(item.supply)}`}>{item.supply}</span></td><td><Sparkline values={marketTrend(item, crop)} /></td></tr>;
    })}</tbody></table></div>
  </section>;
}
