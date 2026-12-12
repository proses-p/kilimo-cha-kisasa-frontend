import api from '../api/axios';
import supabase from './supabaseClient';

type SupabasePriceRow = {
  id?: string | number;
  market_key?: string | null;
  region?: string | null;
  district?: string | null;
  market?: string | null;
  market_name?: string | null;
  crop?: string | null;
  crop_name?: string | null;
  price_per_kg?: number | string | null;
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
  priceChanges: Record<string, number | null>;
  priceDates: Record<string, string | null>;
  trends: Record<string, number[]>;
  livePrices: Record<string, boolean>;
  priceSources: Record<string, string>;
  isLive: boolean;
};

export type MarketPriceResult = {
  markets: LiveMarket[];
  source: 'live' | 'stale' | 'baseline' | 'error';
  updatedAt: string | null;
  warning?: string;
};

const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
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

function rowDate(row: SupabasePriceRow) {
  return row.updated_at || row.price_date || null;
}

function observationDate(row: SupabasePriceRow) {
  return row.price_date || row.updated_at || null;
}

function isBaselineRow(row: SupabasePriceRow) {
  return row.source === 'regional-baseline-estimate';
}

function isLiveSource(row: SupabasePriceRow) {
  return row.source === 'HDX / WFP Tanzania Live';
}

function resultSource(rows: SupabasePriceRow[], timestamp: string | null): MarketPriceResult['source'] {
  if (rows.some((row) => row.is_active !== false && isBaselineRow(row))) return 'baseline';
  return rows.some((row) => row.is_active !== false && isLiveSource(row)) && !isStale(timestamp)
    ? 'live'
    : 'stale';
}

function cropKeyFor(value: string) {
  const normalized = normalize(value);
  return cropAliases[normalized] || normalized.replace(/\s+/g, '-');
}

function mapMarketRows(rows: SupabasePriceRow[]): LiveMarket[] {
  const grouped = new Map<string, LiveMarket>();
  const latestRows = new Map<string, SupabasePriceRow[]>();

  rows.forEach((row) => {
    if (row.is_active === false) return;
    const region = row.region?.trim() || '';
    const market = (row.market || row.market_name || row.district || '').trim();
    const cropKey = cropKeyFor(row.crop_name || row.crop || '');
    const price = Number(row.price_per_kg ?? row.price);
    if (!region || !market || !cropKey || !Number.isFinite(price) || price <= 0) return;

    const marketId = String(row.market_key || `${normalize(region)}-${normalize(market)}`.replace(/\s+/g, '-'));
    const group = grouped.get(marketId) || {
      id: marketId,
      region,
      district: row.district || '',
      market,
      lat: row.lat != null || row.latitude != null ? Number(row.lat ?? row.latitude) : null,
      lon: row.lng != null || row.longitude != null ? Number(row.lng ?? row.longitude) : null,
      supply: row.supply_status || row.supply || 'Wastani',
      prices: {},
      priceChanges: {},
      priceDates: {},
      trends: {},
      livePrices: {},
      priceSources: {},
      isLive: false,
    };

    const seriesKey = `${marketId}:${cropKey}`;
    latestRows.set(seriesKey, [...(latestRows.get(seriesKey) || []), row]);
    grouped.set(marketId, group);
  });

  latestRows.forEach((series, seriesKey) => {
    const separator = seriesKey.lastIndexOf(':');
    const marketId = seriesKey.slice(0, separator);
    const cropKey = seriesKey.slice(separator + 1);
    const ordered = series.sort((left, right) => {
      const leftDate = observationDate(left) || '';
      const rightDate = observationDate(right) || '';
      return leftDate.localeCompare(rightDate);
    });
    const current = ordered.at(-1);
    const previous = ordered.length > 1 ? ordered.at(-2) : null;
    if (!current) return;
    const market = grouped.get(marketId);
    if (!market) return;

    const price = Number(current.price_per_kg ?? current.price);
    market.prices[cropKey] = price;
    market.priceChanges[cropKey] = previous
      ? ((price - Number(previous.price_per_kg ?? previous.price)) / Number(previous.price_per_kg ?? previous.price)) * 100
      : null;
    market.priceDates[cropKey] = observationDate(current);
    market.trends[cropKey] = ordered.slice(-14).map((row) => Number(row.price_per_kg ?? row.price));
    market.livePrices[cropKey] = isLiveSource(current);
    market.priceSources[cropKey] = current.source || '';
    market.isLive ||= isLiveSource(current);
  });

  return [...grouped.values()];
}

async function fetchRows() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const pageSize = 1000;
  const rows: SupabasePriceRow[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('market_prices')
      .select('*')
      .order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Unable to read Supabase market_prices: ${error.message}`);

    const page = (data || []) as SupabasePriceRow[];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

function newestTimestamp(rows: SupabasePriceRow[]) {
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
  let firstRows: SupabasePriceRow[] = [];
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
      const markets = mapMarketRows(refreshedRows);
      const source = resultSource(refreshedRows, updatedAt);
      if (refreshedRows.length && source !== 'stale') {
        return {
          markets,
          source,
          updatedAt,
          warning: source === 'baseline' ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.' : undefined,
        };
      }
      if (markets.length) {
        return {
          markets,
          source,
          updatedAt,
          warning: source === 'baseline'
            ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.'
            : syncWarning || 'Prices in Supabase are older than 24 hours.',
        };
      }
      throw new Error(syncWarning || 'No market prices are available in Supabase after sync.');
    }

    const markets = mapMarketRows(firstRows);
    if (!markets.length) throw new Error('Supabase market_prices contains no active supported market price rows.');
    const source = resultSource(firstRows, firstUpdatedAt);
    return {
      markets,
      source,
      updatedAt: firstUpdatedAt,
      warning: source === 'baseline' ? 'Bei hizi ni makadirio ya msingi; thibitisha bei halisi sokoni.' : undefined,
    };
  } catch (error) {
    console.error('Unable to load market prices from Supabase.', error);
    return {
      markets: [],
      source: 'error',
      updatedAt: newestTimestamp(firstRows),
      warning: error instanceof Error ? error.message : 'Unable to load live market prices.',
    };
  }
}
