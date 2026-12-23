import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CloudDrizzle, CloudLightning, CloudSun, Droplets, MapPin, Sun, Wind
} from 'lucide-react';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import BrandLeafLoader from '../components/BrandLeafLoader';
import './Weather.css';

export default function Weather() {
    const [farms, setFarms] = useState([]);
    const [farmsLoading, setFarmsLoading] = useState(true);
    const [farmsError, setFarmsError] = useState('');
    const [selectedFarmId, setSelectedFarmId] = useState('');
    const [weather, setWeather] = useState(null);
    const [weatherLoading, setWeatherLoading] = useState(true);
    const [weatherError, setWeatherError] = useState('');
    const [forecast, setForecast] = useState([]);
    const [forecastLoading, setForecastLoading] = useState(true);
    const [forecastError, setForecastError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        api.get('/farms')
            .then(response => {
                const farmList = Array.isArray(response.data.data) ? response.data.data : [];
                setFarms(farmList);
                if (farmList.length > 0) {
                    setSelectedFarmId(String(farmList[0].id));
                } else {
                    setWeatherLoading(false);
                    setForecastLoading(false);
                }
            })
            .catch(() => setFarmsError('Imeshindwa kupakia mashamba. Jaribu tena.'))
            .finally(() => setFarmsLoading(false));
    }, []);

    useEffect(() => {
        if (!selectedFarmId) return undefined;
        let isCurrentFarm = true;

        api.get(`/farms/${selectedFarmId}/weather`)
            .then(response => {
                if (isCurrentFarm) {
                    setWeather(response.data.data);
                    setWeatherError('');
                }
            })
            .catch(() => {
                if (isCurrentFarm) {
                    setWeather(null);
                    setWeatherError('Hali ya hewa haipatikani. Hakikisha shamba lina GPS coordinates.');
                }
            })
            .finally(() => {
                if (isCurrentFarm) setWeatherLoading(false);
            });

        api.get(`/farms/${selectedFarmId}/weather/forecast`)
            .then(response => {
                if (isCurrentFarm) {
                    setForecast(Array.isArray(response.data.data) ? response.data.data : []);
                    setForecastError('');
                }
            })
            .catch(() => {
                if (isCurrentFarm) {
                    setForecast([]);
                    setForecastError('Utabiri haupatikani kwa sasa.');
                }
            })
            .finally(() => {
                if (isCurrentFarm) setForecastLoading(false);
            });

        return () => {
            isCurrentFarm = false;
        };
    }, [selectedFarmId]);

    const handleFarmChange = event => {
        setSelectedFarmId(event.target.value);
        setWeather(null);
        setWeatherLoading(true);
        setWeatherError('');
        setForecast([]);
        setForecastLoading(true);
        setForecastError('');
    };

    const selectedFarm = farms.find(farm => String(farm.id) === selectedFarmId);
    const condition = weather ? getWeatherCondition(weather) : null;

    return <DashboardLayout breadcrumb="Weather" activeAction="weather">
        <section className="weather-page">
            <header className="weather-page-header">
                <div>
                    <p className="overline">WEATHER INSIGHTS</p>
                    <h1>Farm weather</h1>
                    <p className="welcome-copy">Plan your day with conditions from your farm location.</p>
                </div>
                <div className="weather-farm-select-wrap">
                    <label htmlFor="weather-farm-select">Select farm</label>
                    {farmsLoading ? (
                        <div className="weather-farm-loading"><BrandLeafLoader size={16} compact /> Loading farms...</div>
                    ) : farms.length > 0 ? (
                        <select id="weather-farm-select" value={selectedFarmId} onChange={handleFarmChange}>
                            {farms.map(farm => <option key={farm.id} value={farm.id}>{farm.name} — {farm.location}</option>)}
                        </select>
                    ) : (
                        <div className="weather-no-farm-select">No farms available</div>
                    )}
                </div>
            </header>

            {farmsError && <div className="weather-alert" role="alert">{farmsError}</div>}

            {!farmsLoading && farms.length === 0 && !farmsError && (
                <div className="weather-empty-card">
                    <div className="weather-empty-icon"><MapPin size={22} /></div>
                    <h2>Add a farm to see its weather</h2>
                    <p>Weather updates use the GPS location saved with your farm.</p>
                    <button className="primary-action" onClick={() => navigate('/farms/create')}>Add a farm</button>
                </div>
            )}

            {selectedFarm && <>
                {weatherLoading ? (
                    <div className="weather-state-card"><BrandLeafLoader size={18} compact /> Loading weather for {selectedFarm.name}...</div>
                ) : weather && condition ? (
                    <>
                        <section className={`weather-current-card weather-${condition.type}`} aria-label="Current weather">
                            <div className="weather-current-copy">
                                <span className="weather-current-kicker"><MapPin size={14} /> {weather.location || selectedFarm.location}</span>
                                <div className="weather-condition-pill"><condition.Icon size={17} /> {condition.title}</div>
                                <div className="weather-current-temperature">{weather.temperature?.current ?? '—'}<span>°C</span></div>
                                <p className="weather-current-description">{weather.description || condition.title}</p>
                                <p className="weather-temperature-range">Feels like {weather.temperature?.feels_like ?? '—'}°C <span>·</span> High {weather.temperature?.max ?? '—'}°C <span>·</span> Low {weather.temperature?.min ?? '—'}°C</p>
                            </div>
                            <WeatherVisual condition={condition} />
                        </section>

                        <section className="weather-stats-grid" aria-label="Farm weather measurements">
                            <WeatherStat icon={Droplets} label="Humidity" value={`${weather.humidity ?? '—'}%`} note="Air moisture" />
                            <WeatherStat icon={CloudDrizzle} label="Rainfall" value={`${weather.rain ?? 0} mm`} note="Last hour" />
                            <WeatherStat icon={Wind} label="Wind speed" value={`${weather.wind_speed ?? '—'} m/s`} note="At farm location" />
                        </section>

                        {weather.farming_advice && <section className="weather-advice-card">
                            <span className="weather-advice-icon"><Sun size={18} /></span>
                            <div><p className="weather-section-kicker">FARMING ADVICE</p><p>{weather.farming_advice}</p></div>
                        </section>}
                    </>
                ) : (
                    <div className="weather-state-card weather-state-error" role="alert">{weatherError || 'Hali ya hewa haipatikani kwa sasa.'}</div>
                )}

                <section className="weather-forecast-card">
                    <div className="weather-section-heading">
                        <div><p className="weather-section-kicker">COMING UP</p><h2>Weather forecast</h2></div>
                        <span className="weather-forecast-location">{selectedFarm.name}</span>
                    </div>
                    {forecastLoading ? (
                        <div className="weather-forecast-state">Loading forecast...</div>
                    ) : forecastError ? (
                        <div className="weather-forecast-state weather-state-error" role="alert">{forecastError}</div>
                    ) : forecast.length === 0 ? (
                        <div className="weather-forecast-state">No forecast available right now.</div>
                    ) : (
                        <div className="weather-forecast-grid">
                            {forecast.map((item, index) => {
                                const forecastCondition = getWeatherCondition(item);
                                return <article className="weather-forecast-item" key={`${item.datetime}-${index}`}>
                                    <span className="weather-forecast-time">{formatForecastTime(item.datetime)}</span>
                                    <forecastCondition.Icon className="weather-forecast-icon" size={23} />
                                    <strong>{item.temperature}°C</strong>
                                    <span className="weather-forecast-description">{item.description}</span>
                                    <span className="weather-forecast-rain"><Droplets size={13} /> {item.rain ?? 0} mm</span>
                                </article>;
                            })}
                        </div>
                    )}
                </section>
            </>}
        </section>
    </DashboardLayout>;
}

function getWeatherCondition(data) {
    const description = String(data.description || '').toLocaleLowerCase();
    const temperature = Number(data.temperature?.current ?? data.temperature);
    const rainfall = Number(data.rain) || 0;
    const raining = rainfall > 0 || /(mvua|rain|drizzle|shower|thunderstorm)/.test(description);

    if (raining) {
        const heavyRain = rainfall >= 2.5 || /(mvua (nyingi|kubwa)|heavy|storm|thunderstorm|dhoruba|ngurumo)/.test(description);
        return {
            type: heavyRain ? 'heavy-rain' : 'light-rain',
            title: heavyRain ? 'Mvua nyingi' : 'Mvua chache',
            Icon: heavyRain ? CloudLightning : CloudDrizzle,
        };
    }

    if (temperature >= 35 || /(jua kali sana|scorching)/.test(description)) {
        return { type: 'intense-sun', title: 'Jua kali sana', Icon: Sun };
    }

    const cloudy = /(cloud|wingu|mawingu)/.test(description);
    return {
        type: 'normal-sun',
        title: 'Jua la kawaida',
        Icon: cloudy ? CloudSun : Sun,
    };
}

function WeatherVisual({ condition }) {
    const Icon = condition.Icon;
    const isRaining = condition.type === 'heavy-rain' || condition.type === 'light-rain';
    const drops = condition.type === 'heavy-rain' ? 7 : 4;
    return <div className={`weather-visual weather-visual-${condition.type}`} aria-hidden="true">
        <Icon className="weather-visual-icon" size={92} strokeWidth={1.35} />
        {isRaining && <div className="weather-rain-drops">{Array.from({ length: drops }, (_, index) => <i key={index} />)}</div>}
    </div>;
}

function WeatherStat({ icon: Icon, label, value, note }) {
    return <article className="weather-stat-card">
        <span className="weather-stat-icon"><Icon size={18} /></span>
        <span className="weather-stat-label">{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
    </article>;
}

function formatForecastTime(value) {
    const date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('sw-TZ', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
}
