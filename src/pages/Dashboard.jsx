import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ChevronRight, Cloud, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets,
    MapPinned, Plus, Sprout, Sun, Tractor, TrendingUp, Wind
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import BrandLeafLoader from '../components/BrandLeafLoader';

const chartValues = [44, 57, 48, 66, 61, 78, 72, 91, 82, 94, 86, 100];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dashboardWeatherCache = new Map();
const weatherCacheDuration = 5 * 60 * 1000;

function formatDashboardDate(date) {
    return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Africa/Dar_es_Salaam',
    }).format(date);
}

function getWeatherIcon(code) {
    if (code === 0) return Sun;
    if ([1, 2, 3].includes(code)) return CloudSun;
    if ([45, 48].includes(code)) return Cloud;
    if ([95, 96, 99].includes(code)) return CloudLightning;
    if ([71, 73, 75, 77, 85, 86].includes(code)) return CloudSnow;
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return CloudRain;
    return CloudSun;
}

function hasFarmCoordinates(farm) {
    return farm?.latitude != null
        && farm?.longitude != null
        && farm.latitude !== ''
        && farm.longitude !== ''
        && Number.isFinite(Number(farm.latitude))
        && Number.isFinite(Number(farm.longitude));
}

async function fetchDashboardWeather(farms) {
    const farmWithCoordinates = farms.find(hasFarmCoordinates);
    const coordinates = farmWithCoordinates
        ? { latitude: Number(farmWithCoordinates.latitude), longitude: Number(farmWithCoordinates.longitude) }
        : null;
    const cacheKey = coordinates
        ? `${coordinates.latitude.toFixed(2)}:${coordinates.longitude.toFixed(2)}`
        : 'morogoro';
    const cached = dashboardWeatherCache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
        return {
            ...cached.weather,
            location_name: farmWithCoordinates?.location || farmWithCoordinates?.name || 'Morogoro, Tanzania',
        };
    }

    if (cached) dashboardWeatherCache.delete(cacheKey);
    const response = await api.get('/public/hero-weather', {
        params: coordinates || undefined,
    });
    const data = response.data?.data;
    const hasCurrentReadings = [
        'temperature_c',
        'humidity_percent',
        'wind_speed_kmh',
        'weather_code',
    ].every((key) => data?.[key] != null && data[key] !== '');
    const weather = {
        temperature_c: Number(data?.temperature_c),
        humidity_percent: Number(data?.humidity_percent),
        wind_speed_kmh: Number(data?.wind_speed_kmh),
        weather_code: Number(data?.weather_code),
        condition: data?.condition,
        recorded_at: data?.recorded_at,
    };

    if (
        !hasCurrentReadings
        || !Number.isFinite(weather.temperature_c)
        || !Number.isFinite(weather.humidity_percent)
        || !Number.isFinite(weather.wind_speed_kmh)
        || !Number.isFinite(weather.weather_code)
        || !weather.condition
    ) {
        throw new Error('Current weather data is incomplete.');
    }

    dashboardWeatherCache.set(cacheKey, {
        weather,
        expiresAt: Date.now() + weatherCacheDuration,
    });

    return {
        ...weather,
        location_name: farmWithCoordinates?.location || farmWithCoordinates?.name || 'Morogoro, Tanzania',
    };
}

export default function Dashboard() {
    const [farms, setFarms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [weather, setWeather] = useState(null);
    const [weatherLoading, setWeatherLoading] = useState(true);
    const [dateLabel, setDateLabel] = useState(() => formatDashboardDate(new Date()));
    const { user } = useAuth();
    const navigate = useNavigate();
    useEffect(() => {
        let cancelled = false;
        const loadDashboardData = async () => {
            let userFarms = [];
            try {
                const response = await api.get('/farms');
                userFarms = Array.isArray(response.data?.data) ? response.data.data : [];
                if (!cancelled) setFarms(userFarms);
            } catch (error) {
                console.error('Unable to load dashboard farms', error);
            } finally {
                if (!cancelled) setLoading(false);
            }

            try {
                const currentWeather = await fetchDashboardWeather(userFarms);
                if (!cancelled) setWeather(currentWeather);
            } catch (error) {
                console.error('Unable to load dashboard weather', error);
                if (!cancelled) setWeather(null);
            } finally {
                if (!cancelled) setWeatherLoading(false);
            }
        };

        loadDashboardData();
        return () => {
            cancelled = true;
        };
    }, []);
    useEffect(() => {
        const refreshDate = () => setDateLabel(formatDashboardDate(new Date()));
        const interval = window.setInterval(refreshDate, 60 * 1000);
        return () => window.clearInterval(interval);
    }, []);
    const totalCrops = farms.reduce((sum, farm) => sum + (farm.crops_count || 0), 0);
    const firstName = user?.name?.split(' ')[0] || 'Mkulima';
    const WeatherIcon = weather ? getWeatherIcon(weather.weather_code) : CloudSun;

    return <DashboardLayout dateLabel={dateLabel}>
        <section className="welcome-row"><div>
            <p className="overline">YOUR FARM OVERVIEW</p>
            <h1>Good morning, {firstName} <span>✦</span></h1>
            <p className="welcome-copy">Here is what is happening across your farms today.</p>
        </div><button className="primary-action" onClick={() => navigate('/farms/create')}><Plus size={17} /> Add new farm</button>
        </section>
        <section className="hero-panel">
            <div className="hero-panel-copy">
                <span className="status-pill"><span /> Season is looking good</span>
                <h2>Small steps today,<br /><em>stronger harvests tomorrow.</em></h2>
                <p>Stay close to your farm activity and make each growing decision count.</p>
                <button className="hero-link" onClick={() => navigate('/farms')}>View your farms <ChevronRight size={16} /></button>
            </div>
            <div className="hero-panel-art"><div className="art-circle" /><img src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85" alt="Healthy green crops in a field" /></div>
        </section>
        <section className="metrics-grid" aria-label="Farm summary"><MetricCard icon={Tractor} label="Total farms" value={farms.length} note="Registered farms" tone="green" /><MetricCard icon={Sprout} label="Active crops" value={totalCrops} note="Across all farms" tone="lime" /><MetricCard icon={TrendingUp} label="Farm activity" value="+18.4%" note="Compared to last month" tone="blue" trend /><MetricCard icon={Droplets} label="Water balance" value="Good" note="Next check in 2 days" tone="amber" /></section>
        <section className="dashboard-grid">
            <article className="dashboard-card activity-card">
                <div className="card-heading"><div><p className="card-kicker">FARM PERFORMANCE</p><h3>Growth activity</h3></div><button className="select-button">This year <ChevronRight size={15} /></button></div>
                <div className="chart-summary"><strong>86%</strong><span><TrendingUp size={14} /> 12.8% <small>vs last year</small></span></div>
                <div className="bar-chart" aria-label="Growth activity chart">{chartValues.map((value, index) => <div className="bar-column" key={index}><div className="bar-value" style={{ height: `${value}%` }} /><span>{months[index]}</span></div>)}</div>
            </article>
            <article className="dashboard-card weather-card">
                <div className="card-heading"><div><p className="card-kicker">TODAY'S CONDITIONS</p><h3>Farm weather</h3></div><WeatherIcon className="weather-icon" size={25} /></div>
                {weatherLoading ? <div className="weather-skeleton" aria-label="Loading current farm weather">
                    <span className="weather-skeleton-temperature" />
                    <span className="weather-skeleton-description" />
                    <span className="weather-skeleton-metrics" />
                </div> : weather ? <>
                    <div className="weather-reading"><strong>{Math.round(weather.temperature_c)}°</strong><div><b>{weather.condition}</b><span>{weather.location_name}</span></div></div>
                    <div className="weather-details"><span><Droplets size={15} /> {weather.humidity_percent}% humidity</span><span><Wind size={15} /> {weather.wind_speed_kmh} km/h wind</span></div>
                    <div className="weather-footer"><span>Current weather conditions</span><span className="weather-dot" /></div>
                </> : <div className="weather-unavailable" role="status">Current weather is temporarily unavailable.</div>}
            </article>
        </section>
        <section className="farms-section">
            <div className="section-heading"><div><p className="card-kicker">YOUR PORTFOLIO</p><h3>My farms <span>{farms.length}</span></h3></div><button className="text-button" onClick={() => navigate('/farms')}>View all farms <ChevronRight size={16} /></button></div>
            {loading ? <div className="farm-loading"><BrandLeafLoader size={16} compact /> Loading your farms...</div> : farms.length === 0 ? <div className="empty-farms"><div><Sprout size={25} /></div><h4>Your farm story starts here.</h4><p>Add your first farm to unlock tailored insights and activity tracking.</p><button className="primary-action" onClick={() => navigate('/farms/create')}><Plus size={17} /> Add your first farm</button></div> : <div className="farm-list">{farms.slice(0, 3).map((farm, index) => <FarmRow key={farm.id} farm={farm} index={index} />)}</div>}
        </section>
    </DashboardLayout>;
}

function MetricCard({ icon: Icon, label, value, note, tone, trend }) {
    return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19} /></div><div className="metric-content"><span>{label}</span><strong>{value}</strong><small>{trend && <TrendingUp size={12} />} {note}</small></div><div className="metric-sparkline"><i /><i /><i /><i /><i /></div></article>;
}

function FarmRow({ farm, index }) {
    return <article className="farm-row"><div className={`farm-thumb thumb-${index}`}><MapPinned size={19} /></div><div className="farm-row-main"><strong>{farm.name}</strong><span>{farm.location}</span></div><div className="farm-row-stat"><span>Size</span><b>{farm.size_acres} <small>acres</small></b></div><div className="farm-row-stat"><span>Active crops</span><b>{farm.crops_count || 0}</b></div></article>;
}
