import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Check, ClipboardList, Image as ImageIcon, LoaderCircle, MapPin, MessageCircle, Package, Phone, Plus, Search, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import DashboardLayout from '../components/DashboardLayout';
import {
  createHarvestListing,
  createHarvestOrder,
  deleteHarvestListing,
  decideHarvestOrder,
  fetchMyHarvestListings,
  fetchMyHarvestOrders,
  fetchIncomingHarvestOrders,
  fetchPublicHarvestListings,
  uploadHarvestPhoto,
} from '../services/harvestMarketplaceService';
import './HarvestMarketplace.css';

const money = new Intl.NumberFormat('sw-TZ', { maximumFractionDigits: 0 });
const formatTzs = (value) => `TZS ${money.format(Number(value) || 0)}`;
const categories = ['Nafaka', 'Mikunde', 'Matunda na mboga', 'Mazao ya biashara', 'Mengineyo'];
const requestErrorMessage = (error, fallback) => {
  const validationMessage = Object.values(error.response?.data?.errors || {}).flat()[0];
  return validationMessage || error.response?.data?.message || error.message || fallback;
};

function phoneLinks(phone, crop) {
  const digits = String(phone || '').replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `255${digits.slice(1)}` : digits;
  const message = encodeURIComponent(`Habari, nimeona tangazo lako la ${crop} kwenye Soko la Wakulima.`);
  return {
    whatsapp: normalized ? `https://wa.me/${normalized}?text=${message}` : null,
    phone: digits ? `tel:${phone}` : null,
  };
}

function ListingPhoto({ listing }) {
  const [failed, setFailed] = useState(false);
  return <div className="harvest-listing-photo">
    {listing.image_url && !failed
      ? <img src={listing.image_url} alt={`${listing.crop_name} iliyovunwa`} onError={() => setFailed(true)} />
      : <div className="harvest-photo-placeholder"><ImageIcon size={34} /><span>Picha ya zao</span></div>}
    <span className="harvest-category">{listing.category}</span>
  </div>;
}

function ListingCard({ listing, onOrder }) {
  const contacts = phoneLinks(listing.farmer_phone, listing.crop_name);
  const bags = Number(listing.quantity_bags_100kg ?? Number(listing.quantity_tons) * 10);
  return <article className="harvest-listing-card">
    <ListingPhoto listing={listing} />
    <div className="harvest-listing-content">
      <div className="harvest-listing-title-row">
        <div><p className="harvest-card-kicker">{listing.farmer_name || 'Mkulima'}</p><h3>{listing.crop_name}</h3></div>
        {listing.is_verified && <span className="verified-badge"><BadgeCheck size={15} /> Mkulima Aliyehakikiwa</span>}
      </div>
      <div className="harvest-quantity"><Package size={17} /><strong>{Number(listing.quantity_tons).toLocaleString('sw-TZ')} Tani</strong><span>≈ {bags.toLocaleString('sw-TZ')} magunia ya 100kg</span></div>
      <div className="harvest-price"><div><strong>{formatTzs(listing.price_per_kg)}</strong><span>/ kg</span></div><div><strong>{formatTzs(Number(listing.price_per_kg) * 100)}</strong><span>/ gunia la 100kg</span></div></div>
      <p className="harvest-location"><MapPin size={15} /> {listing.region}, {listing.district}</p>
      <p className="harvest-village">{listing.ward_or_village}</p>
      {listing.description && <p className="harvest-description">{listing.description}</p>}
      <div className="harvest-card-actions">
        <div className="harvest-contact-actions">
          {contacts.whatsapp && <a className="harvest-contact-button whatsapp" href={contacts.whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>}
          {contacts.phone && <a className="harvest-contact-button call" href={contacts.phone}><Phone size={16} /> Piga Simu</a>}
        </div>
        <button type="button" className="harvest-order-button" onClick={() => onOrder(listing)}><ShoppingBag size={16} /> Weka Oda</button>
      </div>
    </div>
  </article>;
}

function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return <div className="harvest-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`harvest-modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="harvest-modal-header"><div><p>SOKO LA WAKULIMA</p><h2>{title}</h2></div><button type="button" className="harvest-modal-close" onClick={onClose} aria-label="Funga"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}

function ListingForm({ user, onClose, onCreated, setNotice }) {
  const [form, setForm] = useState({
    farmer_phone: user?.phone || '',
    crop_name: '',
    category: categories[0],
    quantity_tons: '',
    price_per_kg: '',
    region: '',
    district: '',
    ward_or_village: '',
    harvest_date: '',
    image_url: '',
    description: '',
  });
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    if (!image?.previewUrl) return undefined;
    return () => URL.revokeObjectURL(image.previewUrl);
  }, [image]);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const selectImage = (event) => {
    const nextImage = event.target.files?.[0] || null;
    setImageError('');
    if (nextImage && nextImage.size > 5 * 1024 * 1024) {
      setImage(null);
      setImageError('Picha isizidi 5MB. Chagua picha ndogo zaidi.');
      event.target.value = '';
      return;
    }
    if (nextImage && !['image/jpeg', 'image/png', 'image/webp'].includes(nextImage.type)) {
      setImage(null);
      setImageError('Tumia picha ya JPEG, PNG au WebP.');
      event.target.value = '';
      return;
    }
    setImage(nextImage ? { file: nextImage, previewUrl: URL.createObjectURL(nextImage) } : null);
  };
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (image) payload.image_url = await uploadHarvestPhoto(image.file);
      await createHarvestListing(payload);
      setNotice('Tangazo la mavuno limewekwa kikamilifu.');
      await onCreated();
      onClose();
    } catch (requestError) {
      setError(requestErrorMessage(requestError, 'Imeshindikana kuweka tangazo.'));
    } finally {
      setSubmitting(false);
    }
  };
  const bags = Number(form.quantity_tons) > 0 ? Number(form.quantity_tons) * 10 : 0;

  return <Modal title="Tangaza Mavuno Yako" onClose={onClose} wide>
    <form className="harvest-form" onSubmit={submit}>
      <div className="harvest-form-grid">
        <label className="harvest-field">Jina la zao<input value={form.crop_name} onChange={update('crop_name')} required maxLength={120} placeholder="Mfano: Mahindi" /></label>
        <label className="harvest-field">Aina ya zao<select value={form.category} onChange={update('category')}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label className="harvest-field">Kiasi (tani)<input type="number" min="0.001" step="0.001" value={form.quantity_tons} onChange={update('quantity_tons')} required /></label>
        <div className="harvest-bag-calculation"><Package size={18} /><span>Magunia ya 100kg</span><strong>{bags.toLocaleString('sw-TZ')}</strong><small>1 tani = magunia 10</small></div>
        <label className="harvest-field">Bei kwa kilo (TZS)<input type="number" min="0.01" step="0.01" value={form.price_per_kg} onChange={update('price_per_kg')} required /></label>
        <label className="harvest-field">Mkoa<input value={form.region} onChange={update('region')} required maxLength={120} placeholder="Mfano: Morogoro" /></label>
        <label className="harvest-field">Wilaya<input value={form.district} onChange={update('district')} required maxLength={120} /></label>
        <label className="harvest-field">Kata / Kijiji<input value={form.ward_or_village} onChange={update('ward_or_village')} required maxLength={160} /></label>
        <label className="harvest-field">Tarehe ya mavuno<input type="date" value={form.harvest_date} onChange={update('harvest_date')} required /></label>
        {!user?.phone && <label className="harvest-field">Namba ya simu<input type="tel" value={form.farmer_phone} onChange={update('farmer_phone')} required placeholder="+255..." /></label>}
      </div>
      <label className="harvest-field">Picha ya zao (JPEG, PNG au WebP, hadi 5MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} />{image?.previewUrl && <img className="harvest-form-preview" src={image.previewUrl} alt="Muonekano wa picha ya zao" />}</label>
      {imageError && <p className="harvest-form-error" role="alert">{imageError}</p>}
      <label className="harvest-field">Au weka kiungo cha picha<input type="url" value={form.image_url} onChange={update('image_url')} placeholder="https://..." /></label>
      <label className="harvest-field">Maelezo<textarea value={form.description} onChange={update('description')} maxLength={2000} rows="3" placeholder="Ubora, aina, au maelezo mengine ya mavuno..." /></label>
      {error && <p className="harvest-form-error" role="alert">{error}</p>}
      <div className="harvest-form-actions"><button type="button" className="harvest-secondary-button" onClick={onClose}>Ghairi</button><button type="submit" className="harvest-primary-button" disabled={submitting || Boolean(imageError)}>{submitting ? <><LoaderCircle className="harvest-spin" size={17} /> Inatuma...</> : <><Plus size={17} /> Weka Tangazo</>}</button></div>
    </form>
  </Modal>;
}

function OrderForm({ listing, user, onClose, onOrdered, setNotice }) {
  const [form, setForm] = useState({
    buyer_phone: user?.phone || '',
    buyer_region: '',
    requested_tons: '',
    offered_price_per_kg: String(listing.price_per_kg),
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const quantity = Number(form.requested_tons);
  const price = Number(form.offered_price_per_kg);
  const total = quantity > 0 && price > 0 ? quantity * 1000 * price : 0;

  const submit = async (event) => {
    event.preventDefault();
    if (quantity > Number(listing.quantity_tons)) {
      setError('Kiasi ulichoomba kinazidi mavuno yaliyopo.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await createHarvestOrder({
        listing_id: listing.id,
        buyer_phone: form.buyer_phone,
        buyer_region: form.buyer_region,
        requested_tons: quantity,
        offered_price_per_kg: price,
        notes: form.notes,
      });
      setNotice('Oda yako imetumwa kwa mkulima.');
      await onOrdered();
      onClose();
    } catch (requestError) {
      setError(requestErrorMessage(requestError, 'Imeshindikana kutuma oda.'));
    } finally {
      setSubmitting(false);
    }
  };

  return <Modal title={`Weka Oda: ${listing.crop_name}`} onClose={onClose}>
    <form className="harvest-form" onSubmit={submit}>
      <div className="order-stock-note"><Package size={17} /> Iliyopo: <strong>{Number(listing.quantity_tons).toLocaleString('sw-TZ')} tani</strong></div>
      <div className="harvest-order-contact"><span><strong>Mnunuzi:</strong> {user?.name || 'Mteja'}</span><span><strong>Simu:</strong> {user?.phone || form.buyer_phone || 'Jaza namba yako hapa chini'}</span></div>
      <label className="harvest-field">Kiasi unachohitaji (tani)<input type="number" min="0.001" max={listing.quantity_tons} step="0.001" value={form.requested_tons} onChange={(event) => setForm({ ...form, requested_tons: event.target.value })} required /></label>
      <label className="harvest-field">Bei unayopendekeza kwa kilo (TZS)<input type="number" min="0.01" step="0.01" value={form.offered_price_per_kg} onChange={(event) => setForm({ ...form, offered_price_per_kg: event.target.value })} required /></label>
      <label className="harvest-field">Mkoa wako<input value={form.buyer_region} onChange={(event) => setForm({ ...form, buyer_region: event.target.value })} required maxLength={120} /></label>
      {!user?.phone && <label className="harvest-field">Namba yako ya simu<input type="tel" value={form.buyer_phone} onChange={(event) => setForm({ ...form, buyer_phone: event.target.value })} required placeholder="+255..." /></label>}
      <label className="harvest-field">Ujumbe kwa mkulima<textarea rows="3" maxLength={2000} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
      <div className="harvest-order-total"><span>Jumla ya pendekezo</span><strong>{formatTzs(total)}</strong><small>Hesabu: tani × 1,000kg × bei kwa kilo</small></div>
      {error && <p className="harvest-form-error" role="alert">{error}</p>}
      <div className="harvest-form-actions"><button type="button" className="harvest-secondary-button" onClick={onClose}>Ghairi</button><button type="submit" className="harvest-primary-button" disabled={submitting || quantity <= 0 || quantity > Number(listing.quantity_tons)}>{submitting ? <><LoaderCircle className="harvest-spin" size={17} /> Inatuma...</> : <><ShoppingBag size={17} /> Tuma Oda</>}</button></div>
    </form>
  </Modal>;
}

function MyListings({ refreshKey, onChanged, onNotice }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchMyHarvestListings()
      .then((data) => {
        if (active) {
          setListings(data);
          setError('');
        }
      })
      .catch((requestError) => { if (active) setError(requestErrorMessage(requestError, 'Imeshindikana kupakia matangazo yako.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  const removeListing = async (listing) => {
    if (!window.confirm(`Una uhakika unataka kufuta tangazo la ${listing.crop_name}?`)) return;
    setWorkingId(listing.id);
    setError('');
    try {
      await deleteHarvestListing(listing.id);
      setListings((current) => current.filter((item) => item.id !== listing.id));
      onNotice('Tangazo limefutwa.');
      onChanged();
    } catch (requestError) {
      setError(requestErrorMessage(requestError, 'Imeshindikana kufuta tangazo.'));
    } finally {
      setWorkingId(null);
    }
  };

  return <section className="harvest-my-listings">
    <div className="harvest-section-heading"><div><p className="harvest-eyebrow"><span /> MATANGAZO YANGU</p><h2>Matangazo yako ya mavuno</h2><p>Simamia matangazo yako. Yanayopatikana tu bila historia ya oda yanaweza kufutwa.</p></div><div className="harvest-section-count"><strong>{listings.length}</strong><span>matangazo</span></div></div>
    {error && <p className="harvest-form-error" role="alert">{error}</p>}
    {loading ? <div className="harvest-empty-state"><LoaderCircle className="harvest-spin" size={24} /><strong>Inapakia matangazo yako...</strong></div>
      : listings.length === 0 ? <div className="harvest-empty-state"><Package size={32} /><strong>Bado hujaweka tangazo</strong><span>Tangaza mavuno yako ili wanunuzi waone na kuwasiliana nawe.</span></div>
        : <div className="harvest-listing-grid">{listings.map((listing) => <article className="harvest-listing-card" key={listing.id}>
          <ListingPhoto listing={listing} />
          <div className="harvest-listing-content">
            <div className="harvest-listing-title-row"><div><p className="harvest-card-kicker">Tangazo #{listing.id}</p><h3>{listing.crop_name}</h3></div><span className={`listing-status ${listing.status}`}>{listing.status === 'available' ? 'Linaendelea' : listing.status === 'reserved' ? 'Limehifadhiwa' : 'Limeuzwa'}</span></div>
            <div className="harvest-quantity"><Package size={17} /><strong>{Number(listing.quantity_tons).toLocaleString('sw-TZ')} Tani</strong><span>≈ {Number(listing.quantity_bags_100kg).toLocaleString('sw-TZ')} magunia</span></div>
            <p className="harvest-location"><MapPin size={15} /> {listing.region}, {listing.district}</p>
            <div className="harvest-card-actions listing-manage-actions">
              <span className="harvest-manage-price">{formatTzs(listing.price_per_kg)} / kg</span>
              {listing.status === 'available' && <button type="button" className="harvest-secondary-button" disabled={workingId === listing.id} onClick={() => removeListing(listing)}><Trash2 size={15} /> {workingId === listing.id ? 'Inafuta...' : 'Futa tangazo'}</button>}
            </div>
          </div>
        </article>)}</div>}
  </section>;
}

function OrderManagement({ onNotice, onChanged }) {
  const [direction, setDirection] = useState('incoming');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOrders(direction === 'incoming' ? await fetchIncomingHarvestOrders() : await fetchMyHarvestOrders());
    } catch (requestError) {
      setError(requestErrorMessage(requestError, 'Imeshindikana kupakia oda.'));
    } finally {
      setLoading(false);
    }
  }, [direction]);

  useEffect(() => {
    let active = true;
    const fetchOrders = direction === 'incoming' ? fetchIncomingHarvestOrders : fetchMyHarvestOrders;
    fetchOrders()
      .then((data) => { if (active) setOrders(data); })
      .catch((requestError) => { if (active) setError(requestErrorMessage(requestError, 'Imeshindikana kupakia oda.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [direction]);

  const decide = async (order, decision) => {
    setWorkingId(order.id);
    setError('');
    try {
      await decideHarvestOrder(order.id, decision);
      onNotice(decision === 'accepted' ? 'Oda imekubaliwa na kiasi kimepunguzwa kwenye tangazo.' : decision === 'cancelled' ? 'Oda imekataliwa.' : 'Oda imewekwa kuwa imekamilika.');
      await loadOrders();
      await onChanged();
    } catch (requestError) {
      setError(requestErrorMessage(requestError, 'Imeshindikana kusasisha oda.'));
    } finally {
      setWorkingId(null);
    }
  };

  const statusLabel = (status) => status === 'pending' ? 'Inasubiri' : status === 'accepted' ? 'Imekubaliwa' : status === 'completed' ? 'Imekamilika' : 'Imekataliwa';

  return <div className="harvest-order-management">
    <div className="harvest-tabs order-direction-tabs" role="tablist" aria-label="Aina za oda">
      <button type="button" role="tab" aria-selected={direction === 'incoming'} className={direction === 'incoming' ? 'active' : ''} onClick={() => { if (direction !== 'incoming') { setLoading(true); setDirection('incoming'); } }}>Oda nilizopokea</button>
      <button type="button" role="tab" aria-selected={direction === 'outgoing'} className={direction === 'outgoing' ? 'active' : ''} onClick={() => { if (direction !== 'outgoing') { setLoading(true); setDirection('outgoing'); } }}>Oda nilizoweka</button>
    </div>
    {loading ? <div className="harvest-empty-state"><LoaderCircle className="harvest-spin" size={23} /><strong>Inapakia oda zako...</strong></div>
      : error && orders.length === 0 ? <div className="harvest-empty-state error"><strong>{error}</strong><button className="harvest-secondary-button" type="button" onClick={loadOrders}>Jaribu tena</button></div>
        : orders.length === 0 ? <div className="harvest-empty-state"><ClipboardList size={34} /><strong>{direction === 'incoming' ? 'Hakuna oda mpya bado' : 'Bado hujaweka oda'}</strong><span>{direction === 'incoming' ? 'Oda za wanunuzi kwenye matangazo yako zitaonekana hapa.' : 'Oda utakazoweka kwa wakulima zitaonekana hapa.'}</span></div>
          : <div className="harvest-orders-list">
            {error && <p className="harvest-form-error" role="alert">{error}</p>}
            {orders.map((order) => <article className="harvest-order-card" key={order.id}>
              <div className="harvest-order-card-top"><div><p className="harvest-card-kicker">Oda #{order.id} · {new Date(order.created_at).toLocaleDateString('sw-TZ')}</p><h3>{order.listing?.crop_name || 'Zao'} · {Number(order.requested_tons).toLocaleString('sw-TZ')} tani</h3></div><span className={`order-status ${order.status}`}>{statusLabel(order.status)}</span></div>
              {direction === 'incoming'
                ? <div className="harvest-order-details"><span><strong>Mteja:</strong> {order.buyer_name}</span><a href={`tel:${order.buyer_phone}`}><Phone size={14} /> {order.buyer_phone}</a><span><strong>Mkoa:</strong> {order.buyer_region}</span><span><strong>Bei:</strong> {formatTzs(order.offered_price_per_kg)}/kg</span><strong className="order-total">{formatTzs(order.total_amount)}</strong></div>
                : <div className="harvest-order-details"><span><strong>Mkulima:</strong> {order.listing?.farmer_name || 'Mkulima'}</span>{order.listing?.farmer_phone && <a href={`tel:${order.listing.farmer_phone}`}><Phone size={14} /> {order.listing.farmer_phone}</a>}<span><strong>Eneo:</strong> {order.listing?.region || '—'}</span><span><strong>Bei:</strong> {formatTzs(order.offered_price_per_kg)}/kg</span><strong className="order-total">{formatTzs(order.total_amount)}</strong></div>}
              {order.notes && <p className="harvest-order-notes">{order.notes}</p>}
              {direction === 'incoming' && <div className="harvest-order-actions">
                {order.status === 'pending' && <><button type="button" className="harvest-primary-button" disabled={workingId === order.id} onClick={() => decide(order, 'accepted')}><Check size={16} /> Kubali Oda</button><button type="button" className="harvest-secondary-button" disabled={workingId === order.id} onClick={() => decide(order, 'cancelled')}>Kataa</button></>}
                {order.status === 'accepted' && <button type="button" className="harvest-primary-button" disabled={workingId === order.id} onClick={() => decide(order, 'completed')}><Check size={16} /> Weka imekamilika</button>}
              </div>}
            </article>)}
          </div>}
  </div>;
}

export default function HarvestMarketplace({ dashboardMode = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [minimumTons, setMinimumTons] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const initialTab = ['market', 'listings', 'orders'].includes(requestedTab) ? requestedTab : 'market';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [listingModal, setListingModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [notice, setNotice] = useState('');
  const [listingRefreshKey, setListingRefreshKey] = useState(0);
  const requestedListingId = new URLSearchParams(location.search).get('listingId');
  const linkedListing = dashboardMode && requestedListingId
    ? listings.find((item) => String(item.id) === requestedListingId)
    : null;
  const activeOrderListing = selectedListing || linkedListing;

  const loadListings = useCallback(async () => {
    try {
      const data = await fetchPublicHarvestListings();
      setListings(data);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Imeshindikana kupakia matangazo ya mavuno.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    fetchPublicHarvestListings()
      .then((data) => {
        if (active) {
          setListings(data);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Imeshindikana kupakia matangazo ya mavuno.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const crops = useMemo(() => [...new Set(listings.map((item) => item.crop_name).filter(Boolean))].sort(), [listings]);
  const regions = useMemo(() => [...new Set(listings.map((item) => item.region).filter(Boolean))].sort(), [listings]);
  const filteredListings = useMemo(() => listings.filter((listing) => (
    (!cropFilter || listing.crop_name === cropFilter)
    && (!regionFilter || listing.region === regionFilter)
    && (!minimumTons || Number(listing.quantity_tons) >= Number(minimumTons))
    && (!verifiedOnly || listing.is_verified)
  )), [cropFilter, listings, minimumTons, regionFilter, verifiedOnly]);

  const requireLogin = (tab, listingId) => {
    const listingQuery = listingId ? `&listingId=${encodeURIComponent(listingId)}` : '';
    navigate('/login', { state: { from: `/dashboard/marketplace?tab=${tab}${listingQuery}` } });
  };
  const openPostForm = () => {
    if (dashboardMode) {
      setListingModal(true);
    } else if (user) {
      navigate('/dashboard/marketplace?tab=listings');
    } else {
      requireLogin('listings');
    }
  };
  const openOrderForm = (listing) => {
    if (dashboardMode) {
      setSelectedListing(listing);
    } else if (user) {
      navigate(`/dashboard/marketplace?tab=market&listingId=${encodeURIComponent(listing.id)}`);
    } else {
      requireLogin('market', listing.id);
    }
  };
  const refreshAfterListingChange = async () => {
    await loadListings();
    setListingRefreshKey((current) => current + 1);
  };
  const retryListings = () => {
    setLoading(true);
    loadListings();
  };

  const feed = <section className="harvest-main-section" id="harvest-content">
    <div className="harvest-section-heading"><div><p className="harvest-eyebrow"><span /> SOKO LA MAVUNO</p><h2>Mazao yaliyopo</h2><p>Chuja kwa zao na eneo, kisha wasiliana au tuma oda moja kwa moja.</p></div><div className="harvest-section-count"><strong>{filteredListings.length}</strong><span>matangazo</span></div></div>
    <div className="harvest-filters">
      <label><span>Zao</span><select value={cropFilter} onChange={(event) => setCropFilter(event.target.value)}><option value="">Mazao yote</option>{crops.map((crop) => <option key={crop}>{crop}</option>)}</select></label>
      <label><span>Mkoa</span><select value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)}><option value="">Mikoa yote</option>{regions.map((region) => <option key={region}>{region}</option>)}</select></label>
      <label><span>Kiasi cha chini (tani)</span><input type="number" min="0" step="0.1" value={minimumTons} onChange={(event) => setMinimumTons(event.target.value)} placeholder="Mfano: 1" /></label>
      <label className="harvest-verified-filter"><input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} /><span><ShieldCheck size={16} /> Wakulima waliothibitishwa</span></label>
    </div>
    {loading && <div className="harvest-empty-state"><LoaderCircle className="harvest-spin" size={25} /><strong>Inapakia mavuno...</strong></div>}
    {!loading && error && <div className="harvest-empty-state error"><strong>{error}</strong><button type="button" className="harvest-secondary-button" onClick={retryListings}>Jaribu tena</button></div>}
    {!loading && !error && filteredListings.length === 0 && <div className="harvest-empty-state"><Search size={32} /><strong>Hakuna tangazo linalolingana na vichujio</strong><span>Jaribu kuchagua mkoa au zao tofauti.</span></div>}
    {!loading && !error && filteredListings.length > 0 && <div className="harvest-listing-grid">{filteredListings.map((listing) => <ListingCard key={listing.id} listing={listing} onOrder={openOrderForm} />)}</div>}
  </section>;

  const dashboardView = <DashboardLayout breadcrumb="Soko la Wakulima" activeAction="marketplace">
    <div className="harvest-marketplace harvest-dashboard">
      <div className="harvest-dashboard-heading"><div><p className="harvest-eyebrow"><span /> SOKO LA WAKULIMA</p><h1>Karibu, {user?.name || 'Mkulima'}</h1><p>Nunua, uza mavuno, na fuatilia oda zako sehemu moja.</p></div><Link className="harvest-dashboard-public-link" to="/marketplace">Angalia ukurasa wa umma</Link></div>
      {notice && <div className="harvest-toast" role="status"><Check size={17} /> {notice}<button type="button" onClick={() => setNotice('')} aria-label="Funga"><X size={16} /></button></div>}
      <div className="harvest-tabs dashboard-marketplace-tabs" role="tablist" aria-label="Sehemu za Soko la Wakulima">
        <button type="button" role="tab" aria-selected={activeTab === 'market'} className={activeTab === 'market' ? 'active' : ''} onClick={() => setActiveTab('market')}><ShoppingBag size={16} /> Soko Lote</button>
        <button type="button" role="tab" aria-selected={activeTab === 'listings'} className={activeTab === 'listings' ? 'active' : ''} onClick={() => setActiveTab('listings')}><Plus size={16} /> Tangaza Mavuno</button>
        <button type="button" role="tab" aria-selected={activeTab === 'orders'} className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}><ClipboardList size={16} /> Oda Zangu</button>
      </div>
      {activeTab === 'market' && feed}
      {activeTab === 'listings' && <section className="harvest-main-section dashboard-listings-section">
        <div className="harvest-post-panel"><div><p className="harvest-eyebrow"><span /> TANGAZA MAVUNO</p><h2>Una mavuno ya kuuza?</h2><p>Weka tangazo lenye picha, kiasi na bei ili wanunuzi wakupate moja kwa moja.</p></div><button type="button" className="harvest-primary-button" onClick={openPostForm}><Plus size={17} /> Tangaza Mavuno Yako</button></div>
        <MyListings refreshKey={listingRefreshKey} onChanged={refreshAfterListingChange} onNotice={setNotice} />
      </section>}
      {activeTab === 'orders' && <section className="harvest-main-section dashboard-orders-section">
        <div className="harvest-section-heading"><div><p className="harvest-eyebrow"><span /> USIMAMIZI WA ODA</p><h2>Oda Zangu</h2><p>Simamia oda ulizopokea au fuatilia ulizoweka kwa wakulima.</p></div></div>
        <OrderManagement onNotice={setNotice} onChanged={loadListings} />
      </section>}
      {listingModal && <ListingForm user={user} onClose={() => setListingModal(false)} onCreated={refreshAfterListingChange} setNotice={setNotice} />}
      {activeOrderListing && <OrderForm listing={activeOrderListing} user={user} onClose={() => { setSelectedListing(null); if (requestedListingId) navigate('/dashboard/marketplace?tab=market', { replace: true }); }} onOrdered={loadListings} setNotice={setNotice} />}
    </div>
  </DashboardLayout>;

  if (dashboardMode) return dashboardView;

  return <main className="harvest-marketplace">
    <header className="harvest-header">
      <Link to="/" className="harvest-brand"><span><Package size={19} /></span>Kilimo <b>Cha Kisasa</b></Link>
      <nav className="harvest-nav" aria-label="Urambazaji wa soko">
        <Link to="/soko-na-fursa">Bei za Masoko</Link>
        <Link to="/marketplace" aria-current="page">Soko la Wakulima</Link>
        {user ? <Link to="/dashboard/marketplace">Dashboard</Link> : <Link to="/login" state={{ from: '/dashboard/marketplace' }}>Ingia</Link>}
      </nav>
      <button type="button" className="harvest-post-button" onClick={openPostForm}><Plus size={17} /> Tangaza Mavuno Yako</button>
    </header>
    <section className="harvest-hero">
      <div className="harvest-hero-content">
        <p className="harvest-eyebrow"><span /> BIASHARA YA MOJA KWA MOJA</p>
        <h1>Soko la Wakulima</h1>
        <p>Nunua moja kwa moja kutoka kwa mkulima. Uza mavuno yako kwa uwazi, bila hatua zisizo za lazima.</p>
        <div className="harvest-hero-actions"><button type="button" onClick={openPostForm}><Plus size={17} /> Tangaza Mavuno Yako</button><a href="#harvest-content"><Search size={16} /> Angalia Mazao</a></div>
      </div>
      <div className="harvest-hero-art" aria-hidden="true"><div className="harvest-art-circle"><ShoppingBag size={78} strokeWidth={1.1} /></div><span className="harvest-art-leaf leaf-one">✦</span><span className="harvest-art-leaf leaf-two">✦</span></div>
    </section>
    {notice && <div className="harvest-toast" role="status"><Check size={17} /> {notice}<button type="button" onClick={() => setNotice('')} aria-label="Funga"><X size={16} /></button></div>}
    {feed}
    <footer className="harvest-footer"><div><Link to="/" className="harvest-brand"><span><Package size={17} /></span>Kilimo <b>Cha Kisasa</b></Link><p>Biashara ya mavuno, moja kwa moja kutoka shambani.</p></div><div><Link to="/soko-na-fursa">Taarifa za masoko</Link><span>·</span><a href="#harvest-content">Rudi kwenye matangazo</a></div></footer>
  </main>;
}
