import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bug, Camera, Check, Droplets, ImagePlus, LoaderCircle, MapPin, Plus, Sprout } from 'lucide-react';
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

async function compressSoilImage(file) {
    const bitmap = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 800 / bitmap.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Kivinjari kimeshindwa kuchakata picha.');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise((resolve, reject) => {
            canvas.toBlob(
                result => result ? resolve(result) : reject(new Error('Kivinjari kimeshindwa kubana picha.')),
                'image/jpeg',
                0.75
            );
        });
        return new File([blob], 'soil-sample.jpg', { type: 'image/jpeg', lastModified: Date.now() });
    } finally {
        bitmap.close();
    }
}

function SoilInsightCard({ insight }) {
    const crops = Array.isArray(insight.recommended_crops)
        ? insight.recommended_crops
        : [insight.recommended_crops];

    return <section className="soil-insight-card" aria-live="polite">
        <div className="soil-insight-heading"><span><Sprout size={18} /></span><div><p>SOIL INTELLIGENCE</p><h3>Uchambuzi wa udongo</h3></div><Check size={18} /></div>
        <div className="soil-insight-grid">
            <section><h4><Sprout size={15} /> Mazao Yanayofaa Kupandwa</h4>{crops.length > 1 ? <ul>{crops.map((crop, index) => <li key={`${crop}-${index}`}>{crop}</li>)}</ul> : <p>{crops[0]}</p>}</section>
            <section><h4><Plus size={15} /> Mbolea Zinazohitajika</h4><p>{insight.fertilizer_guide}</p></section>
            <section><h4><Droplets size={15} /> Mahitaji ya Maji &amp; Uhifadhi Unyevu</h4><p>{insight.water_needs}</p></section>
            <section><h4><Bug size={15} /> Wadudu, Athari &amp; Udhibiti</h4><p>{insight.pests_and_control}</p></section>
        </div>
    </section>;
}

export default function FarmCreate() {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [gettingLocation, setGettingLocation] = useState(false);
    const [locationStatus, setLocationStatus] = useState('');
    const [analyzingSoil, setAnalyzingSoil] = useState(false);
    const [soilAnalysisStatus, setSoilAnalysisStatus] = useState('');
    const [soilAnalysisError, setSoilAnalysisError] = useState('');
    const [soilInsight, setSoilInsight] = useState(null);
    const cameraInput = useRef(null);
    const uploadInput = useRef(null);
    const navigate = useNavigate();

    const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

    const handleSoilTypeChange = event => {
        setForm(current => ({ ...current, soil_type: event.target.value }));
        setSoilInsight(null);
        setSoilAnalysisError('');
    };

    const analyzeSoilImage = async event => {
        const image = event.target.files?.[0];
        event.target.value = '';
        if (!image) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) {
            setSoilAnalysisError('Tafadhali chagua picha ya udongo ya JPEG, PNG au WebP.');
            return;
        }

        setAnalyzingSoil(true);
        setSoilAnalysisStatus('AI inachambua sampuli ya udongo...');
        setSoilAnalysisError('');
        setSoilInsight(null);
        try {
            const compressedImage = await compressSoilImage(image);
            const payload = new FormData();
            payload.append('image', compressedImage);
            const response = await api.post('/ai/analyze-soil', payload);
            const analysis = response.data?.data;
            if (!analysis || typeof analysis.is_soil !== 'boolean') {
                throw new Error('AI haikurejesha uchambuzi unaotambulika. Jaribu tena.');
            }
            if (!analysis.is_soil) {
                setSoilAnalysisError(analysis.error_message || 'Picha hii haionekani kuwa udongo. Piga picha iliyo wazi ya sampuli ya udongo wa shamba.');
                return;
            }
            if (typeof analysis.soil_type !== 'string' || !analysis.soil_type.trim()) {
                throw new Error('AI haikuweza kutambua aina ya udongo. Jaribu picha iliyo wazi zaidi.');
            }

            setForm(current => ({ ...current, soil_type: analysis.soil_type }));
            setSoilInsight(analysis);
        } catch (analysisError) {
            setSoilAnalysisError(
                analysisError.response?.data?.message
                || analysisError.message
                || 'Imeshindikana kuchambua picha ya udongo. Jaribu tena.'
            );
        } finally {
            setAnalyzingSoil(false);
            setSoilAnalysisStatus('');
        }
    };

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
                        <div className="farm-soil-input-wrap">
                            <input id="farm-soil" name="soil_type" type="text" value={form.soil_type} onChange={handleSoilTypeChange} placeholder="Andika aina ya udongo au tumia AI" maxLength={255} required />
                            <div className="farm-soil-input-actions">
                                {analyzingSoil && <LoaderCircle className="farm-soil-spinner" size={17} aria-label="Inachambua udongo" />}
                                <button type="button" onClick={() => cameraInput.current?.click()} disabled={analyzingSoil} aria-label="Piga picha ya udongo"><Camera size={17} /></button>
                                <button type="button" onClick={() => uploadInput.current?.click()} disabled={analyzingSoil} aria-label="Pakia picha ya udongo"><ImagePlus size={17} /></button>
                            </div>
                            <input ref={cameraInput} className="farm-soil-file-input" type="file" accept="image/*" capture="environment" onChange={analyzeSoilImage} aria-label="Piga picha ya udongo" />
                            <input ref={uploadInput} className="farm-soil-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={analyzeSoilImage} aria-label="Pakia picha ya udongo" />
                        </div>
                        {soilAnalysisStatus && <small className="farm-soil-analysis-status" role="status">{soilAnalysisStatus}</small>}
                        {soilAnalysisError && <small className="farm-soil-analysis-error" role="alert">{soilAnalysisError}</small>}
                        {soilInsight && <SoilInsightCard insight={soilInsight} />}
                    </div>
                </div>
                <div className="farm-create-actions">
                    <button className="farm-cancel-action" type="button" onClick={() => navigate('/farms')}>Cancel</button>
                    <button className="primary-action" type="submit" disabled={saving || analyzingSoil}>{saving ? 'Saving...' : 'Save farm'}</button>
                </div>
            </form>
        </section>
    </DashboardLayout>;
}
