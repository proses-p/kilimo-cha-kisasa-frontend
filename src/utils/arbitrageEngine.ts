import { CROPS } from '../pages/market/tanzaniaMarketData';

export type MarketPriceEntry = {
  id: string;
  region: string;
  district?: string;
  market: string;
  crop_name?: string;
  crop?: string;
  price_per_kg?: number;
  prices?: Record<string, number>;
  lat?: number | null;
  lng?: number | null;
  lon?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  supply?: string | null;
  supply_status?: string | null;
  priceDates?: Record<string, string | null>;
  price_date?: string | null;
  updated_at?: string | null;
  livePrices?: Record<string, boolean>;
  priceSources?: Record<string, string>;
  isLive?: boolean;
  active?: boolean;
  is_active?: boolean;
};

export type ArbitrageOpportunity = {
  id: string;
  cropId: string;
  cropName: string;
  source: MarketPriceEntry;
  destination: MarketPriceEntry;
  sourcePricePerKg: number;
  destinationPricePerKg: number;
  distanceKm: number;
  buyingCost: number;
  transportCost: number;
  cess: number;
  handling: number;
  leviesAndHandling: number;
  totalCapitalRequired: number;
  grossRevenue: number;
  netProfit: number;
  netProfitPerTon: number;
  roiPercentage: number;
  rating: 'Fursa Kubwa Sana' | 'Fursa Nzuri' | 'Fursa ya Wastani';
  confidenceScore: number;
  supplySignal: string;
};

const TONS = 10;
const BAGS = 100;
const FREIGHT_PER_TON_KM = 145;
const CESS_RATE = 0.03;
const HANDLING_PER_BAG = 1500;
const MINIMUM_ROI = 8;
const TOP_OPPORTUNITIES = 4;

const cropAliases: Record<string, string> = {
  maize: 'maize',
  corn: 'maize',
  mahindi: 'maize',
  rice: 'rice',
  mpunga: 'rice',
  beans: 'beans',
  bean: 'beans',
  maharage: 'beans',
  sunflower: 'sunflower',
  alizeti: 'sunflower',
};

const normalize = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const cropIdFor = (name: string) => {
  const normalized = normalize(name);
  return cropAliases[normalized] || normalized.replace(/\s+/g, '-') || null;
};

const locationCoordinates: Record<string, { lat: number; lng: number }> = {
  morogoro: { lat: -6.8278, lng: 37.6591 },
  kilosa: { lat: -6.8333, lng: 36.9833 },
  ifakara: { lat: -8.1333, lng: 36.6833 },
  gairo: { lat: -6.1427, lng: 36.8694 },
  mawenzi: { lat: -6.817, lng: 37.668 },
  ruvuma: { lat: -10.6833, lng: 35.65 },
  songea: { lat: -10.6833, lng: 35.65 },
  mbinga: { lat: -10.9333, lng: 35.0167 },
  iringa: { lat: -7.7667, lng: 35.7 },
  makambako: { lat: -8.85, lng: 34.8333 },
  ilula: { lat: -7.676, lng: 36 },
  dodoma: { lat: -6.163, lng: 35.751 },
  kibaigwa: { lat: -6.175, lng: 36.2 },
  'kibaigwa international grain market': { lat: -6.175, lng: 36.2 },
  'dar es salaam': { lat: -6.7924, lng: 39.2083 },
  tandale: { lat: -6.78, lng: 39.224 },
  buguruni: { lat: -6.846, lng: 39.245 },
  kagera: { lat: -1.329, lng: 31.812 },
  bukoba: { lat: -1.329, lng: 31.812 },
  karagwe: { lat: -1.851, lng: 31.133 },
  mbeya: { lat: -8.9094, lng: 33.4608 },
  mbarali: { lat: -8.45, lng: 34.8 },
  mwanza: { lat: -2.5164, lng: 32.9175 },
  igoma: { lat: -2.55, lng: 32.93 },
  mwaloni: { lat: -2.516, lng: 32.91 },
  arusha: { lat: -3.3869, lng: 36.683 },
  songwe: { lat: -9.108, lng: 32.934 },
  vwawa: { lat: -9.108, lng: 32.934 },
  tunduma: { lat: -9.302, lng: 32.769 },
};

const coordinatesFor = (market: MarketPriceEntry) => {
  const rawLat = market.lat ?? market.latitude;
  const rawLng = market.lng ?? market.lon ?? market.longitude;
  if (rawLat != null && rawLng != null) {
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return { lat, lng };
    }
  }

  for (const place of [market.market, market.district || '', market.region]) {
    const coordinates = locationCoordinates[normalize(place)];
    if (coordinates) return coordinates;
  }

  return null;
};

const corridorDistances: Record<string, number> = {
  'dar es salaam|morogoro': 195,
  'dar es salaam|songea': 940,
  'bukoba|kilosa': 1380,
  'dar es salaam|kibaigwa': 410,
};

function fallbackCorridorDistance(source: MarketPriceEntry, destination: MarketPriceEntry) {
  const placeNames = [normalize(source.market), normalize(destination.market)].sort();
  const regionNames = [normalize(source.region), normalize(destination.region)].sort();
  const corridors = [
    { key: ['dar es salaam', 'morogoro'].sort().join('|'), distance: 195 },
    { key: ['dar es salaam', 'songea'].sort().join('|'), distance: 940 },
    { key: ['bukoba', 'kilosa'].sort().join('|'), distance: 1380 },
    { key: ['dar es salaam', 'kibaigwa'].sort().join('|'), distance: 410 },
  ];
  const exactNames = placeNames.join('|');
  const direct = corridorDistances[exactNames];
  if (direct) return direct;

  const regionPair = regionNames.join('|');
  const namedCorridor = corridors.find((corridor) => corridor.key === regionPair);
  if (namedCorridor) return namedCorridor.distance;

  const kibaigwaToDar = placeNames.some((name) => name.includes('kibaigwa'))
    && regionNames.includes('dar es salaam');
  if (kibaigwaToDar) return 410;

  const songeaToDar = placeNames.some((name) => name.includes('songea'))
    && regionNames.includes('dar es salaam');
  if (songeaToDar) return 940;

  return 500;
}

export function estimateRoadDistanceKm(source: MarketPriceEntry, destination: MarketPriceEntry) {
  const start = coordinatesFor(source);
  const end = coordinatesFor(destination);
  if (!start || !end) return fallbackCorridorDistance(source, destination);

  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLat = radians(end.lat - start.lat);
  const deltaLng = radians(end.lng - start.lng);
  const lat1 = radians(start.lat);
  const lat2 = radians(end.lat);
  const haversine = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  const straightLineKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return Math.round(straightLineKm * 1.25);
}

function entriesByCrop(markets: MarketPriceEntry[]) {
  const grouped = new Map<string, Array<{ market: MarketPriceEntry; pricePerKg: number }>>();

  markets.forEach((market) => {
    if (market.active === false || market.is_active === false) return;
    const hasBaselinePrice = Object.values(market.priceSources || {})
      .includes('regional-baseline-estimate');
    if (market.isLive !== true && !hasBaselinePrice) return;
    const cropNames: Array<[string, number | undefined]> = market.crop_name || market.crop
      ? [[market.crop_name || market.crop || '', market.price_per_kg]]
      : Object.entries(market.prices || {});

    cropNames.forEach(([cropName, rawPrice]) => {
      const cropId = cropIdFor(cropName);
      const pricePerKg = Number(rawPrice);
      const cropSource = market.priceSources?.[cropId || ''];
      if (market.livePrices?.[cropId || ''] !== true && cropSource !== 'regional-baseline-estimate') return;
      if (!cropId || !Number.isFinite(pricePerKg) || pricePerKg <= 0) return;
      const entries = grouped.get(cropId) || [];
      entries.push({ market, pricePerKg });
      grouped.set(cropId, entries);
    });
  });

  return grouped;
}

function supplyStatus(market: MarketPriceEntry) {
  return normalize(market.supply_status || market.supply || '');
}

function confidenceFor(source: MarketPriceEntry, destination: MarketPriceEntry, cropId: string) {
  let score = 100;
  if (!(source.priceDates?.[cropId] || source.price_date || source.updated_at)) score -= 15;
  if (!(destination.priceDates?.[cropId] || destination.price_date || destination.updated_at)) score -= 15;
  if (!coordinatesFor(source) || !coordinatesFor(destination)) score -= 10;
  return score;
}

function ratingFor(roiPercentage: number): ArbitrageOpportunity['rating'] {
  if (roiPercentage >= 25) return 'Fursa Kubwa Sana';
  if (roiPercentage >= 15) return 'Fursa Nzuri';
  return 'Fursa ya Wastani';
}

export function calculateArbitrageOpportunities(
  markets: MarketPriceEntry[],
  selectedCrop?: string,
): ArbitrageOpportunity[] {
  const cropMarkets = entriesByCrop(markets);
  const requestedCrop = selectedCrop ? cropIdFor(selectedCrop) || selectedCrop : null;
  const opportunities: ArbitrageOpportunity[] = [];

  cropMarkets.forEach((entries, cropId) => {
    if (requestedCrop && cropId !== requestedCrop) return;
    const cropName = CROPS.find((crop) => crop.id === cropId)?.label
      || cropId.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

    entries.forEach((sourceEntry) => {
      if (supplyStatus(sourceEntry.market) === 'uhaba mkubwa') return;

      entries.forEach((destinationEntry) => {
        if (sourceEntry.market.id === destinationEntry.market.id
          || destinationEntry.pricePerKg <= sourceEntry.pricePerKg) return;

        const distanceKm = estimateRoadDistanceKm(sourceEntry.market, destinationEntry.market);
        const sourcePricePerTon = sourceEntry.pricePerKg * 1000;
        const destinationPricePerTon = destinationEntry.pricePerKg * 1000;
        const buyingCost = sourcePricePerTon * TONS;
        const transportCost = distanceKm * TONS * FREIGHT_PER_TON_KM;
        const cess = buyingCost * CESS_RATE;
        const handling = HANDLING_PER_BAG * BAGS;
        const leviesAndHandling = cess + handling;
        const totalCapitalRequired = buyingCost + transportCost + leviesAndHandling;
        const grossRevenue = destinationPricePerTon * TONS;
        const netProfit = grossRevenue - totalCapitalRequired;
        const roiPercentage = (netProfit / totalCapitalRequired) * 100;

        if (netProfit <= 0 || roiPercentage < MINIMUM_ROI) return;

        const destinationSupply = supplyStatus(destinationEntry.market);
        opportunities.push({
          id: `${cropId}:${sourceEntry.market.id}->${destinationEntry.market.id}`,
          cropId,
          cropName,
          source: sourceEntry.market,
          destination: destinationEntry.market,
          sourcePricePerKg: sourceEntry.pricePerKg,
          destinationPricePerKg: destinationEntry.pricePerKg,
          distanceKm,
          buyingCost,
          transportCost,
          cess,
          handling,
          leviesAndHandling,
          totalCapitalRequired,
          grossRevenue,
          netProfit,
          netProfitPerTon: netProfit / TONS,
          roiPercentage,
          rating: ratingFor(roiPercentage),
          confidenceScore: confidenceFor(sourceEntry.market, destinationEntry.market, cropId),
          supplySignal: destinationSupply === 'uhaba' || destinationSupply === 'uhaba mkubwa'
            ? 'Mahitaji juu'
            : destinationSupply === 'msimu wa mavuno'
              ? 'Ugavi wa mavuno'
              : 'Ugavi wastani',
        });
      });
    });
  });

  return opportunities
    .sort((first, second) => second.roiPercentage - first.roiPercentage || second.netProfit - first.netProfit)
    .slice(0, TOP_OPPORTUNITIES);
}
