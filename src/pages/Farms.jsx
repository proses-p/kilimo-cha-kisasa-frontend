import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowUpRight, Check, ChevronRight, Cloud, CloudRain,
    Droplets, Edit3, Leaf, MapPin, Plus, Sprout, Sun, Trash2, Wind, X,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../api/axios';
import { fetchMarketPrices } from '../services/marketPriceService';

const TANZANIA_REGIONS = [
    { match: 'arusha', latitude: -3.3869, longitude: 36.683 },
    { match: 'dar es salaam', latitude: -6.7924, longitude: 39.2083 },
    { match: 'dodoma', latitude: -6.163, longitude: 35.7516 },
    { match: 'kilimanjaro', latitude: -3.3431, longitude: 37.3404 },
    { match: 'morogoro', latitude: -6.8235, longitude: 37.6612 },
    { match: 'mwanza', latitude: -2.5164, longitude: 32.9175 },
    { match: 'mbeya', latitude: -8.9094, longitude: 33.4608 },
    { match: 'iringa', latitude: -7.7700, longitude: 35.6900 },
    { match: 'tanga', latitude: -5.0689, longitude: 39.0988 },
    { match: 'tabora', latitude: -5.0162, longitude: 32.8266 },
    { match: 'singida', latitude: -4.8163, longitude: 34.7436 },
    { match: 'songea', latitude: -10.6833, longitude: 35.6500 },
    { match: 'pwani', latitude: -6.7667, longitude: 38.9167 },
];

const CROP_PROFILES = [
    { match: ['maize', 'corn', 'mahindi'], seedKg: 8, fertilizerBags: 2, yieldBags: 6, seedPrice: 3500, baselinePrice: 900 },
    { match: ['rice', 'mpunga'], seedKg: 20, fertilizerBags: 2.5, yieldBags: 10, seedPrice: 2500, baselinePrice: 1600 },
    { match: ['beans', 'bean', 'maharage'], seedKg: 25, fertilizerBags: 0.6, yieldBags: 4, seedPrice: 4000, baselinePrice: 2200 },
    { match: ['sorghum', 'mtama'], seedKg: 4, fertilizerBags: 1, yieldBags: 4, seedPrice: 4500, baselinePrice: 1000 },
    { match: ['millet', 'ulezi'], seedKg: 3, fertilizerBags: 0.6, yieldBags: 3, seedPrice: 5000, baselinePrice: 1300 },
    { match: ['wheat', 'ngano'], seedKg: 30, fertilizerBags: 2, yieldBags: 8, seedPrice: 3000, baselinePrice: 1500 },
    { match: ['sunflower', 'alizeti'], seedKg: 3, fertilizerBags: 1, yieldBags: 4, seedPrice: 6000, baselinePrice: 1800 },
    { match: ['potato', 'potatoes', 'viazi'], seedKg: 600, fertilizerBags: 3, yieldBags: 50, seedPrice: 800, baselinePrice: 1000 },
];

const REGION_FALLBACK = { latitude: -6.0, longitude: 35.0 };
const ACRE_SQUARE_METERS = 4046.8564224;

const normalize = value => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function getFarmCoordinates(farm) {
    const latitude = Number(farm?.latitude);
    const longitude = Number(farm?.longitude);
    const hasCoordinates = farm?.latitude != null && farm?.longitude != null
        && String(farm.latitude).trim() !== '' && String(farm.longitude).trim() !== '';
    if (hasCoordinates && Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
        return { latitude, longitude, isExact: true };
    }

    const location = normalize(farm?.location);
    const region = TANZANIA_REGIONS.find(item => location.includes(item.match));
    return { ...(region || REGION_FALLBACK), isExact: false };
}

function getFarmCrop(farm) {
    const crops = farm?.crops || [];
    const currentCrop = crops.find(crop => ['planted', 'growing'].includes(crop.status)) || crops[0];
    return farm?.crop_name || currentCrop?.crop_name || '';
}

function getCropProfile(cropName) {
    const crop = normalize(cropName);
    return CROP_PROFILES.find(profile => profile.match.some(alias => crop.includes(alias))) || null;
}

function marketPriceForCrop(cropName, location, marketResult) {
    if (!cropName || !marketResult?.markets?.length) return null;
    const normalizedCrop = normalize(cropName);
    const profile = getCropProfile(cropName);
    const aliases = new Set([normalizedCrop, ...(profile?.match || []).map(normalize)]);
    const entries = marketResult.markets.flatMap(market => Object.entries(market.prices || {})
        .filter(([key, price]) => price > 0
            && market.priceSources?.[key] !== 'regional-baseline-estimate'
            && [...aliases].some(alias => alias === key || alias.includes(key) || key.includes(alias)))
        .map(([key, price]) => ({
            price,
            live: marketResult.source === 'live' && market.livePrices?.[key] === true,
            region: normalize(market.region),
            key,
        })));
    if (!entries.length) return null;
    const normalizedLocation = normalize(location);
    const sameRegion = entries.filter(entry => entry.region && normalizedLocation.includes(entry.region));
    const selected = sameRegion.length ? sameRegion : entries;
    const prices = selected.map(entry => entry.price).sort((a, b) => a - b);
    return {
        price: prices[Math.floor(prices.length / 2)],
        live: selected.some(entry => entry.live),
    };
}

function estimateFarm(farm, marketResult) {
    const cropName = getFarmCrop(farm);
    const profile = getCropProfile(cropName);
    const acres = Number(farm.size_acres) || 0;
    if (!profile || acres <= 0) return { cropName, acres, profile: null };

    const seedKg = profile.seedKg * acres;
    const fertilizerBags = profile.fertilizerBags * acres;
    const price = marketPriceForCrop(cropName, farm.location, marketResult);
    const pricePerKg = price?.price || profile.baselinePrice;
    const seedCost = seedKg * profile.seedPrice;
    const fertilizerCost = fertilizerBags * 75000;
    const fieldCost = acres * 180000;
    const productionCost = seedCost + fertilizerCost + fieldCost;
    const harvestBags = profile.yieldBags * acres;
    const revenue = harvestBags * 100 * pricePerKg;
    const netProfit = revenue - productionCost;

    return {
        cropName,
        acres,
        profile,
        seedKg,
        dapNpkBags: fertilizerBags / 2,
        ureaCanBags: fertilizerBags / 2,
        fertilizerBags,
        productionCost,
        harvestBags,
        pricePerKg,
        priceIsLive: price?.live === true,
        priceLabel: price?.live ? 'Bei hai ya Supabase' : price ? 'Bei ya soko iliyosasishwa awali' : 'Bei ya wastani',
        netProfit,
        roi: productionCost > 0 ? (netProfit / productionCost) * 100 : 0,
    };
}

function money(value) {
    return `${Math.round(value || 0).toLocaleString('sw-TZ')} TZS`;
}

function projectCoordinate(latitude, longitude, zoom) {
    const worldSize = 256 * (2 ** zoom);
    const safeLatitude = Math.max(-85.05112878, Math.min(85.05112878, latitude));
    const sin = Math.sin((safeLatitude * Math.PI) / 180);
    return {
        x: ((longitude + 180) / 360) * worldSize,
        y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * worldSize,
    };
}

function unprojectCoordinate(x, y, zoom) {
    const worldSize = 256 * (2 ** zoom);
    const longitude = (x / worldSize) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * y) / worldSize;
    const latitude = (180 / Math.PI) * Math.atan(Math.sinh(n));
    return {
        latitude: Math.max(-85.05112878, Math.min(85.05112878, latitude)),
        longitude: Math.max(-180, Math.min(180, longitude)),
    };
}

function FarmMap({ farm, weather, coordinates }) {
    const mapRef = useRef(null);
    const dragRef = useRef(null);
    const [viewport, setViewport] = useState({ width: 720, height: 360 });
    const [center, setCenter] = useState({ latitude: coordinates.latitude, longitude: coordinates.longitude });
    const [zoom, setZoom] = useState(17);

    useEffect(() => {
        const element = mapRef.current;
        if (!element) return undefined;
        const updateSize = () => {
            const rect = element.getBoundingClientRect();
            if (rect.width && rect.height) setViewport({ width: rect.width, height: rect.height });
        };
        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const centerWorld = projectCoordinate(center.latitude, center.longitude, zoom);
    const tileCount = 2 ** zoom;
    const columns = Math.ceil(viewport.width / 256) + 2;
    const rows = Math.ceil(viewport.height / 256) + 2;
    const startX = Math.floor(centerWorld.x / 256) - Math.ceil(columns / 2);
    const startY = Math.floor(centerWorld.y / 256) - Math.ceil(rows / 2);
    const tiles = [];

    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            const tileX = startX + column;
            const tileY = startY + row;
            if (tileY < 0 || tileY >= tileCount) continue;
            const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
            tiles.push({
                key: `${zoom}/${tileX}/${tileY}`,
                src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
                left: tileX * 256 - centerWorld.x + viewport.width / 2,
                top: tileY * 256 - centerWorld.y + viewport.height / 2,
            });
        }
    }

    const sideMeters = Math.sqrt((Number(farm?.size_acres) || 0) * ACRE_SQUARE_METERS);
    const halfLatitude = sideMeters / (2 * 111320);
    const halfLongitude = sideLatitudeLongitude(sideMeters, coordinates.latitude);
    const corners = [
        [coordinates.latitude + halfLatitude, coordinates.longitude - halfLongitude],
        [coordinates.latitude + halfLatitude, coordinates.longitude + halfLongitude],
        [coordinates.latitude - halfLatitude, coordinates.longitude + halfLongitude],
        [coordinates.latitude - halfLatitude, coordinates.longitude - halfLongitude],
    ].map(([latitude, longitude]) => {
        const point = projectCoordinate(latitude, longitude, zoom);
        return `${point.x - centerWorld.x + viewport.width / 2},${point.y - centerWorld.y + viewport.height / 2}`;
    }).join(' ');
    const weatherKind = weatherKindFor(weather);
    const squareClipId = `farm-square-${String(farm?.id || 'selected').replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const squarePoints = corners.split(' ');
    const xValues = squarePoints.map(point => Number(point.split(',')[0]));
    const yValues = squarePoints.map(point => Number(point.split(',')[1]));
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const minY = Math.min(...yValues);
    const maxY = Math.max(...yValues);

    const handlePointerDown = event => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { pointerX: event.clientX, pointerY: event.clientY, world: centerWorld };
    };
    const handlePointerMove = event => {
        if (!dragRef.current) return;
        const { pointerX, pointerY, world } = dragRef.current;
        setCenter(unprojectCoordinate(
            world.x - (event.clientX - pointerX),
            world.y - (event.clientY - pointerY),
            zoom
        ));
    };

    return <div
        ref={mapRef}
        className="farms-map-canvas"
        role="application"
        aria-label={`Ramani ya ${farm?.name || 'shamba'}. Buruta ili kusogeza na tumia gurudumu kubadili zoom.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        onWheel={event => {
            event.preventDefault();
            setZoom(value => Math.max(12, Math.min(19, value + (event.deltaY < 0 ? 1 : -1))));
        }}
    >
        {tiles.map(tile => <img
            key={tile.key}
            className="farms-map-tile"
            src={tile.src}
            alt=""
            draggable="false"
            style={{ left: tile.left, top: tile.top }}
        />)}
        <svg className="farms-map-overlay" width={viewport.width} height={viewport.height} aria-hidden="true">
            <defs><clipPath id={squareClipId}><polygon points={corners} /></clipPath></defs>
            <polygon points={corners} fill="#10b981" fillOpacity=".34" stroke="#059669" strokeWidth="3" />
            <g clipPath={`url(#${squareClipId})`}>
                {weatherKind === 'rain' && <>
                    <rect x={minX} y={minY} width={Math.max(1, maxX - minX)} height={Math.max(1, maxY - minY)} fill="#2563eb" fillOpacity=".14" />
                    <g className="farms-rain-streaks" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round">
                        {Array.from({ length: 14 }, (_, index) => {
                            const x = minX + ((maxX - minX) * index) / 14;
                            return <path key={index} d={`M ${x} ${minY - 15} l -5 16`} />;
                        })}
                    </g>
                </>}
                {weatherKind === 'sun' && <>
                    <rect x={minX} y={minY} width={Math.max(1, maxX - minX)} height={Math.max(1, maxY - minY)} fill="#fbbf24" fillOpacity=".12" />
                    <circle className="farms-sun-glow" cx={(minX + maxX) / 2} cy={(minY + maxY) / 2} r={Math.max(12, (maxX - minX) / 2)} fill="#fde68a" fillOpacity=".35" />
                </>}
                {weatherKind === 'cloud' && <>
                    <rect x={minX} y={minY} width={Math.max(1, maxX - minX)} height={Math.max(1, maxY - minY)} fill="#64748b" fillOpacity=".18" />
                    <ellipse className="farms-cloud-shadow" cx={(minX + maxX) / 2} cy={(minY + maxY) / 2} rx={Math.max(12, (maxX - minX) / 2)} ry={Math.max(8, (maxY - minY) / 3)} fill="#f8fafc" fillOpacity=".32" />
                </>}
            </g>
            <circle cx={viewport.width / 2} cy={viewport.height / 2} r="5" fill="#fff" stroke="#166534" strokeWidth="2" />
            <g transform={`translate(${Math.max(8, Math.min(viewport.width - 255, (minX + maxX) / 2 - 122))}, ${Math.max(12, minY - 36)})`}>
                <rect width="244" height="27" rx="8" fill="#fff" fillOpacity=".96" />
                <text x="122" y="18" textAnchor="middle" fill="#14532d" fontSize="11" fontWeight="700">
                    {(getFarmCrop(farm) || farm?.name || 'Shamba')} • Eka {Number(farm?.size_acres || 0).toLocaleString('sw-TZ')}
                </text>
            </g>
        </svg>
        <div className="farms-map-controls">
            <button type="button" aria-label="Zoom in" onPointerDown={event => event.stopPropagation()} onClick={() => setZoom(value => Math.min(19, value + 1))}>+</button>
            <button type="button" aria-label="Zoom out" onPointerDown={event => event.stopPropagation()} onClick={() => setZoom(value => Math.max(12, value - 1))}>−</button>
        </div>
        <div className="farms-map-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
    </div>;
}

function sideLatitudeLongitude(sideMeters, latitude) {
    return sideMeters / (2 * 111320 * Math.max(0.15, Math.cos((latitude * Math.PI) / 180)));
}

function hasMeasurablePrecipitation(weather) {
    return Number(weather?.rain ?? 0) > 0
        || Number(weather?.showers ?? 0) > 0
        || Number(weather?.precipitation ?? 0) > 0;
}

function isCloudyWeather(weather) {
    const cloudyOrNearbyRainCodes = [2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
    return Number(weather?.cloud_cover ?? 0) >= 60 || cloudyOrNearbyRainCodes.includes(Number(weather?.weather_code));
}

function weatherKindFor(weather) {
    if (hasMeasurablePrecipitation(weather)) return 'rain';
    return isCloudyWeather(weather) ? 'cloud' : 'sun';
}

function weatherLabelFor(weather) {
    const kind = weatherKindFor(weather);
    if (kind === 'rain') return 'Mvua inanyesha';
    if (kind === 'cloud') return 'Mawingu Mazito / Uwezekano wa Mvua';
    return 'Jua / Anga Safi';
}

function weatherAdvice(weather) {
    if (hasMeasurablePrecipitation(weather)) return 'Mvua inapimika sasa: hakikisha mifereji inapitisha maji na epuka kunyunyizia dawa wakati wa mvua.';
    if (isCloudyWeather(weather)) return 'Mawingu ni mazito au kuna uwezekano wa mvua: kagua unyevu wa udongo na fuatilia mvua kabla ya kumwagilia.';
    if (weather.temperature_2m >= 32) {
        return 'Joto ni kubwa: mwagilia asubuhi au jioni, hifadhi unyevu kwa matandazo, na chunguza dalili za kunyauka.';
    }
    return 'Hali ni tulivu: endelea kukagua shamba na panga umwagiliaji kulingana na unyevu halisi wa udongo.';
}

const pageStyles = `
.farms-page{min-height:100vh;background:#f7f9f6;color:#19332a;font-family:'DM Sans',sans-serif}
.farms-nav{height:68px;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(18px,5vw,70px);background:#fff;border-bottom:1px solid #e7ece7}
.farms-brand{display:flex;align-items:center;gap:10px;color:#19332a;font:800 16px 'Manrope',sans-serif}
.farms-brand-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:#28734f;color:#fff}
.farms-nav-right{display:flex;align-items:center;gap:12px}
.farms-user{color:#718078;font-size:12px}
.farms-nav button{min-height:34px;padding:0 12px;border:1px solid #e1e9e2;border-radius:8px;background:#fff;color:#28734f;font:700 11px 'DM Sans',sans-serif;cursor:pointer}
.farms-nav button:hover{background:#f1f7f1}
.farms-main{max-width:1320px;margin:0 auto;padding:28px clamp(16px,4vw,48px) 60px}
.farms-hero{position:relative;display:flex;min-height:278px;align-items:center;overflow:hidden;border-radius:20px;background:#234b32;margin-bottom:20px;color:#fff}
.farms-hero-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 55%;opacity:.64}
.farms-hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,51,29,.94) 0%,rgba(18,65,36,.78) 48%,rgba(20,54,31,.18) 100%)}
.farms-hero-copy{position:relative;z-index:1;max-width:650px;padding:34px clamp(24px,5vw,56px)}
.farms-eyebrow{display:flex;align-items:center;gap:7px;margin:0 0 11px;color:#c5e7cc;font-size:10px;font-weight:800;letter-spacing:1.6px}
.farms-hero h1{margin:0;color:#fff;font:800 clamp(27px,4vw,40px)/1.08 'Manrope',sans-serif;letter-spacing:-1.6px}
.farms-hero-copy>p{max-width:465px;margin:12px 0 21px;color:#e3f0e5;font-size:13px;line-height:1.6}
.farms-primary{display:inline-flex;min-height:42px;align-items:center;justify-content:center;gap:8px;padding:0 16px;border:0;border-radius:9px;background:#10b981;color:#fff;font:750 12px 'DM Sans',sans-serif;cursor:pointer;box-shadow:0 7px 18px #052d1a42}
.farms-primary:hover{background:#059669;transform:translateY(-1px)}
.farms-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:0 0 25px}
.farms-stat{display:flex;min-width:0;align-items:center;gap:13px;padding:16px;border:1px solid #e7ece7;border-radius:13px;background:#fff;box-shadow:0 5px 16px #213b2a05}
.farms-stat-icon{display:grid;place-items:center;width:39px;height:39px;flex:0 0 auto;border-radius:12px;background:#e8f4eb;color:#28734f}
.farms-stat small,.farms-stat strong{display:block}
.farms-stat small{margin-bottom:4px;color:#87958c;font-size:10px}
.farms-stat strong{overflow:hidden;color:#19332a;font:800 19px 'Manrope',sans-serif;text-overflow:ellipsis;white-space:nowrap}
.farms-section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:15px;margin:26px 0 13px}
.farms-section-heading p{margin:0 0 5px;color:#91a096;font-size:9px;font-weight:800;letter-spacing:1.4px}
.farms-section-heading h2{margin:0;color:#19332a;font:800 21px 'Manrope',sans-serif;letter-spacing:-.5px}
.farms-section-heading>span{color:#8b9990;font-size:11px}
.farms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:14px}
.farms-card{min-width:0;overflow:hidden;border:1px solid #e5ebe5;border-radius:16px;background:#fff;box-shadow:0 7px 20px #213b2a06;transition:transform .18s,border-color .18s,box-shadow .18s}
.farms-card:hover{transform:translateY(-2px);box-shadow:0 12px 25px #213b2a10}
.farms-card.selected{border-color:#10b981;box-shadow:0 0 0 2px #10b98124,0 9px 22px #213b2a08}
.farms-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:17px 17px 0}
.farms-card-title{display:flex;min-width:0;align-items:center;gap:11px}
.farms-card-icon{display:grid;width:42px;height:42px;flex:0 0 auto;place-items:center;border-radius:12px;background:#e9f5eb;color:#28734f}
.farms-card-title h3{overflow:hidden;margin:0 0 4px;color:#19332a;font:750 15px 'Manrope',sans-serif;text-overflow:ellipsis;white-space:nowrap}
.farms-card-title p{display:flex;align-items:center;gap:4px;margin:0;color:#87958c;font-size:10px}
.farms-card-actions{display:flex;gap:4px}
.farms-card-actions button{display:grid;width:30px;height:30px;place-items:center;border:0;border-radius:8px;background:#f5f8f5;color:#6b7b70;cursor:pointer}
.farms-card-actions button:hover{background:#e8f4eb;color:#28734f}
.farms-card-actions button:last-child:hover{background:#fff0ef;color:#b42318}
.farms-card-tags{display:flex;flex-wrap:wrap;gap:6px;padding:12px 17px}
.farms-tag{padding:5px 8px;border-radius:99px;background:#f1f7f1;color:#4f795a;font-size:9px;font-weight:700}
.farms-tag.live{background:#e8f8ef;color:#07834f}
.farms-card-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 17px 14px}
.farms-card-stat{padding:10px;border-radius:10px;background:#f8faf8}
.farms-card-stat span,.farms-card-stat strong{display:block}
.farms-card-stat span{margin-bottom:4px;color:#8a9890;font-size:9px}
.farms-card-stat strong{color:#234133;font:750 13px 'Manrope',sans-serif}
.farms-inputs{margin:0 17px 13px;padding:11px;border:1px solid #eaf0ea;border-radius:10px}
.farms-inputs h4{display:flex;align-items:center;gap:6px;margin:0 0 8px;color:#355b41;font-size:10px}
.farms-inputs p{margin:4px 0;color:#7a8980;font-size:10px;line-height:1.45}
.farms-economics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:0 17px 15px}
.farms-economic{padding:9px;border-radius:9px;background:#f6faf6}
.farms-economic span,.farms-economic strong{display:block}
.farms-economic span{margin-bottom:4px;color:#8a9890;font-size:9px}
.farms-economic strong{color:#284333;font-size:11px}
.farms-economic.profit.positive strong{color:#07834f}
.farms-economic.profit.negative strong{color:#bd4a3c}
.farms-card-select{display:flex;width:100%;align-items:center;justify-content:space-between;padding:11px 17px;border:0;border-top:1px solid #eef2ee;background:#fff;color:#28734f;text-align:left;font:700 10px 'DM Sans',sans-serif;cursor:pointer}
.farms-card-select:hover{background:#f7fbf7}
.farms-alert,.farms-empty,.farms-loading{padding:18px;border:1px solid #e7ece7;border-radius:12px;background:#fff;color:#718078;font-size:12px}
.farms-alert{border-color:#f2cbc6;background:#fff7f6;color:#a33e34}
.farms-empty{text-align:center;padding:35px 20px}
.farms-empty-icon{display:grid;width:48px;height:48px;place-items:center;margin:0 auto 10px;border-radius:15px;background:#e8f4eb;color:#28734f}
.farms-empty h3{margin:0 0 6px;color:#19332a;font:750 16px 'Manrope',sans-serif}
.farms-empty p{margin:0 auto 16px;color:#87958c;font-size:11px}
.farms-map-section{scroll-margin-top:20px;margin-top:30px;padding:19px;border:1px solid #e5ebe5;border-radius:16px;background:#fff;box-shadow:0 7px 20px #213b2a05}
.farms-map-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;margin-bottom:14px}
.farms-map-heading h2{display:flex;align-items:center;gap:8px;margin:0;color:#19332a;font:800 18px 'Manrope',sans-serif}
.farms-map-heading p{margin:6px 0 0;color:#87958c;font-size:10px}
.farms-map-layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(225px,.8fr);gap:14px}
.farms-map-canvas{position:relative;min-height:350px;overflow:hidden;border-radius:12px;background:#e7efe7;cursor:grab;touch-action:none}
.farms-map-canvas:active{cursor:grabbing}
.farms-map-tile{position:absolute;width:256px;height:256px;max-width:none;user-select:none;pointer-events:none}
.farms-map-overlay{position:absolute;inset:0;overflow:visible;pointer-events:none}
.farms-map-controls{position:absolute;top:12px;right:12px;display:grid;overflow:hidden;border:1px solid #dfe7df;border-radius:8px;background:#fff;box-shadow:0 2px 9px #19332a18}
.farms-map-controls button{width:34px;height:32px;border:0;background:#fff;color:#315d40;font-size:19px;cursor:pointer}
.farms-map-controls button+button{border-top:1px solid #edf1ed}
.farms-map-controls button:hover{background:#f1f7f1}
.farms-map-attribution{position:absolute;right:5px;bottom:4px;padding:2px 5px;border-radius:4px;background:#ffffffd9;color:#526357;font-size:9px}
.farms-map-attribution a{color:inherit}
.farms-map-note{display:flex;align-items:center;gap:6px;margin:9px 0 0;color:#849188;font-size:9px}
.farms-weather{display:flex;flex-direction:column;justify-content:space-between;min-height:350px;padding:17px;border:1px solid #e4eee5;border-radius:12px;background:linear-gradient(155deg,#f3faf4,#fff)}
.farms-weather-label{display:flex;align-items:center;gap:7px;margin:0 0 17px;color:#568066;font-size:9px;font-weight:800;letter-spacing:1px}
.farms-weather-temp{display:flex;align-items:center;gap:10px;color:#28734f}
.farms-weather-temp strong{color:#19332a;font:800 39px 'Manrope',sans-serif;letter-spacing:-2px}
.farms-weather-desc{margin:5px 0 3px;color:#375443;font-size:12px;font-weight:700}
.farms-weather-time{margin:0;color:#94a198;font-size:9px}
.farms-weather-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:17px 0}
.farms-weather-metric{padding:10px;border:1px solid #e6eee6;border-radius:9px;background:#fff}
.farms-weather-metric span{display:flex;align-items:center;gap:5px;margin-bottom:6px;color:#86958a;font-size:9px}
.farms-weather-metric strong{color:#35513f;font-size:12px}
.farms-weather-tip{padding:11px;border-left:3px solid #10b981;border-radius:0 8px 8px 0;background:#eaf7ed;color:#54715b;font-size:10px;line-height:1.55}
.farms-weather-tip b{display:block;margin-bottom:4px;color:#28734f;font-size:9px}
.farms-weather-empty{margin:auto;color:#829187;font-size:11px;line-height:1.6;text-align:center}
.farms-rain-streaks{animation:farm-rainfall .7s linear infinite}
.farms-sun-glow{transform-origin:center;animation:farm-sunglow 3s ease-in-out infinite alternate}
.farms-cloud-shadow{animation:farm-cloud-drift 6s ease-in-out infinite alternate}
@keyframes farm-rainfall{to{transform:translateY(20px)}}
@keyframes farm-sunglow{to{opacity:.42;transform:scale(1.09)}}
@keyframes farm-cloud-drift{to{transform:translateX(12px)}}
.farms-modal-backdrop{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:20px;background:#10271980;backdrop-filter:blur(4px)}
.farms-modal{width:min(100%,520px);max-height:90vh;overflow:auto;padding:22px;border:1px solid #e1e9e2;border-radius:16px;background:#fff;box-shadow:0 22px 65px #10271930}
.farms-modal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}
.farms-modal-head h2{margin:0;color:#19332a;font:800 20px 'Manrope',sans-serif}
.farms-modal-head button{display:grid;width:32px;height:32px;place-items:center;border:0;border-radius:8px;background:#f2f6f2;color:#64756a;cursor:pointer}
.farms-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.farms-field{display:grid;gap:6px}
.farms-field.wide{grid-column:1/-1}
.farms-field label{color:#526357;font-size:10px;font-weight:700}
.farms-field input{width:100%;min-height:40px;padding:9px 11px;border:1px solid #dfe7df;border-radius:8px;background:#fbfdfb;color:#19332a;font:13px 'DM Sans',sans-serif}
.farms-location-capture{min-height:36px;padding:0 10px;border:1px solid #dfe7df;border-radius:8px;background:#f1f7f1;color:#28734f;font:700 10px 'DM Sans',sans-serif;cursor:pointer}
.farms-modal-error{grid-column:1/-1;padding:10px;border-radius:8px;background:#fff3f1;color:#a33e34;font-size:11px}
.farms-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:17px}
.farms-modal-actions button{min-height:38px;padding:0 14px;border:1px solid #e1e9e2;border-radius:8px;background:#fff;color:#52705c;font:700 11px 'DM Sans',sans-serif;cursor:pointer}
.farms-modal-actions button:last-child{border:0;background:#28734f;color:#fff}
.farms-modal-actions button:disabled{opacity:.55;cursor:wait}
@media(max-width:850px){.farms-map-layout{grid-template-columns:1fr}.farms-weather{min-height:unset}.farms-weather-main{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:8px}.farms-weather-metrics{margin:8px 0}}
@media(max-width:600px){.farms-nav{height:60px;padding:0 15px}.farms-user{display:none}.farms-main{padding:17px 13px 40px}.farms-hero{min-height:290px;border-radius:15px}.farms-hero-copy{padding:25px 22px}.farms-hero-shade{background:linear-gradient(90deg,rgba(13,51,29,.91),rgba(18,65,36,.56))}.farms-stats{gap:7px}.farms-stat{align-items:flex-start;flex-direction:column;gap:8px;padding:10px}.farms-stat-icon{width:31px;height:31px}.farms-stat small{font-size:8px}.farms-stat strong{font-size:14px}.farms-map-section{padding:13px;margin-top:23px}.farms-map-heading h2{font-size:15px}.farms-map-canvas{min-height:300px}.farms-weather-main{grid-template-columns:1fr}.farms-weather{padding:14px}.farms-form{grid-template-columns:1fr}.farms-field.wide{grid-column:auto}.farms-modal{padding:18px}.farms-card-title h3{max-width:175px}}
`;

export default function Farms() {
    const [farms, setFarms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editFarm, setEditFarm] = useState(null);
    const [pageError, setPageError] = useState('');
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const [gettingEditLocation, setGettingEditLocation] = useState(false);
    const [editLocationStatus, setEditLocationStatus] = useState('');
    const [form, setForm] = useState({ name: '', location: '', latitude: '', longitude: '', size_acres: '', soil_type: '' });
    const [selectedId, setSelectedId] = useState(null);
    const [marketResult, setMarketResult] = useState(null);
    const [marketNotice, setMarketNotice] = useState('');
    const [weatherState, setWeatherState] = useState({ farmId: null, data: null, loading: false, error: '' });
    const mapSectionRef = useRef(null);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const refreshFarms = useCallback(async () => {
        setLoading(true);
        setPageError('');
        try {
            const response = await api.get('/farms');
            const listedFarms = response.data.data || [];
            const detailedFarms = await Promise.all(listedFarms.map(async farm => {
                try {
                    const detail = await api.get(`/farms/${farm.id}`);
                    return detail.data.data || farm;
                } catch (detailError) {
                    console.error(`Unable to load crops for farm ${farm.id}.`, detailError);
                    return farm;
                }
            }));
            setFarms(detailedFarms);
            setSelectedId(current => detailedFarms.some(farm => String(farm.id) === String(current))
                ? current
                : detailedFarms[0]?.id || null);
        } catch (loadError) {
            console.error('Unable to load farms.', loadError);
            setPageError('Imeshindwa kupakia mashamba yako. Tafadhali jaribu tena.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const frame = requestAnimationFrame(() => { void refreshFarms(); });
        return () => cancelAnimationFrame(frame);
    }, [refreshFarms]);

    useEffect(() => {
        let active = true;
        fetchMarketPrices().then(result => {
            if (!active) return;
            setMarketResult(result);
            setMarketNotice(result.warning || '');
        }).catch(priceError => {
            console.error('Unable to prepare farm market estimates.', priceError);
            if (active) setMarketNotice('Bei za soko hazipatikani; makadirio ya kilimo yanaonyeshwa bila bei hai.');
        });
        return () => { active = false; };
    }, []);

    const selectedFarm = useMemo(
        () => farms.find(farm => String(farm.id) === String(selectedId)) || null,
        [farms, selectedId]
    );
    const farmCoordinates = useMemo(() => getFarmCoordinates(selectedFarm), [selectedFarm]);
    const weatherMatchesSelection = selectedFarm && String(weatherState.farmId) === String(selectedFarm.id);
    const weather = weatherMatchesSelection ? weatherState.data : null;
    const weatherLoading = Boolean(selectedFarm && (!weatherMatchesSelection || weatherState.loading));
    const weatherError = weatherMatchesSelection ? weatherState.error : '';

    useEffect(() => {
        if (!selectedFarm) return undefined;
        const controller = new AbortController();
        const params = new URLSearchParams({
            latitude: String(farmCoordinates.latitude),
            longitude: String(farmCoordinates.longitude),
            current: 'temperature_2m,relative_humidity_2m,precipitation,rain,showers,cloud_cover,weather_code,wind_speed_10m',
            timezone: 'Africa/Dar_es_Salaam',
        });
        fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}.`);
                return response.json();
            })
            .then(data => {
                if (!data.current) throw new Error('Open-Meteo response has no current weather data.');
                setWeatherState({ farmId: selectedFarm.id, data: data.current, loading: false, error: '' });
            })
            .catch(weatherLoadError => {
                if (weatherLoadError.name === 'AbortError') return;
                console.error('Unable to load farm weather.', weatherLoadError);
                setWeatherState({
                    farmId: selectedFarm.id,
                    data: null,
                    loading: false,
                    error: 'Hali ya hewa haipatikani kwa sasa. Tafadhali jaribu tena baadaye.',
                });
            });
        return () => controller.abort();
    }, [selectedFarm, farmCoordinates.latitude, farmCoordinates.longitude]);

    const estimates = useMemo(
        () => new Map(farms.map(farm => [String(farm.id), estimateFarm(farm, marketResult)])),
        [farms, marketResult]
    );
    const totalAcres = farms.reduce((sum, farm) => sum + (Number(farm.size_acres) || 0), 0);
    const totalCost = [...estimates.values()].reduce((sum, estimate) => sum + (estimate.productionCost || 0), 0);
    const totalProfit = [...estimates.values()].reduce((sum, estimate) => sum + (estimate.netProfit || 0), 0);
    const portfolioRoi = totalCost ? (totalProfit / totalCost) * 100 : null;

    const openEdit = (farm, event) => {
        event.stopPropagation();
        setEditFarm(farm);
        setForm({
            name: farm.name || '',
            location: farm.location || '',
            latitude: farm.latitude || '',
            longitude: farm.longitude || '',
            size_acres: farm.size_acres || '',
            soil_type: farm.soil_type || '',
        });
        setFormError('');
        setShowModal(true);
    };

    const updateForm = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

    const captureEditLocation = () => {
        if (!navigator.geolocation) {
            setEditLocationStatus('Kivinjari hiki hakitumii GPS.');
            return;
        }
        setGettingEditLocation(true);
        setEditLocationStatus('');
        navigator.geolocation.getCurrentPosition(position => {
            setForm(current => ({
                ...current,
                latitude: String(position.coords.latitude),
                longitude: String(position.coords.longitude),
            }));
            setEditLocationStatus(`GPS imepatikana · usahihi mita ${Math.round(position.coords.accuracy)}.`);
            setGettingEditLocation(false);
        }, locationError => {
            const message = locationError.code === 1
                ? 'Ruhusu kivinjari kutumia eneo lako.'
                : locationError.code === 3
                    ? 'GPS imechukua muda mrefu. Jaribu tena.'
                    : 'Imeshindikana kupata GPS. Jaribu tena.';
            setEditLocationStatus(message);
            setGettingEditLocation(false);
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    };

    const handleSave = async event => {
        event.preventDefault();
        if (!form.name || !form.location || !form.size_acres || !form.soil_type) {
            setFormError('Jaza sehemu zote zinazohitajika.');
            return;
        }
        if (!form.latitude || !form.longitude) {
            setFormError('Ongeza koordineti za GPS kabla ya kuhifadhi.');
            return;
        }
        setSaving(true);
        setFormError('');
        try {
            await api.put(`/farms/${editFarm.id}`, form);
            setShowModal(false);
            await refreshFarms();
        } catch (saveError) {
            console.error('Unable to update farm.', saveError);
            setFormError('Imeshindikana kuhifadhi mabadiliko. Jaribu tena.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (farm, event) => {
        event.stopPropagation();
        if (!window.confirm(`Futa "${farm.name}"? Mazao yake yote yatafutwa pia.`)) return;
        try {
            await api.delete(`/farms/${farm.id}`);
            await refreshFarms();
        } catch (deleteError) {
            console.error('Unable to delete farm.', deleteError);
            setPageError('Imeshindikana kufuta shamba. Jaribu tena.');
        }
    };

    const selectFarm = farm => {
        setSelectedId(farm.id);
        if (window.matchMedia('(max-width: 760px)').matches) {
            requestAnimationFrame(() => mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return <div className="farms-page">
        <style>{pageStyles}</style>
        <nav className="farms-nav">
            <div className="farms-brand"><span className="farms-brand-icon"><Leaf size={18} /></span>Kilimo Smart</div>
            <div className="farms-nav-right">
                <span className="farms-user">{user?.name || 'Mkulima'}</span>
                <button type="button" onClick={() => navigate('/dashboard')}>Dashboard</button>
                <button type="button" onClick={handleLogout}>Toka</button>
            </div>
        </nav>

        <main className="farms-main">
            <section className="farms-hero">
                <img
                    className="farms-hero-image"
                    src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85"
                    alt=""
                />
                <div className="farms-hero-shade" />
                <div className="farms-hero-copy">
                    <p className="farms-eyebrow"><Sprout size={14} /> KILIMO CHENYE TAARIFA</p>
                    <h1>Shamba lako, mustakabali wako.</h1>
                    <p>Simamia mashamba yako, fuatilia pembejeo na uone makadirio ya mavuno na faida katika sehemu moja.</p>
                    <button className="farms-primary" type="button" onClick={() => navigate('/farms/create')}>
                        <Plus size={16} /> Sajili Shamba Jipya
                    </button>
                </div>
            </section>

            <section className="farms-stats" aria-label="Muhtasari wa mashamba">
                <div className="farms-stat"><span className="farms-stat-icon"><Sprout size={19} /></span><div><small>Jumla ya mashamba</small><strong>{farms.length}</strong></div></div>
                <div className="farms-stat"><span className="farms-stat-icon"><MapPin size={18} /></span><div><small>Jumla ya ekari</small><strong>{totalAcres.toLocaleString('sw-TZ', { maximumFractionDigits: 1 })} eka</strong></div></div>
                <div className="farms-stat"><span className="farms-stat-icon"><ArrowUpRight size={19} /></span><div><small>Makadirio ya ROI ya msimu</small><strong>{portfolioRoi == null ? '—' : `${portfolioRoi.toFixed(0)}%`}</strong></div></div>
            </section>

            <div className="farms-section-heading">
                <div><p>PORTFOLIO YAKO</p><h2>Mashamba Yangu</h2></div>
                <span>{farms.length} {farms.length === 1 ? 'shamba' : 'mashamba'}</span>
            </div>

            {pageError && <p className="farms-alert" role="alert">{pageError}</p>}
            {loading ? <div className="farms-loading" role="status">Inapakia taarifa za mashamba...</div> : farms.length === 0 ? (
                <div className="farms-empty">
                    <span className="farms-empty-icon"><Sprout size={24} /></span>
                    <h3>Anza kujenga portfolio ya mashamba</h3>
                    <p>Sajili shamba lako la kwanza ili kupata muhtasari wa eneo, pembejeo na hali ya hewa.</p>
                    <button className="farms-primary" type="button" onClick={() => navigate('/farms/create')}><Plus size={16} /> Sajili Shamba</button>
                </div>
            ) : <div className="farms-grid">
                {farms.map(farm => {
                    const estimate = estimates.get(String(farm.id));
                    const isSelected = String(farm.id) === String(selectedId);
                    const cropsCount = farm.crops_count ?? farm.crops?.length ?? 0;
                    return <article className={`farms-card${isSelected ? ' selected' : ''}`} key={farm.id}>
                        <div className="farms-card-top">
                            <div className="farms-card-title">
                                <span className="farms-card-icon"><Sprout size={20} /></span>
                                <div><h3>{farm.name}</h3><p><MapPin size={11} /> {farm.location}</p></div>
                            </div>
                            <div className="farms-card-actions">
                                <button type="button" aria-label={`Hariri ${farm.name}`} title="Hariri" onClick={event => openEdit(farm, event)}><Edit3 size={14} /></button>
                                <button type="button" aria-label={`Futa ${farm.name}`} title="Futa" onClick={event => handleDelete(farm, event)}><Trash2 size={14} /></button>
                            </div>
                        </div>
                        <div className="farms-card-tags">
                            <span className="farms-tag">{farm.soil_type || 'Aina ya udongo haijawekwa'}</span>
                            {estimate?.profile && <span className={`farms-tag${estimate.priceIsLive ? ' live' : ''}`}>{estimate.priceIsLive && <Check size={10} />} {estimate.priceLabel}</span>}
                            <span className="farms-tag">{cropsCount} {cropsCount === 1 ? 'zao' : 'mazao'}</span>
                        </div>
                        <div className="farms-card-stats">
                            <div className="farms-card-stat"><span>Eneo la shamba</span><strong>{Number(farm.size_acres).toLocaleString('sw-TZ')} ekari</strong></div>
                            <div className="farms-card-stat"><span>Zao linalokadiriwa</span><strong>{estimate?.cropName || 'Ongeza zao'}</strong></div>
                        </div>
                        {estimate?.profile ? <>
                            <div className="farms-inputs">
                                <h4><Leaf size={13} /> Pembejeo zinazokadiriwa</h4>
                                <p>Mbegu: <b>{estimate.seedKg.toLocaleString('sw-TZ', { maximumFractionDigits: 1 })} kg</b></p>
                                <p>Mbolea (mifuko ya 50kg): DAP/NPK <b>{estimate.dapNpkBags.toFixed(1)}</b> + Urea/CAN <b>{estimate.ureaCanBags.toFixed(1)}</b></p>
                            </div>
                            <div className="farms-economics">
                                <div className="farms-economic"><span>Gharama za uzalishaji</span><strong>{money(estimate.productionCost)}</strong></div>
                                <div className="farms-economic"><span>Mavuno (mifuko 100kg)</span><strong>{estimate.harvestBags.toLocaleString('sw-TZ', { maximumFractionDigits: 1 })}</strong></div>
                                <div className={`farms-economic profit ${estimate.netProfit >= 0 ? 'positive' : 'negative'}`}><span>Faida halisi inayokadiriwa</span><strong>{money(estimate.netProfit)}</strong></div>
                                <div className="farms-economic"><span>ROI / bei kwa kg</span><strong>{estimate.roi.toFixed(0)}% · {money(estimate.pricePerKg)}</strong></div>
                            </div>
                        </> : <div className="farms-inputs"><h4><Leaf size={13} /> Makadirio ya pembejeo na mavuno</h4><p>Ongeza zao kwenye taarifa za shamba ili kupata makadirio ya mbegu, mbolea na mavuno.</p></div>}
                        <button className="farms-card-select" type="button" onClick={() => selectFarm(farm)}>
                            {isSelected ? 'Shamba linalotumika kwenye ramani' : 'Chagua shamba kwenye ramani'}
                            <ChevronRight size={15} />
                        </button>
                    </article>;
                })}
            </div>}

            {marketNotice && farms.length > 0 && <p className="farms-map-note" role="status">{marketNotice}</p>}

            {selectedFarm && <section className="farms-map-section" ref={mapSectionRef}>
                <div className="farms-map-heading">
                    <div><h2><MapPin size={19} /> Ramani &amp; Hali ya Hewa ya Shamba Moja kwa Moja</h2><p>{selectedFarm.name} · {selectedFarm.location}</p></div>
                    <span className="farms-tag">{farmCoordinates.isExact ? 'GPS halisi ya shamba' : 'Eneo la mkoa (makadirio)'}</span>
                </div>
                <div className="farms-map-layout">
                    <div>
                        <FarmMap key={`${selectedFarm.id}-${farmCoordinates.latitude}-${farmCoordinates.longitude}`} farm={selectedFarm} weather={weather} coordinates={farmCoordinates} />
                        <p className="farms-map-note">
                            <MapPin size={12} /> {farmCoordinates.latitude.toFixed(5)}, {farmCoordinates.longitude.toFixed(5)}
                            {!farmCoordinates.isExact && ' · Weka GPS kwenye wasifu wa shamba ili kuona sehemu halisi.'}
                            {' · '}1 ekari = 4,046.86 m²
                        </p>
                    </div>
                    <aside className="farms-weather" aria-live="polite">
                        <div>
                            <p className="farms-weather-label"><Cloud size={14} /> HALI YA HEWA YA SHAMBA</p>
                            {weatherLoading ? <p className="farms-weather-empty">Inatafuta hali ya hewa ya eneo la shamba...</p>
                                : weatherError ? <p className="farms-weather-empty" role="alert">{weatherError}</p>
                                    : weather ? <>
                                        <div className="farms-weather-main">
                                            <div>
                                                <div className="farms-weather-temp">
                                                    {weatherKindFor(weather) === 'rain' ? <CloudRain size={28} /> : weatherKindFor(weather) === 'cloud' ? <Cloud size={28} /> : <Sun size={28} />}
                                                    <strong>{Math.round(weather.temperature_2m)}°</strong>
                                                </div>
                                                <p className="farms-weather-desc">{weatherLabelFor(weather)}</p>
                                                <p className="farms-weather-time">Sasisho: {weather.time ? new Date(weather.time).toLocaleTimeString('sw-TZ', { hour: '2-digit', minute: '2-digit' }) : 'sasa'}</p>
                                            </div>
                                            <div className="farms-weather-metrics">
                                                <div className="farms-weather-metric"><span><Droplets size={12} /> Precipitation</span><strong>{Number(weather.precipitation ?? 0).toFixed(1)} mm</strong></div>
                                                <div className="farms-weather-metric"><span><Cloud size={12} /> Cloud cover</span><strong>{Math.round(Number(weather.cloud_cover ?? 0))}%</strong></div>
                                                <div className="farms-weather-metric"><span><Wind size={12} /> Upepo</span><strong>{Math.round(weather.wind_speed_10m || 0)} km/h</strong></div>
                                            </div>
                                        </div>
                                        <div className="farms-weather-tip"><b><Leaf size={11} /> Ushauri wa kilimo</b>{weatherAdvice(weather)}</div>
                                    </> : <p className="farms-weather-empty">Taarifa za hali ya hewa hazipatikani.</p>}
                        </div>
                        <small className="farms-map-note">Hali ya hewa: Open-Meteo · bila API key</small>
                    </aside>
                </div>
            </section>}
        </main>

        {showModal && <div className="farms-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowModal(false); }}>
            <section className="farms-modal" role="dialog" aria-modal="true" aria-labelledby="edit-farm-title">
                <div className="farms-modal-head"><h2 id="edit-farm-title">Hariri Shamba</h2><button type="button" aria-label="Funga" onClick={() => setShowModal(false)}><X size={17} /></button></div>
                <form onSubmit={handleSave}>
                    <div className="farms-form">
                        {formError && <p className="farms-modal-error" role="alert">{formError}</p>}
                        <div className="farms-field wide"><label htmlFor="edit-farm-name">Jina la shamba *</label><input id="edit-farm-name" value={form.name} onChange={updateForm('name')} required /></div>
                        <div className="farms-field wide"><label htmlFor="edit-farm-location">Mkoa / Wilaya / Kijiji *</label><input id="edit-farm-location" value={form.location} onChange={updateForm('location')} required /></div>
                        <div className="farms-field"><label htmlFor="edit-farm-size">Ukubwa (ekari) *</label><input id="edit-farm-size" type="number" min="0.1" step="0.1" value={form.size_acres} onChange={updateForm('size_acres')} required /></div>
                        <div className="farms-field"><label htmlFor="edit-farm-soil">Aina ya udongo *</label><input id="edit-farm-soil" value={form.soil_type} onChange={updateForm('soil_type')} required /></div>
                        <div className="farms-field"><label htmlFor="edit-farm-latitude">Latitude</label><input id="edit-farm-latitude" type="number" step="any" value={form.latitude} onChange={updateForm('latitude')} /></div>
                        <div className="farms-field"><label htmlFor="edit-farm-longitude">Longitude</label><input id="edit-farm-longitude" type="number" step="any" value={form.longitude} onChange={updateForm('longitude')} /></div>
                        <div className="farms-field wide"><button className="farms-location-capture" type="button" onClick={captureEditLocation} disabled={gettingEditLocation}>{gettingEditLocation ? 'Inatafuta GPS...' : 'Tumia location yangu'}</button>{editLocationStatus && <small className="farms-map-note" role="status">{editLocationStatus}</small>}</div>
                    </div>
                    <div className="farms-modal-actions"><button type="button" onClick={() => setShowModal(false)}>Ghairi</button><button type="submit" disabled={saving}>{saving ? 'Inahifadhi...' : 'Hifadhi mabadiliko'}</button></div>
                </form>
            </section>
        </div>}
    </div>;
}
