import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRightLeft, BadgeCheck, CircleHelp, Fuel, Scale, Truck } from 'lucide-react';
import { calculateTrade, cropsForMarkets, formatTZS, marketLabel, VEHICLES } from './tanzaniaMarketData';

const suggestedVehicle = (tons) => tons <= 3.5 ? VEHICLES[0] : tons <= 10 ? VEHICLES[1] : VEHICLES[2];

function AnimatedAmount({ value }) {
  const [displayValue, setDisplayValue] = useState(value);
  const currentValue = useRef(value);

  useEffect(() => {
    const startValue = currentValue.current;
    const difference = value - startValue;
    let startTime;
    let frame;
    const animate = (time) => {
      startTime ??= time;
      const progress = Math.min((time - startTime) / 420, 1);
      const nextValue = Math.round(startValue + difference * (1 - (1 - progress) ** 3));
      currentValue.current = nextValue;
      setDisplayValue(nextValue);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return formatTZS(displayValue);
}

export default function TransportProfitCalculator({ crop, onCropChange, sourceId, onSourceChange, destinationId, onDestinationChange, tons, onTonsChange, vehicleId, onVehicleChange, markets }) {
  const activeMarkets = markets.filter((market) => Number(market.prices[crop]) > 0);
  const source = activeMarkets.find((item) => item.id === sourceId) || activeMarkets[0];
  const destination = activeMarkets.find((item) => item.id === destinationId) || activeMarkets.find((item) => item.id !== source?.id);
  const vehicle = VEHICLES.find((item) => item.id === vehicleId) || suggestedVehicle(tons);
  const trade = source && destination ? calculateTrade(source, destination, crop, tons, vehicle) : null;
  const cropOptions = cropsForMarkets(markets);
  const cropLabel = cropOptions.find((item) => item.id === crop)?.label;
  const breakdownTotal = trade ? trade.totalCost + Math.max(trade.profit, 0) : 0;

  const swapMarkets = () => {
    onSourceChange(destination.id);
    onDestinationChange(source.id);
  };
  const setTonnage = (value) => {
    const nextTons = Math.min(30, Math.max(1, Number(value) || 1));
    onTonsChange(nextTons);
    onVehicleChange(suggestedVehicle(nextTons).id);
  };

  if (!source || !destination || !trade) {
    return <section className="calculator-section market-shell" id="kikokotoo">
      <div className="market-section-heading"><div><p className="market-eyebrow"><Scale size={14} /> Kikokotoo cha faida na usafirishaji</p><h2>Fanya hesabu.<br /><em>Safiri kwa uhakika.</em></h2></div></div>
      <div className="opportunity-empty">Kikokotoo kitapatikana baada ya bei za masoko mawili kupakiwa kutoka Supabase.</div>
    </section>;
  }

  return <section className="calculator-section market-shell" id="kikokotoo">
    <div className="market-section-heading"><div><p className="market-eyebrow"><Scale size={14} /> Kikokotoo cha faida na usafirishaji</p><h2>Fanya hesabu.<br /><em>Safiri kwa uhakika.</em></h2></div><p className="market-heading-note">Panga mzigo, chagua soko na uone makadirio ya gharama kabla hujatoa mtaji.</p></div>
    <div className="calculator-layout">
      <div className="calculator-form">
        <div className="calculator-step-heading"><span>01</span><div><h3>Chagua zao na njia</h3><p>Crop &amp; trade route</p></div></div>
        <label className="calculator-field"><span>Zao · Crop</span><select value={crop} onChange={(event) => onCropChange(event.target.value)}>{cropOptions.map((item) => <option value={item.id} key={item.id}>{item.label} · {item.english}</option>)}</select></label>
        <div className="route-selectors">
          <label className="calculator-field"><span>Unanunua · Source market</span><select value={source?.id || ''} onChange={(event) => onSourceChange(event.target.value)}>{activeMarkets.map((item) => <option value={item.id} key={item.id} disabled={item.id === destination?.id}>{marketLabel(item)}</option>)}</select></label>
          <button type="button" className="route-swap" onClick={swapMarkets} aria-label="Badilisha masoko"><ArrowRightLeft size={17} /></button>
          <label className="calculator-field"><span>Unauza · Destination market</span><select value={destination?.id || ''} onChange={(event) => onDestinationChange(event.target.value)}>{activeMarkets.map((item) => <option value={item.id} key={item.id} disabled={item.id === source?.id}>{marketLabel(item)}</option>)}</select></label>
        </div>
        <div className="calculator-step-heading volume-heading"><span>02</span><div><h3>Panga shehena</h3><p>Cargo volume &amp; transport</p></div></div>
        <div className="volume-control"><div className="volume-label"><label htmlFor="volume-slider">Kiasi · Tani</label><label className="volume-number"><input id="volume-number" type="number" min="1" max="30" value={tons} onChange={(event) => setTonnage(event.target.value)} aria-label="Kiasi cha tani" /><span>Tani</span></label></div><input id="volume-slider" type="range" min="1" max="30" step="1" value={tons} onChange={(event) => setTonnage(event.target.value)} aria-label="Chagua kiasi cha tani" /><div className="volume-scale"><span>1 tani</span><span>30 tani</span></div><div className="bag-equivalent"><ArrowDownToLine size={15} /> Mzigo wako ni sawa na <strong>{trade.bags} magunia</strong> ya 100kg</div></div>
        <label className="calculator-field vehicle-field"><span><Truck size={14} /> Aina ya gari · Vehicle type</span><select value={vehicleId} onChange={(event) => onVehicleChange(event.target.value)}>{VEHICLES.map((item) => <option value={item.id} key={item.id}>{item.label} · {item.rate} TZS/tani/km</option>)}</select><small>Gari linalopendekezwa kwa {tons} tani: <b>{suggestedVehicle(tons).label}</b></small></label>
        <p className="calculation-footnote"><CircleHelp size={14} /> Makadirio ya umbali wa barabara na viwango elekezi vya usafiri; gharama halisi hutofautiana kulingana na msimu, mafuta na makubaliano ya msafirishaji.</p>
      </div>
      <aside className="profit-summary" aria-live="polite">
        <div className="summary-top"><div><span className="summary-live"><BadgeCheck size={13} /> MAKADIRIO YA BIASHARA</span><h3>Muhtasari wa safari</h3></div><span className="summary-vehicle"><Truck size={14} /> {vehicle.label}</span></div>
        <div className="summary-route"><span>{source.market}, {source.region}</span><span className="summary-route-line"><i /> {trade.distance.toLocaleString()} km <i /></span><span>{destination.market}, {destination.region}</span></div>
        <div className="profit-total"><span>Faida halisi inayokadiriwa</span><strong className={trade.profit >= 0 ? '' : 'loss'}><AnimatedAmount value={trade.profit} /></strong><small>{trade.margin.toFixed(1)}% margin · {trade.roi.toFixed(1)}% ROI</small></div>
        <div className="cost-list">
          <div><span><i className="cost-dot buying-dot" /> Kununua {cropLabel} · {tons} tani</span><strong><AnimatedAmount value={trade.buying} /></strong></div>
          <div><span><i className="cost-dot transport-dot" /> Usafiri · {trade.distance.toLocaleString()} km</span><strong><AnimatedAmount value={trade.transport} /></strong></div>
          <div><span><i className="cost-dot levy-dot" /> Cess ya mazao · 3%</span><strong><AnimatedAmount value={trade.cess} /></strong></div>
          <div><span><i className="cost-dot handling-dot" /> Upakiaji · {trade.bags} magunia</span><strong><AnimatedAmount value={trade.handling} /></strong></div>
          <div className="revenue-row"><span><i className="cost-dot revenue-dot" /> Mauzo yanayokadiriwa</span><strong><AnimatedAmount value={trade.gross} /></strong></div>
        </div>
        <div className="cost-bar-label"><span>Mchanganuo wa mauzo</span><span>100%</span></div>
        <div className="cost-stacked-bar" role="img" aria-label="Mchanganuo wa gharama na faida">
          <span className="bar-buying" style={{ width: `${(trade.buying / breakdownTotal) * 100}%` }} />
          <span className="bar-transport" style={{ width: `${(trade.transport / breakdownTotal) * 100}%` }} />
          <span className="bar-levies" style={{ width: `${((trade.cess + trade.handling) / breakdownTotal) * 100}%` }} />
          {trade.profit > 0 && <span className="bar-profit" style={{ width: `${(trade.profit / breakdownTotal) * 100}%` }} />}
        </div>
        <div className="bar-legend"><span><i className="cost-dot buying-dot" /> Ununuzi</span><span><i className="cost-dot transport-dot" /> Usafiri</span><span><i className="cost-dot levy-dot" /> Ushuru &amp; upakiaji</span><span><i className="cost-dot revenue-dot" /> Faida</span></div>
        <div className="break-even"><Fuel size={15} /><span>Bei ya kutovunja hasara<small>Break-even selling price / kg</small></span><strong><AnimatedAmount value={trade.breakEven} /></strong></div>
        {trade.profit < 0 && <p className="loss-note">Tahadhari: kwa makadirio haya, gharama zinazidi mauzo. Jaribu soko au kiasi tofauti.</p>}
      </aside>
    </div>
  </section>;
}
