import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CROPS, MARKETS, formatTZS, marketPrice } from './tanzaniaMarketData';

const maize = CROPS[0].id;

function TickerItems() {
  return MARKETS.map((market, index) => {
    const rising = index % 4 !== 1;
    const change = ((index % 5) + 2) / 10;
    const price = marketPrice(market, maize);
    return <span className="market-ticker-item" key={market.id}>
      <span className="ticker-market">{market.market}</span>
      <strong>{formatTZS(price * 100)}</strong>
      <small>{formatTZS(price)}/kg</small>
      <span className={`ticker-change ${rising ? 'up' : 'down'}`}>{rising ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{change.toFixed(1)}%</span>
    </span>;
  });
}

export default function MarketTicker() {
  return <div className="market-ticker" aria-label="Bei elekezi ya mahindi kwa masoko mbalimbali">
    <div className="ticker-label"><span className="live-pulse" /> LIVE <b>MAHINDI</b></div>
    <div className="ticker-window"><div className="ticker-track"><div className="ticker-group"><TickerItems /></div><div className="ticker-group" aria-hidden="true"><TickerItems /></div></div></div>
  </div>;
}
