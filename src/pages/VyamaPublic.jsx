import { useEffect, useState } from 'react';
import { BadgeCheck, Leaf, MapPin, Menu, Search, ShieldCheck, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchCooperatives } from '../services/cooperativeService';
import BrandLeafLoader from '../components/BrandLeafLoader';
import './VyamaPublic.css';

export default function VyamaPublic() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [filters, setFilters] = useState({ search: '', region: '', district: '', village: '', crop: '' });
  const [cooperatives, setCooperatives] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, per_page: 12, total: 0 });
  const [activeParams, setActiveParams] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');

  const load = async (params = {}, page = 1) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchCooperatives({ ...params, page, per_page: 12 });
      setCooperatives(result.data || []);
      setPagination({
        current_page: result.current_page || page,
        last_page: result.last_page || 1,
        per_page: result.per_page || 12,
        total: result.total || 0,
      });
      setActiveParams(params);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Imeshindikana kupakia vyama vya ushirika.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const update = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  const search = (event) => {
    event.preventDefault();
    load(filters, 1);
  };
  const locate = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS haipatikani kwenye kivinjari hiki.');
      return;
    }
    setGpsStatus('Inapata eneo lako...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsStatus('Vyama vimepangwa kwa karibu yako.');
        load({
          ...filters,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          radius_km: 200,
        }, 1);
      },
      () => setGpsStatus('GPS imekataliwa. Tumia kichujio cha mkoa, wilaya au kijiji.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  };

  return <main className="vyama-public">
    <header className="vyama-public-header">
      <Link className="vyama-public-brand" to="/" aria-label="Kilimo Cha Kisasa"><span><Leaf size={18} /></span><b>Kilimo Cha Kisasa</b></Link>
      <button className="vyama-public-menu" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Fungua menyu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      <nav className={menuOpen ? 'open' : ''}>
        <Link to="/soko-la-wakulima" onClick={() => setMenuOpen(false)}>Soko la Wakulima</Link>
        <Link to="/vyama" onClick={() => setMenuOpen(false)}>Vyama vya Ushirika</Link>
        <Link to="/login" onClick={() => setMenuOpen(false)}>Ingia</Link>
        <Link className="vyama-public-primary" to="/register" onClick={() => setMenuOpen(false)}>Jiunge</Link>
      </nav>
    </header>

    <section className="vyama-public-hero">
      <p>Vyama vya Ushirika vilivyohakikiwa</p>
      <h1>Pata kikundi kinachokaribiana<br /><em>na mahitaji ya shamba lako.</em></h1>
      <span>Gundua ushirika, eneo, mazao makuu na sheria za uanachama. Usajili wa vyama unaendeshwa na msimamizi wa mfumo.</span>
    </section>

    <section className="vyama-public-directory">
      <div className="vyama-public-toolbar">
        <div><p>CHAGUA USHIRIKA</p><h2>Vyama vya Ushirika</h2></div>
        <button type="button" onClick={locate}><MapPin size={16} /> Tafuta Karibu Nami</button>
      </div>
      {gpsStatus && <p className="vyama-public-status" role="status">{gpsStatus}</p>}
      <form className="vyama-public-filters" onSubmit={search}>
        <label><Search size={16} /><input value={filters.search} onChange={update('search')} placeholder="Jina au namba ya usajili" /></label>
        <input value={filters.region} onChange={update('region')} placeholder="Mkoa" />
        <input value={filters.district} onChange={update('district')} placeholder="Wilaya" />
        <input value={filters.village} onChange={update('village')} placeholder="Kijiji" />
        <input value={filters.crop} onChange={update('crop')} placeholder="Zao" />
        <button type="submit" className="vyama-public-primary">Tafuta</button>
      </form>

      {error && <p className="vyama-public-error" role="alert">{error}</p>}
      {loading ? <div className="vyama-public-empty"><BrandLeafLoader size={22} /> Inapakia vyama...</div> :
        cooperatives.length === 0 ? <div className="vyama-public-empty"><ShieldCheck size={30} /><h3>Hakuna vyama vilivyohakikiwa vilivyopatikana</h3><p>Jaribu jina, mkoa au kichujio kingine.</p></div> :
        <div className="vyama-public-grid">{cooperatives.map((cooperative) => <article key={cooperative.id}>
          <div className="vyama-public-card-cover">
            <span><BadgeCheck size={14} /> {cooperative.source === 'TFC Directory' ? 'Imeorodheshwa TFC' : 'Imethibitishwa'}</span>
            <b>{cooperative.category || 'Haijatajwa'}</b>
          </div>
          <div className="vyama-public-card-body">
            <h3>{cooperative.name}</h3>
            {cooperative.registration_number && <p className="vyama-public-registration">Usajili: {cooperative.registration_number}</p>}
            <p className="vyama-public-location"><MapPin size={14} /> {[cooperative.village, cooperative.district, cooperative.region].filter((place) => place && place !== 'Haijatajwa').join(', ') || 'Eneo halijatajwa'}</p>
            {(cooperative.primary_crops || []).length > 0 && <div className="vyama-public-crops">{cooperative.primary_crops.slice(0, 5).map((crop) => <span key={crop}>{crop}</span>)}</div>}
            {cooperative.economic_activities && <p className="vyama-public-activities"><strong>Shughuli:</strong> {cooperative.economic_activities}</p>}
            <div className="vyama-public-leader">
              <strong>{cooperative.chairperson_name || 'Mwenyekiti hajatajwa kwenye chanzo'}</strong>
              <span>{cooperative.chairperson_title || 'Taarifa ya cheo haipo'}</span>
              {cooperative.chairperson_signature_path ? <img src={cooperative.chairperson_signature_path} alt="Saini rasmi ya mwenyekiti" /> : <small>Saini rasmi haijatolewa kwenye saraka</small>}
            </div>
            <div className="vyama-public-card-footer"><span><Users size={14} /> Wanachama: {Number(cooperative.members_count ?? cooperative.memberships_count ?? 0).toLocaleString('sw-TZ')}</span><Link to="/login">Ingia ili kujiunga</Link></div>
          </div>
        </article>)}</div>}
      {!loading && pagination.total > 0 && <div className="vyama-public-pagination">
        <span>Inaonyesha {(pagination.current_page - 1) * pagination.per_page + 1}–{Math.min(pagination.current_page * pagination.per_page, pagination.total)} kati ya {pagination.total}</span>
        <nav aria-label="Kurasa za vyama">
          <button type="button" disabled={pagination.current_page <= 1} onClick={() => load(activeParams, pagination.current_page - 1)}>Iliyotangulia</button>
          {Array.from({ length: pagination.last_page }, (_, index) => index + 1).map((page) => <button type="button" key={page} className={page === pagination.current_page ? 'active' : ''} aria-current={page === pagination.current_page ? 'page' : undefined} onClick={() => load(activeParams, page)}>{page}</button>)}
          <button type="button" disabled={pagination.current_page >= pagination.last_page} onClick={() => load(activeParams, pagination.current_page + 1)}>Inayofuata</button>
        </nav>
      </div>}
    </section>
  </main>;
}
