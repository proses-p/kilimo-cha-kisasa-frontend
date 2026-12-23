import api from '../api/axios';

type ApiPriceRow = {
  id?: string | number;
  market_key?: string | null;
  region?: string | null;
  district?: string | null;
  market?: string | null;
  market_name?: string | null;
  crop?: string | null;
  crop_name?: string | null;
  price_type?: 'wholesale' | 'farm_gate' | 'retail' | null;
  price_per_kg?: number | string | null;
  display_price_per_kg?: number | string | null;
  price_per_100kg_bag?: number | string | null;
  wholesale_price?: number | string | null;
  farm_gate_price?: number | string | null;
  retail_price?: number | string | null;
  weekly_change_percent?: number | string | null;
  weekly_change_label?: string | null;
  recorded_at?: string | null;
  recorded_at_label?: string | null;
  previous_price_per_kg?: number | string | null;
  record_source?: 'market' | 'kcp' | null;
  source_name?: string | null;
  price?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  supply?: string | null;
  supply_status?: string | null;
  source?: string | null;
  is_active?: boolean | null;
  isLive?: boolean;
  price_date?: string | null;
  updated_at?: string | null;
  currency?: string | null;
};

export type LiveMarket = {
  id: string;
  region: string;
  district: string;
  market: string;
  lat: number | null;
  lon: number | null;
  supply: string;
  prices: Record<string, number>;
  farmGatePrices: Record<string, number>;
  priceChanges: Record<string, number | null>;
  priceDates: Record<string, string | null>;
  farmGatePriceDates: Record<string, string | null>;
  priceTierFresh: Record<string, boolean>;
  trends: Record<string, number[]>;
  livePrices: Record<string, boolean>;
  priceSources: Record<string, string>;
  isLive: boolean;
};

export type MarketPriceResult = {
  markets: LiveMarket[];
  priceRecords: MarketPriceRecord[];
  source: 'live' | 'stale' | 'baseline' | 'error';
  updatedAt: string | null;
  warning?: string;
};

export type MarketPriceRecord = {
  id: string;
  marketKey: string;
  cropName: string;
  region: string;
  marketName: string;
  district: string;
  priceType: 'wholesale' | 'farm_gate' | 'retail';
  wholesalePrice: number | null;
  farmGatePrice: number | null;
  retailPrice: number | null;
  displayPricePerKg: number;
  pricePer100kgBag: number;
  previousPricePerKg: number | null;
  weeklyChangePercent: number | null;
  weeklyChangeLabel: string | null;
  recordedAt: string | null;
  recordedAtLabel: string;
  sourceName: string;
  recordSource: 'market' | 'kcp';
};

const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
const cropAliases: Record<string, string> = {
  maize: 'maize',
  'maize-white': 'maize',
  corn: 'maize',
  mahindi: 'maize',
  rice: 'rice',
  paddy: 'rice',
  mpunga: 'rice',
  mchele: 'rice',
  beans: 'beans',
  bean: 'beans',
  'beans-dry': 'beans',
  'beans-green': 'beans',
  'beans-spotted': 'beans',
  maharage: 'beans',
  sunflower: 'sunflower',
  alizeti: 'sunflower',
  sorghum: 'sorghum',
  mtama: 'sorghum',
  'millet-bulrush': 'millet-bulrush',
  uwele: 'millet-bulrush',
  'millet-finger': 'millet-finger',
  wimbi: 'millet-finger',
  'potatoes-irish': 'potatoes-irish',
  'viazi mviringo': 'potatoes-irish',
  'viazi-mviringo': 'potatoes-irish',
};

const normalize = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

function rowDate(row: ApiPriceRow) {
  return row.updated_at || row.recorded_at || row.price_date || null;
}

function observationDate(row: ApiPriceRow) {
  return row.recorded_at || row.price_date || row.updated_at || null;
}

function isBaselineRow(row: ApiPriceRow) {
  return (row.source_name || row.source) === 'regional-baseline-estimate';
}

function isLiveSource(row: ApiPriceRow) {
  return (row.source_name || row.source) === 'HDX / WFP Tanzania Live'
    && !isStale(observationDate(row));
}

function resultSource(rows: ApiPriceRow[]): MarketPriceResult['source'] {
  if (rows.some((row) => row.is_active !== false && isBaselineRow(row))) return 'baseline';
  return rows.some((row) => row.is_active !== false && isLiveSource(row))
    ? 'live'
    : 'stale';
}

function cropKeyFor(value: string) {
  const normalized = normalize(value);
  return cropAliases[normalized] || normalized.replace(/\s+/g, '-');
}

function mapMarketRows(rows: ApiPriceRow[]): { markets: LiveMarket[]; priceRecords: MarketPriceRecord[] } {
  const grouped = new Map<string, LiveMarket>();
  const priceRecords = rows.flatMap((row) => {
    if (row.is_active === false) return [];
    const region = row.region?.trim() || '';
    const market = (row.market || row.market_name || row.district || '').trim();
    const cropKey = cropKeyFor(row.crop_name || row.crop || '');
    const priceType = row.price_type || 'wholesale';
    const displayPrice = Number(
      row.display_price_per_kg
        ?? row.wholesale_price
        ?? row.farm_gate_price
        ?? row.retail_price
        ?? row.price_per_kg
        ?? row.price
    );
    if (!region || !cropKey || !Number.isFinite(displayPrice) || displayPrice <= 0) return [];

    return [{
      id: String(row.id || `${row.market_key || region}:${cropKey}:${priceType}:${observationDate(row) || ''}`),
      marketKey: String(row.market_key || `${normalize(region)}-${normalize(market)}`.replace(/\s+/g, '-')),
      cropName: row.crop_name || row.crop || '',
      region,
      marketName: market || region,
      district: row.district || '',
      priceType,
      wholesalePrice: row.wholesale_price == null ? null : Number(row.wholesale_price),
      farmGatePrice: row.farm_gate_price == null ? null : Number(row.farm_gate_price),
      retailPrice: row.retail_price == null ? null : Number(row.retail_price),
      displayPricePerKg: displayPrice,
      pricePer100kgBag: Number(row.price_per_100kg_bag) || displayPrice * 100,
      previousPricePerKg: row.previous_price_per_kg == null ? null : Number(row.previous_price_per_kg),
      weeklyChangePercent: row.weekly_change_percent == null ? null : Number(row.weekly_change_percent),
      weeklyChangeLabel: row.weekly_change_label || null,
      recordedAt: row.recorded_at || row.price_date || null,
      recordedAtLabel: row.recorded_at_label || row.recorded_at || row.price_date || 'Tarehe haijapatikana',
      sourceName: row.source_name || row.source || 'Chanzo hakijatajwa',
      recordSource: row.record_source || 'market',
    } satisfies MarketPriceRecord];
  });

  priceRecords.filter((record) => ['wholesale', 'farm_gate'].includes(record.priceType)).forEach((record) => {
    const cropKey = cropKeyFor(record.cropName);
    const marketId = record.marketKey;
    const market = grouped.get(marketId) || {
      id: marketId,
      region: record.region,
      district: record.district,
      market: record.marketName,
      lat: null,
      lon: null,
      supply: 'Wastani',
      prices: {},
      farmGatePrices: {},
      priceChanges: {},
      priceDates: {},
      farmGatePriceDates: {},
      priceTierFresh: {},
      trends: {},
      livePrices: {},
      priceSources: {},
      isLive: false,
    };
    market.priceTierFresh[`${cropKey}:${record.priceType}`] = record.recordSource === 'kcp'
      || record.sourceName === 'regional-baseline-estimate'
      || (record.sourceName === 'HDX / WFP Tanzania Live' && !isStale(record.recordedAt));
    if (record.priceType === 'wholesale') {
      market.prices[cropKey] = record.displayPricePerKg;
      market.priceChanges[cropKey] = record.weeklyChangePercent
        ?? (record.previousPricePerKg && record.previousPricePerKg > 0
          ? ((record.displayPricePerKg - record.previousPricePerKg) / record.previousPricePerKg) * 100
          : null);
      market.priceDates[cropKey] = record.recordedAt;
      market.trends[cropKey] = record.previousPricePerKg && record.previousPricePerKg > 0
        ? [record.previousPricePerKg, record.displayPricePerKg]
        : [record.displayPricePerKg];
      market.livePrices[cropKey] = record.sourceName === 'HDX / WFP Tanzania Live'
        && !isStale(record.recordedAt);
      market.priceSources[cropKey] = record.sourceName;
      market.isLive ||= market.livePrices[cropKey];
    } else {
      market.farmGatePrices[cropKey] = record.displayPricePerKg;
      market.farmGatePriceDates[cropKey] = record.recordedAt;
    }
    grouped.set(marketId, market);
  });

  return { markets: [...grouped.values()], priceRecords };
}

async function fetchRows(): Promise<ApiPriceRow[]> {
  const response = await api.get('/market-prices');
  if (response.data?.success === false) {
    throw new Error(response.data.message || 'Imeshindikana kusoma bei za masoko.');
  }
  const rows = response.data?.data;
  if (!Array.isArray(rows)) throw new Error('Muundo wa majibu ya bei za masoko si sahihi.');
  return rows as ApiPriceRow[];
}

function newestTimestamp(rows: ApiPriceRow[]) {
  const dates = rows.map(rowDate).filter((value): value is string => Boolean(value));
  if (!dates.length) return null;
  const newest = dates.sort().at(-1) || null;
  return newest && Number.isFinite(Date.parse(newest)) ? newest : null;
}

function isStale(timestamp: string | null) {
  return !timestamp || Date.now() - Date.parse(timestamp) > STALE_AFTER_MS;
}

let syncInFlight: Promise<void> | null = null;

function triggerExternalSync(): Promise<void> {
  if (!syncInFlight) {
    syncInFlight = api.post('/market-prices/sync')
      .then((response) => {
        if (response.data?.success === false) {
          throw new Error(response.data.message || 'External market-price sync failed.');
        }
      })
      .finally(() => {
        syncInFlight = null;
      });
  }

  return syncInFlight;
}

export async function fetchMarketPrices(): Promise<MarketPriceResult> {
  let firstRows: ApiPriceRow[] = [];
  let syncWarning: string | undefined;

  try {
    firstRows = await fetchRows();
    const firstUpdatedAt = newestTimestamp(firstRows);
    if (firstRows.length === 0 || isStale(firstUpdatedAt)) {
      try {
        await triggerExternalSync();
      } catch (error) {
        syncWarning = error instanceof Error ? error.message : 'External market-price sync failed.';
      }

      const refreshedRows = await fetchRows();
      const updatedAt = newestTimestamp(refreshedRows);
      const mapped = mapMarketRows(refreshedRows);
      const source = resultSource(refreshedRows);
      if (refreshedRows.length && source !== 'stale') {
        return {
          ...mapped,
          source,
          updatedAt,
          warning: source === 'baseline' ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.' : undefined,
        };
      }
      if (mapped.markets.length || mapped.priceRecords.length) {
        return {
          ...mapped,
          source,
          updatedAt,
          warning: source === 'baseline'
            ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.'
            : syncWarning || 'Bei zilizopo zimeripotiwa zaidi ya saa 24 zilizopita.',
        };
      }
      throw new Error(syncWarning || 'Hakuna bei za soko zilizopatikana baada ya kusasisha.');
    }

    const mapped = mapMarketRows(firstRows);
    if (!mapped.priceRecords.length) throw new Error('Hakuna bei hai zinazopatikana kwa sasa.');
    const source = resultSource(firstRows);
    return {
      ...mapped,
      source,
      updatedAt: firstUpdatedAt,
      warning: source === 'baseline' ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.' : undefined,
    };
  } catch (error) {
    console.error('Unable to load market prices from the Laravel API.', error);
    return {
      markets: [],
      priceRecords: [],
      source: 'error',
      updatedAt: newestTimestamp(firstRows),
      warning: error instanceof Error ? error.message : 'Unable to load live market prices.',
    };
  }
}

export async function fetchPriceHistory(record: MarketPriceRecord): Promise<MarketPriceRecord[]> {
  const response = await api.get('/market-prices/history', {
    params: {
      crop_name: record.cropName,
      region: record.region,
      market_key: record.marketKey,
      record_source: record.recordSource,
      price_type: record.priceType,
    },
  });
  if (response.data?.success === false) {
    throw new Error(response.data.message || 'Imeshindikana kupakia historia ya bei.');
  }
  const rows = response.data?.data;
  if (!Array.isArray(rows)) throw new Error('Muundo wa historia ya bei si sahihi.');
  return mapMarketRows(rows as ApiPriceRow[]).priceRecords
    .filter((item) => item.priceType === record.priceType)
    .sort((left, right) => (right.recordedAt || '').localeCompare(left.recordedAt || ''));
}
