export const CROPS = [
  { id: 'maize', label: 'Mahindi', english: 'Maize' },
  { id: 'rice', label: 'Mpunga', english: 'Rice' },
  { id: 'beans', label: 'Maharage', english: 'Beans' },
  { id: 'sunflower', label: 'Alizeti', english: 'Sunflower' },
  { id: 'sorghum', label: 'Mtama', english: 'Sorghum' },
  { id: 'millet-bulrush', label: 'Uwele', english: 'Bulrush millet' },
  { id: 'millet-finger', label: 'Wimbi', english: 'Finger millet' },
  { id: 'potatoes-irish', label: 'Viazi mviringo', english: 'Irish potatoes' },
];

export const cropOption = (id) => {
  const knownCrop = CROPS.find((crop) => crop.id === id);
  if (knownCrop) return knownCrop;
  const label = id.split('-').filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  return { id, label, english: label };
};

export const cropsForMarkets = (markets) => {
  const cropIds = new Set(CROPS.map((crop) => crop.id));
  markets.forEach((market) => Object.keys(market.prices || {}).forEach((crop) => cropIds.add(crop)));
  return [...cropIds].map(cropOption);
};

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

export const marketPrice = (market, crop) => market?.prices?.[crop] ?? 0;

export const marketTrend = (market, crop) => market?.trends?.[crop] || [];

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
