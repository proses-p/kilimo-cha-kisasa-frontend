import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Plus } from 'lucide-react';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';

const initialForm = {
    name: '',
    location: '',
    latitude: '',
    longitude: '',
    size_acres: '',
    soil_type: '',
};

export default function FarmCreate() {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [gettingLocation, setGettingLocation] = useState(false);
    const [locationStatus, setLocationStatus] = useState('');
    const navigate = useNavigate();

    const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocationStatus('Hamna ushirikiano wa GPS na Browser.');
            return;
        }
        setGettingLocation(true);
        setLocationStatus('');
        navigator.geolocation.getCurrentPosition(
            position => {
                setForm(current => ({
                    ...current,
                    latitude: position.coords.latitude.toString(),
                    longitude: position.coords.longitude.toString(),
                }));
                setLocationStatus('Location imepatikana!');
                setGettingLocation(false);
            },
            locationError => {
                let message = 'Imeshindwa kupata location.';
                if (locationError.code === 1) message = 'Ruhusu browser kutuma location.';
                if (locationError.code === 2) message = 'Location haijapatikana.';
                if (locationError.code === 3) message = 'Location imechukua muda mrefu kupata....';
                setLocationStatus(message);
                setGettingLocation(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSave = async event => {
        event.preventDefault();
        if (!form.name || !form.location || !form.size_acres || !form.soil_type) {
            setError('Jaza sehemu zote zinazohitajika.');
            return;
        }
        if (!form.latitude || !form.longitude) {
            setError('Bonyeza "Tumia location yangu" kwanza.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await api.post('/farms', form);
            navigate('/farms');
        } catch {
            setError('Kuna tatizo. Jaribu tena.');
        } finally {
            setSaving(false);
        }
    };

    return <DashboardLayout breadcrumb="New farm" activeAction="farms">
        <section className="farm-create-page">
            <div className="farm-create-heading">
                <div>
                    <p className="overline">FARM PROFILE</p>
                    <h1>Register a new farm</h1>
                    <p className="welcome-copy">Add your farm details to start tracking its activity and getting useful insights.</p>
                </div>
                <button className="farm-back-action" type="button" onClick={() => navigate('/farms')}><ArrowLeft size={16} /> Back to farms</button>
            </div>
            <form className="farm-create-card" onSubmit={handleSave} noValidate>
                <div className="farm-create-card-heading">
                    <span className="farm-create-icon"><Plus size={18} /></span>
                    <div><h2>Farm details</h2><p>Fields marked with * are required.</p></div>
                </div>
                {error && <div className="farm-create-error" role="alert">{error}</div>}
                <div className="farm-create-grid">
                    <div className="farm-create-field farm-field-wide">
                        <label htmlFor="farm-name">Farm name *</label>
                        <input id="farm-name" name="name" autoComplete="organization" placeholder="e.g. Kilimanjaro Farm" value={form.name} onChange={update('name')} required />
                    </div>
                    <div className="farm-create-field farm-field-wide">
                        <label htmlFor="farm-location">Region / District / Village *</label>
                        <input id="farm-location" name="location" autoComplete="address-level2" placeholder="e.g. Arusha, Meru" value={form.location} onChange={update('location')} required />
                    </div>
                    <div className="farm-create-field">
                        <label>GPS location *</label>
                        <button className="farm-location-action" type="button" onClick={getCurrentLocation} disabled={gettingLocation}>
                            <MapPin size={16} /> {gettingLocation ? 'Finding location...' : 'Use my location'}
                        </button>
                        {locationStatus && <small className="farm-location-status" role="status">{locationStatus}</small>}
                        {form.latitude && form.longitude && <small className="farm-location-coordinates">Location captured</small>}
                    </div>
                    <div className="farm-create-field">
                        <label htmlFor="farm-size">Size (acres) *</label>
                        <input id="farm-size" name="size_acres" type="number" min="0.1" step="0.1" inputMode="decimal" placeholder="5.0" value={form.size_acres} onChange={update('size_acres')} required />
                    </div>
                    <div className="farm-create-field farm-field-wide">
                        <label htmlFor="farm-soil">Soil type *</label>
                        <select id="farm-soil" name="soil_type" value={form.soil_type} onChange={update('soil_type')} required>
                            <option value="">Choose a soil type...</option>
                            <option value="clay">Clay — Tifutifu</option>
                            <option value="sandy">Sandy — Mchanga</option>
                            <option value="loamy">Loamy — Tifutifu laini</option>
                            <option value="silty">Silty — Matope</option>
                            <option value="peaty">Peaty — Mboji</option>
                        </select>
                    </div>
                </div>
                <div className="farm-create-actions">
                    <button className="farm-cancel-action" type="button" onClick={() => navigate('/farms')}>Cancel</button>
                    <button className="primary-action" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save farm'}</button>
                </div>
            </form>
        </section>
    </DashboardLayout>;
}
