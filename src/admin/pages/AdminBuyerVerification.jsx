import { useEffect, useState } from 'react';
import api from '../../api/axios';

const swahiliStatus = {
  pending_verification: 'Inasubiri ukaguzi',
  under_review: 'Inakaguliwa',
  verified: 'Imethibitishwa',
  rejected: 'Imekataliwa',
  suspended: 'Imesimamishwa',
};

export default function AdminBuyerVerification() {
  const [buyers, setBuyers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/buyers');
      setBuyers(response.data.data.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia wanunuzi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const decide = async (buyer, status) => {
    const notes = window.prompt('Maelezo ya ukaguzi', '');
    if (notes === null) return;
    try {
      await api.patch(`/admin/buyers/${buyer.id}/verification`, { status, notes });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kusasisha uamuzi.');
    }
  };

  return <section>
    <h1 style={{ fontSize: 22, marginBottom: 18 }}>Ukaguzi wa Wanunuzi</h1>
    {error && <p style={{ padding: 12, background: '#fef2f2', color: '#b42318', borderRadius: 8 }}>{error}</p>}
    {loading ? <p>Inapakia...</p> : buyers.length === 0 ? <p>Hakuna maombi ya mnunuzi.</p> : <div style={{ display: 'grid', gap: 10 }}>
      {buyers.map((buyer) => <article key={buyer.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, padding: 16, background: '#fff', border: '1px solid #e5ece5', borderRadius: 10 }}>
        <div><strong>{buyer.business_name}</strong><div style={{ color: '#708078', fontSize: 12, marginTop: 5 }}>{buyer.business_category} · {buyer.region}, {buyer.district}</div><div style={{ color: '#047857', fontSize: 12, marginTop: 6 }}>{swahiliStatus[buyer.verification_status] || buyer.verification_status}</div></div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {buyer.verification_status !== 'under_review' && <button onClick={() => decide(buyer, 'under_review')}>Weka Kukaguliwa</button>}
          {buyer.verification_status !== 'verified' && <button onClick={() => decide(buyer, 'verified')}>Thibitisha</button>}
          {buyer.verification_status !== 'rejected' && <button onClick={() => decide(buyer, 'rejected')}>Kataa</button>}
          {buyer.verification_status !== 'suspended' && <button onClick={() => decide(buyer, 'suspended')}>Simamisha</button>}
        </div>
      </article>)}
    </div>}
  </section>;
}
