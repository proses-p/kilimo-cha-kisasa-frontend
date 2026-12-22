import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CROPS, formatTZS, marketPrice } from './tanzaniaMarketData';

const maize = CROPS[0].id;

function TickerItems({ markets }) {
  return markets.map((market) => {
    const change = market.priceChanges?.[maize];
    const rising = change === null || change === undefined ? null : change >= 0;
    const price = marketPrice(market, maize);
    return <span className="market-ticker-item" key={market.id}>
      <span className="ticker-market">{market.market}</span>
      <strong>{formatTZS(price * 100)}</strong>
      <small>{formatTZS(price)}/kg</small>
      <span className={`ticker-change ${rising === null ? '' : rising ? 'up' : 'down'}`}>
        {rising === null ? '—' : <>{rising ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(change).toFixed(1)}%</>}
      </span>
    </span>;
  });
}

export default function MarketTicker({ markets, live }) {
  return <div className="market-ticker" aria-label="Bei elekezi ya mahindi kwa masoko mbalimbali">
    <div className="ticker-label">{live && <span className="live-pulse" />} {live ? 'LIVE' : 'BEI ZA MWISHO'} <b>MAHINDI</b></div>
    <div className="ticker-window"><div className="ticker-track"><div className="ticker-group"><TickerItems markets={markets} /></div><div className="ticker-group" aria-hidden="true"><TickerItems markets={markets} /></div></div></div>
  </div>;
}
