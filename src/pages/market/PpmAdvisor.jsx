import { useEffect, useMemo, useState } from 'react';
import { Bot, RefreshCw, Sparkles } from 'lucide-react';
import api from '../../api/axios';
import { formatTZS } from './tanzaniaMarketData';

const GREETING = 'Habari! Naitwa PPM, ni msaidizi wako katika kilimo.';

function isToday(dateString) {
  if (!dateString) return false;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return false;
  const today = new Date();
  return date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
}

function formatRecordedDate(dateString) {
  if (!dateString) return 'tarehe haijapatikana';
  const date = new Date(dateString.length === 10 ? `${dateString}T00:00:00Z` : dateString);
  if (Number.isNaN(date.getTime())) return 'tarehe haijapatikana';
  return new Intl.DateTimeFormat('sw-TZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Dar_es_Salaam',
  }).format(date);
}

function richText(text) {
  return text.split('\n').filter(Boolean).map((line, index) => (
    <p key={index}>{line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
      }
      return <span key={partIndex}>{part}</span>;
    })}</p>
  ));
}

export default function PpmAdvisor({ opportunities, source, crop }) {
  const [displayed, setDisplayed] = useState('');
  const [typing, setTyping] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [advisorText, setAdvisorText] = useState('');

  const deterministicMessage = useMemo(() => {
    if (!opportunities.length) {
      return `${GREETING}\n\nKwa sasa hakuna njia iliyokokotolewa yenye faida chanya baada ya gharama za ununuzi na usafiri. Linganisha bei ya kuuza eneo lako na gharama halisi za safari kabla ya kupanga usafirishaji.`;
    }

    const best = opportunities[0];
    const sourceDate = best.sourcePriceType === 'farm_gate'
      ? best.source.farmGatePriceDates?.[crop] || best.source.priceDates?.[crop]
      : best.source.priceDates?.[crop];
    const destinationDate = best.destination.priceDates?.[crop];
    const stale = source === 'stale'
      || source === 'baseline'
      || (!isToday(sourceDate) || !isToday(destinationDate));

    const destinationChange = best.destination.priceChanges?.[crop];
    const surge = destinationChange != null
      ? `Bei ya sokoni ime${destinationChange >= 0 ? 'ongezeka' : 'shuka'} kwa ${Math.abs(destinationChange).toFixed(1)}% ukilinganisha na observeysheni ya awali.`
      : 'Bei ya awali haipo kutosha kuthibitisha mabadiliko ya hivi karibuni.';

    const sourceTier = best.sourcePriceType === 'farm_gate' ? 'Bei ya Shambani' : 'Bei ya Jumla Sokoni';
    return `${GREETING}\n\nFursa yenye faida kubwa zaidi ni **${best.source.region} → ${best.destination.region}** kwa **${best.cropName}**.\n\nUnunuzi umekokotolewa kwa **${sourceTier}**, na mauzo kwa **Bei ya Jumla Sokoni**. Tarehe ya taarifa: **${best.source.region} ${formatRecordedDate(sourceDate)}; ${best.destination.region} ${formatRecordedDate(destinationDate)}**.\n\nBei ya kununua ni **${formatTZS(best.sourcePricePerKg)}/kg**, huku bei ya kuuza ikionyesha **${formatTZS(best.destinationPricePerKg)}/kg**; tofauti ya bei ni **${formatTZS(best.grossSpreadPerKg)}/kg**. Usafiri unakadiriwa kuwa **${formatTZS(best.transportCostPerKg)}/kg** (**${formatTZS(best.transportCostPerBag)} kwa gunia la kilo 100**). Faida halisi baada ya usafiri ni **${formatTZS(best.netProfitPerKg)}/kg** (**${formatTZS(best.netProfitPerBag)} kwa gunia la kilo 100**), au **${formatTZS(best.netProfit)} kwa tani 10**, kwa ROI ya **${best.roiPercentage.toFixed(1)}%**. Linganisha kiasi hiki na mauzo ya eneo lako kabla ya kuamua kusafirisha.\n\n${surge}\n\n${stale
      ? 'Tahadhari: usawazishaji kamili wa leo bado haujathibitishwa kwa mikoa hii. Tumakadirio ya bei ya mwisho iliyothibitishwa, tukiondoa gharama ya usafiri; hakiki bei halisi sokoni kabla ya kununua.'
      : 'Bei hizi ni za sasisho la hivi karibuni linalopatikana katika mfumo; bado hakiki bei na sheria za kituo moja kwa moja sokoni.'}`;
  }, [opportunities, source, crop]);

  useEffect(() => {
    let cancelled = false;
    setTyping(false);
    setDisplayed('');
    setAdvisorText(deterministicMessage);

    const question = `${deterministicMessage}\n\nLinganisha kwa ufupi, bila kubuni nambari.`;
    api.post('/public/market-advisor', {
      question,
      product: crop,
    }).then((response) => {
      if (cancelled) return;
      const reply = response.data?.reply?.trim();
      if (!reply) return;
      setAdvisorText(reply.startsWith(GREETING) ? reply : `${GREETING}\n\n${reply}`);
    }).catch(() => {
      // Deterministic data remains visible if Gemini or the optional AI service is unavailable.
    });

    return () => { cancelled = true; };
  }, [deterministicMessage, crop, replayKey]);

  useEffect(() => {
    setDisplayed('');
    setTyping(true);
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setDisplayed(advisorText.slice(0, index));
      if (index >= advisorText.length) {
        window.clearInterval(timer);
        setTyping(false);
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [advisorText]);

  const replay = () => setReplayKey((key) => key + 1);

  return <article className="ppm-advisor-card" aria-live="polite">
    <div className="ppm-advisor-avatar" aria-label="PPM AI avatar">
      <div className="ppm-avatar-orbit" />
      <div className="ppm-avatar-core"><Bot size={43} strokeWidth={1.7} /></div>
      <span className="ppm-live-status"><i /> PPM AI • Live</span>
    </div>
    <div className="ppm-advisor-copy">
      <div className="ppm-advisor-heading"><span><Sparkles size={14} /> Ushauri wa kiakili wa PPM</span><button type="button" onClick={replay} aria-label="Changanua tena kwa PPM" title="Changanua tena"><RefreshCw size={14} /></button></div>
      {opportunities[0] && <p className="ppm-price-basis">Msingi wa bei: Jumla Sokoni · Taarifa: {opportunities[0].source.region} {formatRecordedDate(opportunities[0].source.priceDates?.[crop])} → {opportunities[0].destination.region} {formatRecordedDate(opportunities[0].destination.priceDates?.[crop])}</p>}
      <div className="ppm-message">{richText(displayed)}{typing && <span className="ppm-cursor" aria-hidden="true" />}</div>
    </div>
  </article>;
}
