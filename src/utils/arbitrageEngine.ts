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
  farmGatePrices?: Record<string, number>;
  lat?: number | null;
  lng?: number | null;
  lon?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  supply?: string | null;
  supply_status?: string | null;
  priceDates?: Record<string, string | null>;
  farmGatePriceDates?: Record<string, string | null>;
  priceTierFresh?: Record<string, boolean>;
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
  sourcePriceType: 'farm_gate' | 'wholesale';
  destinationPricePerKg: number;
  grossSpreadPerKg: number;
  transportCostPerKg: number;
  transportCostPerBag: number;
  netProfitPerKg: number;
  netProfitPerBag: number;
  distanceKm: number;
  buyingCost: number;
  transportCost: number;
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
const KILOGRAMS_PER_BAG = 100;
const TOP_OPPORTUNITIES = 5;

const LONG_DISTANCE_REGION_PAIRS = [
  ['ruvuma', 'geita'],
  ['ruvuma', 'mwanza'],
  ['iringa', 'geita'],
  ['iringa', 'mwanza'],
].map((regions) => regions.sort().join('|'));

const MEDIUM_DISTANCE_REGION_PAIRS = [
  ['dar es salaam', 'morogoro'],
  ['dodoma', 'morogoro'],
].map((regions) => regions.sort().join('|'));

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
  geita: { lat: -2.8727, lng: 32.232 },
  igoma: { lat: -2.55, lng: 32.93 },
  mwaloni: { lat: -2.516, lng: 32.91 },
  arusha: { lat: -3.3869, lng: 36.683 },
  lindi: { lat: -10, lng: 39.7167 },
  manyara: { lat: -4.2167, lng: 35.75 },
  mara: { lat: -1.5, lng: 33.8 },
  mtwara: { lat: -10.273, lng: 40.182 },
  njombe: { lat: -9.3333, lng: 34.7667 },
  pwani: { lat: -6.7667, lng: 38.9167 },
  rukwa: { lat: -7.9667, lng: 31.6167 },
  shinyanga: { lat: -3.661, lng: 33.423 },
  simiyu: { lat: -2.95, lng: 34.15 },
  singida: { lat: -4.816, lng: 34.743 },
  tabora: { lat: -5.016, lng: 32.8 },
  tanga: { lat: -5.068, lng: 39.098 },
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

function estimateTransportCostPerBag(
  source: MarketPriceEntry,
  destination: MarketPriceEntry,
  distanceKm: number,
) {
  const sourceRegion = normalize(source.region);
  const destinationRegion = normalize(destination.region);
  if (sourceRegion === destinationRegion) return 3000;

  const regionPair = [sourceRegion, destinationRegion].sort().join('|');
  if (LONG_DISTANCE_REGION_PAIRS.includes(regionPair) || distanceKm >= 600) return 18000;
  if (MEDIUM_DISTANCE_REGION_PAIRS.includes(regionPair) || distanceKm >= 300) return 10000;
  return 8000;
}

function entriesByCrop(markets: MarketPriceEntry[]) {
  const grouped = new Map<string, Array<{
    market: MarketPriceEntry;
    sourcePricePerKg: number | null;
    sourcePriceType: 'farm_gate' | 'wholesale' | null;
    wholesalePricePerKg: number | null;
  }>>();

  markets.forEach((market) => {
    if (market.active === false || market.is_active === false) return;
    const cropNames: Array<[string, number | undefined]> = market.crop_name || market.crop
      ? [[market.crop_name || market.crop || '', market.price_per_kg]]
      : [...new Set([
        ...Object.keys(market.prices || {}),
        ...Object.keys(market.farmGatePrices || {}),
      ])].map((cropId): [string, number | undefined] => [cropId, market.prices?.[cropId]]);

    cropNames.forEach(([cropName]) => {
      const cropId = cropIdFor(cropName);
      if (!cropId) return;
      const wholesalePrice = Number(market.prices?.[cropId]);
      const farmGatePrice = Number(market.farmGatePrices?.[cropId]);
      const hasWholesale = Number.isFinite(wholesalePrice)
        && wholesalePrice > 0
        && market.priceTierFresh?.[`${cropId}:wholesale`] === true;
      const hasFarmGate = Number.isFinite(farmGatePrice)
        && farmGatePrice > 0
        && market.priceTierFresh?.[`${cropId}:farm_gate`] === true;
      const sourcePricePerKg = hasFarmGate
        ? farmGatePrice
        : hasWholesale
          ? wholesalePrice
          : null;
      const sourcePriceType = hasFarmGate ? 'farm_gate' : hasWholesale ? 'wholesale' : null;
      if (sourcePricePerKg === null && !hasWholesale) return;
      const entries = grouped.get(cropId) || [];
      entries.push({
        market,
        sourcePricePerKg,
        sourcePriceType,
        wholesalePricePerKg: hasWholesale ? wholesalePrice : null,
      });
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
      if (sourceEntry.sourcePricePerKg === null || sourceEntry.sourcePriceType === null) return;
      const sourcePricePerKg = sourceEntry.sourcePricePerKg;
      const sourcePriceType = sourceEntry.sourcePriceType;

      entries.forEach((destinationEntry) => {
        if (sourceEntry.market.id === destinationEntry.market.id
          || destinationEntry.wholesalePricePerKg === null
          || destinationEntry.wholesalePricePerKg <= sourcePricePerKg) return;

        const distanceKm = estimateRoadDistanceKm(sourceEntry.market, destinationEntry.market);
        const cargoWeightKg = BAGS * KILOGRAMS_PER_BAG;
        const grossSpreadPerKg = destinationEntry.wholesalePricePerKg - sourcePricePerKg;
        const transportCostPerBag = estimateTransportCostPerBag(
          sourceEntry.market,
          destinationEntry.market,
          distanceKm,
        );
        const transportCostPerKg = transportCostPerBag / KILOGRAMS_PER_BAG;
        const netProfitPerKg = grossSpreadPerKg - transportCostPerKg;
        const buyingCost = sourcePricePerKg * cargoWeightKg;
        const transportCost = transportCostPerKg * cargoWeightKg;
        const totalCapitalRequired = buyingCost + transportCost;
        const grossRevenue = destinationEntry.wholesalePricePerKg * cargoWeightKg;
        const netProfit = netProfitPerKg * cargoWeightKg;
        const roiPercentage = (netProfit / totalCapitalRequired) * 100;

        if (netProfitPerKg <= 0) return;

        const destinationSupply = supplyStatus(destinationEntry.market);
        opportunities.push({
          id: `${cropId}:${sourceEntry.market.id}->${destinationEntry.market.id}`,
          cropId,
          cropName,
          source: sourceEntry.market,
          destination: destinationEntry.market,
          sourcePricePerKg,
          sourcePriceType,
          destinationPricePerKg: destinationEntry.wholesalePricePerKg,
          grossSpreadPerKg,
          transportCostPerKg,
          transportCostPerBag,
          netProfitPerKg,
          netProfitPerBag: netProfitPerKg * KILOGRAMS_PER_BAG,
          distanceKm,
          buyingCost,
          transportCost,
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
