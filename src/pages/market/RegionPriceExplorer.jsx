import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, History, SlidersHorizontal, X } from 'lucide-react';
import BrandLeafLoader from '../../components/BrandLeafLoader';
import { fetchPriceHistory } from '../../services/marketPriceService';
import { cropOption, cropsForMarkets, formatTZS } from './tanzaniaMarketData';

const tiers = [
  { id: 'all', label: 'Bei Zote' },
  { id: 'wholesale', label: 'Bei ya Jumla Sokoni' },
  { id: 'farm_gate', label: 'Bei ya Shambani' },
  { id: 'retail', label: 'Bei ya Rejareja' },
];

const tierLabels = {
  wholesale: 'Jumla Sokoni',
  farm_gate: 'Shambani',
  retail: 'Rejareja',
};

const cropAliases = {
  'maize-white': 'maize',
  corn: 'maize',
  mahindi: 'maize',
  mpunga: 'rice',
  mchele: 'rice',
  paddy: 'rice',
  rice: 'rice',
  beans: 'beans',
  bean: 'beans',
  'beans-dry': 'beans',
  'beans-green': 'beans',
  'beans-spotted': 'beans',
  maharage: 'beans',
  sorghum: 'sorghum',
  mtama: 'sorghum',
  'millet-bulrush': 'millet-bulrush',
  uwele: 'millet-bulrush',
  'millet-finger': 'millet-finger',
  wimbi: 'millet-finger',
  'potatoes-irish': 'potatoes-irish',
  'viazi-mviringo': 'potatoes-irish',
  'viazi mviringo': 'potatoes-irish',
};

const normalize = (value) => String(value || '').trim().toLowerCase();
const cropKey = (value) => {
  const key = normalize(value).replace(/\s+/g, '-');
  return cropAliases[key] || key;
};

function TierBadge({ tier }) {
  return <span className={`price-tier-badge ${tier}`}>{tierLabels[tier] || 'Jumla Sokoni'}</span>;
}

function TrendBadge({ record }) {
  if (record.weeklyChangePercent === null || record.weeklyChangePercent === undefined) {
    return <span className="price-trend-badge unavailable">Mabadiliko hayajapatikana</span>;
  }
  const rising = Number(record.weeklyChangePercent) >= 0;
  return <span className={`price-trend-badge ${rising ? 'is-up' : 'is-down'}`}>
    {rising ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
    {record.weeklyChangeLabel || `${rising ? '+' : ''}${Number(record.weeklyChangePercent).toFixed(1)}%`}
  </span>;
}

export default function RegionPriceExplorer({ crop, onCropChange, markets, priceRecords = [] }) {
  const [region, setRegion] = useState('Zote');
  const [market, setMarket] = useState('Zote');
  const [tier, setTier] = useState('all');
  const [sort, setSort] = useState({ key: 'date', direction: -1 });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const cropOptions = cropsForMarkets(markets);
  const regions = useMemo(() => ['Zote', ...new Set(priceRecords.map((item) => item.region))], [priceRecords]);
  const regionMarkets = useMemo(
    () => markets.filter((item) => region === 'Zote' || item.region === region),
    [markets, region]
  );
  const filtered = useMemo(() => priceRecords
    .filter((item) => cropKey(item.cropName) === cropKey(crop))
    .filter((item) => tier === 'all' || item.priceType === tier)
    .filter((item) => region === 'Zote' || item.region === region)
    .filter((item) => market === 'Zote' || item.marketKey === market)
    .sort((left, right) => {
      const first = sort.key === 'market'
        ? left.marketName.localeCompare(right.marketName)
        : sort.key === 'region'
          ? left.region.localeCompare(right.region)
          : sort.key === 'date'
            ? (left.recordedAt || '').localeCompare(right.recordedAt || '')
            : left.displayPricePerKg - right.displayPricePerKg;
      return first * sort.direction;
    }), [crop, market, priceRecords, region, sort, tier]);

  const updateSort = (key) => setSort((current) => ({
    key,
    direction: current.key === key ? current.direction * -1 : (key === 'price' ? -1 : 1),
  }));
  const handleRegion = (value) => { setRegion(value); setMarket('Zote'); };
  const openHistory = async (record) => {
    setSelectedRecord(record);
    setHistoryRows([]);
    setHistoryError('');
    setHistoryLoading(true);
    try {
      setHistoryRows(await fetchPriceHistory(record));
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : 'Imeshindikana kupakia historia ya bei.');
    } finally {
      setHistoryLoading(false);
    }
  };
  const closeHistory = () => {
    setSelectedRecord(null);
    setHistoryRows([]);
    setHistoryError('');
  };
  const cropLabel = cropOption(crop).label;
  const onRowKeyDown = (event, record) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      void openHistory(record);
    }
  };

  return <>
    <section className="explorer-section market-shell" id="masoko">
      <div className="market-section-heading explorer-heading">
        <div><p className="market-eyebrow"><SlidersHorizontal size={14} /> Mkoa kwa mkoa · Wilaya &amp; masoko</p><h2>Bei sahihi,<br /><em>mahali sahihi.</em></h2></div>
        <p className="market-heading-note">Linganisha bei za shambani, jumla na rejareja pamoja na tarehe rasmi ya taarifa.</p>
      </div>
      <div className="price-tier-tabs" role="tablist" aria-label="Chuja kwa aina ya bei">
        {tiers.map((item) => <button
          type="button"
          role="tab"
          aria-selected={tier === item.id}
          className={tier === item.id ? 'active' : ''}
          key={item.id}
          onClick={() => setTier(item.id)}
        >{item.label}</button>)}
      </div>
      <div className="market-filter-bar">
        <label><span>ZAO</span><select value={crop} onChange={(event) => onCropChange(event.target.value)}>{cropOptions.map((item) => <option value={item.id} key={item.id}>{item.label} · {item.english}</option>)}</select></label>
        <label><span>MKOA · REGION</span><select value={region} onChange={(event) => handleRegion(event.target.value)}>{regions.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label><span>SOKO · MARKET</span><select value={market} onChange={(event) => setMarket(event.target.value)}><option value="Zote">Masoko yote</option>{regionMarkets.map((item) => <option value={item.id} key={item.id}>{item.market}</option>)}</select></label>
        <div className="market-result-count">{filtered.length} rekodi <span>za bei</span></div>
      </div>

      {filtered.length === 0
        ? <div className="price-history-empty">Hakuna bei za aina hii zilizoripotiwa kwa chujio ulilochagua.</div>
        : <>
          <div className="price-tier-cards">
            {filtered.slice(0, 4).map((record) => <article className="price-tier-card" key={`${record.id}:${record.priceType}`}>
              <div className="price-tier-card-heading"><div><span>{record.region}</span><h3>{record.marketName}</h3></div><TierBadge tier={record.priceType} /></div>
              <p className="price-tier-crop">{cropOption(cropKey(record.cropName)).label}</p>
              <div className="price-tier-card-price"><strong>{formatTZS(record.displayPricePerKg)}</strong><span>/ kg</span></div>
              <div className="price-tier-card-detail"><span>Gunia la 100kg</span><strong>{formatTZS(record.pricePer100kgBag)}</strong></div>
              <div className="price-tier-card-footer"><TrendBadge record={record} /><span>{record.recordedAtLabel}</span></div>
              <button type="button" className="price-history-link" onClick={() => void openHistory(record)}><History size={14} /> Historia ya bei</button>
            </article>)}
          </div>
          <div className="market-table-wrap price-tier-table-wrap"><table className="market-table price-tier-table"><thead><tr>
            <th><button type="button" onClick={() => updateSort('region')}>Mkoa</button></th>
            <th><button type="button" onClick={() => updateSort('market')}>Soko</button></th>
            <th>Zao / Aina ya bei</th>
            <th><button type="button" onClick={() => updateSort('price')}>Bei / Kg</button></th>
            <th>Bei / Gunia (100kg)</th>
            <th>Mabadiliko ya wiki</th>
            <th>Tarehe ya taarifa</th>
          </tr></thead><tbody>{filtered.map((record) => <tr
            key={`${record.id}:${record.priceType}`}
            tabIndex={0}
            role="button"
            aria-label={`Fungua historia ya ${cropLabel} ${tierLabels[record.priceType]} ${record.region}`}
            onClick={() => void openHistory(record)}
            onKeyDown={(event) => onRowKeyDown(event, record)}
          >
            <td>{record.region}</td>
            <td className="market-table-place">{record.marketName}</td>
            <td><span className="price-tier-crop-name">{cropOption(cropKey(record.cropName)).label}</span><TierBadge tier={record.priceType} /></td>
            <td className="market-table-price">{formatTZS(record.displayPricePerKg)}</td>
            <td>{formatTZS(record.pricePer100kgBag)}</td>
            <td><TrendBadge record={record} /></td>
            <td><span className="price-tier-date">{record.recordedAtLabel}</span><small className="price-tier-source">{record.sourceName}</small></td>
          </tr>)}</tbody></table></div>
        </>}
    </section>

    {selectedRecord && <div className="price-history-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closeHistory();
    }}>
      <section className="price-history-panel" role="dialog" aria-modal="true" aria-labelledby="price-history-title">
        <header className="price-history-header">
          <div><p>HISTORIA YA BEI</p><h2 id="price-history-title">{cropOption(cropKey(selectedRecord.cropName)).label} · {selectedRecord.region}</h2><span>{selectedRecord.marketName} · {tierLabels[selectedRecord.priceType]}</span></div>
          <button type="button" onClick={closeHistory} aria-label="Funga historia"><X size={19} /></button>
        </header>
        <div className="price-history-source">{selectedRecord.sourceName} · Bei za {tierLabels[selectedRecord.priceType]?.toLowerCase() || 'soko'} zinaoneshwa kwa tarehe ya taarifa.</div>
        {historyLoading && <div className="price-history-state"><BrandLeafLoader size={18} compact /> Inapakia historia...</div>}
        {historyError && <p className="price-history-error" role="alert">{historyError}</p>}
        {!historyLoading && !historyError && historyRows.length === 0 && <p className="price-history-empty">Hakuna rekodi za zamani za bei hii bado.</p>}
        {!historyLoading && historyRows.length > 0 && <ol className="price-history-list">
          {historyRows.map((item) => <li key={`${item.id}:${item.recordedAt}`}>
            <span className="price-history-marker" />
            <div><strong>{formatTZS(item.displayPricePerKg)} <small>/ kg</small></strong><span>{item.recordedAtLabel} · Gunia: {formatTZS(item.pricePer100kgBag)}</span></div>
            <TrendBadge record={item} />
          </li>)}
        </ol>}
      </section>
    </div>}
  </>;
}
