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
      return `${GREETING}\n\nHivi sasa hakuna fursa ya biashara inayofikia roi ya asilimia 8 kwa bei na gharama zilizopo. Usifanye shehena bila kukagua bei mpya na gharama ya usafiri sokoni.`;
    }

    const best = opportunities[0];
    const netPerKg = best.netProfitPerTon / 1000;
    const sourceDate = best.source.priceDates?.[crop];
    const destinationDate = best.destination.priceDates?.[crop];
    const stale = source === 'stale'
      || source === 'baseline'
      || (!isToday(sourceDate) || !isToday(destinationDate));

    const sourceChange = best.source.priceChanges?.[crop];
    const destinationChange = best.destination.priceChanges?.[crop];
    const surge = destinationChange != null
      ? `Bei ya sokoni ime${destinationChange >= 0 ? 'ongezeka' : 'shuka'} kwa ${Math.abs(destinationChange).toFixed(1)}% ukilinganisha na observeysheni ya awali.`
      : 'Bei ya awali haipo kutosha kuthibitisha mabadiliko ya hivi karibuni.';

    return `${GREETING}\n\nFursa Kali Kuliko Zote ni **${best.source.region} → ${best.destination.region}** kwa **${best.cropName}**.\n\nBei ya kununua ni **${formatTZS(best.sourcePricePerKg)}/kg**, huku bei ya kuuza ikionyesha **${formatTZS(best.destinationPricePerKg)}/kg**. Kwa tani 10, faida halisi ya makadirio ni **${formatTZS(best.netProfit)}**, sawa na **${formatTZS(netPerKg)}/kg** baada ya usafiri na makato ya biashara.\n\n${surge}\n\n${stale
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
      <div className="ppm-message">{richText(displayed)}{typing && <span className="ppm-cursor" aria-hidden="true" />}</div>
    </div>
  </article>;
}
