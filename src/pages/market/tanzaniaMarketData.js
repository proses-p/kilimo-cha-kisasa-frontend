export const CROPS = [
  { id: 'maize', label: 'Mahindi', english: 'Maize' },
  { id: 'rice', label: 'Mpunga', english: 'Rice' },
  { id: 'beans', label: 'Maharage', english: 'Beans' },
  { id: 'sunflower', label: 'Alizeti', english: 'Sunflower' },
];

export const MARKETS = [
  { id: 'kilosa', region: 'Morogoro', market: 'Kilosa', lat: -6.83, lon: 36.99, supply: 'Msimu wa Mavuno', prices: { maize: 680, rice: 2050, beans: 2250, sunflower: 1450 } },
  { id: 'gairo', region: 'Morogoro', market: 'Gairo', lat: -6.15, lon: 36.87, supply: 'Wastani', prices: { maize: 720, rice: 2120, beans: 2320, sunflower: 1500 } },
  { id: 'mawenzi', region: 'Morogoro', market: 'Mawenzi', lat: -6.82, lon: 37.66, supply: 'Wastani', prices: { maize: 810, rice: 2180, beans: 2390, sunflower: 1580 } },
  { id: 'kibaigwa-border', region: 'Morogoro', market: 'Kibaigwa border', lat: -6.12, lon: 36.55, supply: 'Msimu wa Mavuno', prices: { maize: 700, rice: 2090, beans: 2280, sunflower: 1490 } },
  { id: 'songea', region: 'Ruvuma', market: 'Songea', lat: -10.68, lon: 35.65, supply: 'Msimu wa Mavuno', prices: { maize: 620, rice: 1920, beans: 2120, sunflower: 1370 } },
  { id: 'mbinga', region: 'Ruvuma', market: 'Mbinga', lat: -10.93, lon: 35.01, supply: 'Wastani', prices: { maize: 660, rice: 1980, beans: 2190, sunflower: 1420 } },
  { id: 'bukoba', region: 'Kagera', market: 'Bukoba', lat: -1.33, lon: 31.81, supply: 'Uhaba', prices: { maize: 980, rice: 2360, beans: 2670, sunflower: 1790 } },
  { id: 'karagwe', region: 'Kagera', market: 'Karagwe', lat: -1.30, lon: 30.75, supply: 'Wastani', prices: { maize: 860, rice: 2210, beans: 2480, sunflower: 1650 } },
  { id: 'tandale', region: 'Dar es Salaam', market: 'Tandale', lat: -6.79, lon: 39.22, supply: 'Uhaba', prices: { maize: 920, rice: 2420, beans: 2580, sunflower: 1720 } },
  { id: 'buguruni', region: 'Dar es Salaam', market: 'Buguruni', lat: -6.86, lon: 39.23, supply: 'Wastani', prices: { maize: 880, rice: 2350, beans: 2510, sunflower: 1680 } },
  { id: 'kibaigwa-dar', region: 'Dar es Salaam', market: 'Kibaigwa-Dar corridor', lat: -6.45, lon: 37.05, supply: 'Wastani', prices: { maize: 840, rice: 2280, beans: 2460, sunflower: 1620 } },
  { id: 'kibaigwa', region: 'Dodoma', market: 'Kibaigwa International Grain Market', lat: -6.12, lon: 36.55, supply: 'Msimu wa Mavuno', prices: { maize: 690, rice: 2080, beans: 2270, sunflower: 1470 } },
  { id: 'ilula', region: 'Iringa', market: 'Ilula', lat: -7.68, lon: 35.70, supply: 'Msimu wa Mavuno', prices: { maize: 650, rice: 2000, beans: 2190, sunflower: 1410 } },
  { id: 'makambako', region: 'Iringa', market: 'Makambako', lat: -8.85, lon: 34.83, supply: 'Wastani', prices: { maize: 700, rice: 2070, beans: 2260, sunflower: 1480 } },
  { id: 'vwawa', region: 'Songwe', market: 'Vwawa', lat: -9.11, lon: 32.94, supply: 'Msimu wa Mavuno', prices: { maize: 640, rice: 1960, beans: 2160, sunflower: 1390 } },
  { id: 'tunduma', region: 'Songwe', market: 'Tunduma', lat: -9.30, lon: 32.77, supply: 'Wastani', prices: { maize: 730, rice: 2100, beans: 2330, sunflower: 1510 } },
  { id: 'mwaloni', region: 'Mwanza', market: 'Mwaloni', lat: -2.52, lon: 32.90, supply: 'Uhaba', prices: { maize: 900, rice: 2310, beans: 2550, sunflower: 1710 } },
  { id: 'igoma', region: 'Mwanza', market: 'Igoma', lat: -2.49, lon: 32.89, supply: 'Wastani', prices: { maize: 850, rice: 2240, beans: 2460, sunflower: 1640 } },
];

export const VEHICLES = [
  { id: 'canter', label: 'Canter 3.5T', capacity: 3.5, rate: 125 },
  { id: 'fuso', label: 'Fuso 7–10T', capacity: 10, rate: 92 },
  { id: 'trailer', label: 'Semi-Trailer 30T', capacity: 30, rate: 68 },
];

export const formatTZS = (amount, compact = false) => new Intl.NumberFormat('en-TZ', {
  style: 'currency',
  currency: 'TZS',
  maximumFractionDigits: 0,
  notation: compact ? 'compact' : 'standard',
}).format(Math.round(amount));

export const marketPrice = (market, crop) => market.prices[crop];

export const marketTrend = (market, crop) => {
  const price = marketPrice(market, crop);
  const seed = market.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return Array.from({ length: 7 }, (_, index) => {
    const wave = Math.sin((index + seed) * 1.35) * price * 0.018;
    const drift = ((index - 3) / 3) * price * (market.supply === 'Uhaba' ? 0.025 : -0.008);
    return Math.round(price + wave + drift);
  });
};

export const roadDistanceKm = (source, destination) => {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const lat1 = radians(source.lat);
  const lat2 = radians(destination.lat);
  const deltaLat = lat2 - lat1;
  const deltaLon = radians(destination.lon - source.lon);
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  const straightLine = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(35, Math.round(straightLine * 1.28));
};

export const calculateTrade = (source, destination, crop, tons, vehicle) => {
  const distance = roadDistanceKm(source, destination);
  const bags = tons * 10;
  const buying = marketPrice(source, crop) * 1000 * tons;
  const transport = distance * tons * vehicle.rate;
  const cess = buying * 0.03;
  const handling = bags * 1500;
  const gross = marketPrice(destination, crop) * 1000 * tons;
  const totalCost = buying + transport + cess + handling;
  const profit = gross - totalCost;
  return {
    distance, bags, buying, transport, cess, handling, gross, totalCost, profit,
    margin: gross ? (profit / gross) * 100 : 0,
    breakEven: tons ? totalCost / (tons * 1000) : 0,
    roi: totalCost ? (profit / totalCost) * 100 : 0,
  };
};

export const marketLabel = (market) => `${market.market} · ${market.region}`;
