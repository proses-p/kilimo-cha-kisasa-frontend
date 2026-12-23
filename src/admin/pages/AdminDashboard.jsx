import { useCallback, useEffect, useState } from 'react';
import { Activity, BadgeCheck, HandCoins, RefreshCw, Users } from 'lucide-react';
import { fetchControlCenterOverview, syncKcpPrices } from '../../services/adminApi';
import {
  AdminButton,
  AdminLoading,
  AdminNotice,
  PageHeader,
} from '../components/controlCenterUi';
import { controlStyles, formatTzs } from '../components/controlCenterUtils';

const numberFormat = new Intl.NumberFormat('sw-TZ');

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const response = await fetchControlCenterOverview();
      setOverview(response.data.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia muhtasari wa jukwaa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchControlCenterOverview()
      .then((response) => {
        if (!active) return;
        setOverview(response.data.data);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia muhtasari wa jukwaa.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const refreshPrices = async () => {
    setWorking(true);
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const response = await syncKcpPrices();
      setNotice(response.data.message || 'Bei zimesasishwa.');
      await loadOverview();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kusasisha bei za soko.');
    } finally {
      setWorking(false);
      setLoading(false);
    }
  };

  const cards = overview ? [
    { label: 'Wakulima', value: numberFormat.format(overview.farmers_count), icon: Users },
    { label: 'Wakusanyaji', value: numberFormat.format(overview.collectors_count), icon: HandCoins },
    { label: 'Vyama vilivyoidhinishwa', value: numberFormat.format(overview.verified_cooperatives_count), icon: BadgeCheck },
    { label: 'Magunia yaliyokusanywa', value: numberFormat.format(overview.total_bags), icon: Activity },
    { label: 'Thamani ya makadirio', value: formatTzs(overview.estimated_value_tzs), icon: HandCoins },
  ] : [];

  return <section style={controlStyles.page}>
    <PageHeader
      title="Muhtasari Mkuu"
      subtitle="Hali ya sasa ya shughuli na takwimu muhimu za jukwaa."
      action={<AdminButton onClick={refreshPrices} disabled={working}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><RefreshCw size={16} />{working ? 'Inasasisha...' : 'Sasisha Bei Sasa'}</span>
      </AdminButton>}
    />
    <AdminNotice error={Boolean(error)}>{error || notice}</AdminNotice>
    {loading ? <AdminLoading /> : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
      {cards.map(({ label, value, icon: Icon }) => <article key={label} style={{ ...controlStyles.panel, padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#54806a' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>{label}</span>
          <Icon size={20} color="#07834f" />
        </div>
        <strong style={{ display: 'block', marginTop: 16, color: '#124c34', fontSize: 24 }}>{value}</strong>
      </article>)}
    </div>}

    <section style={controlStyles.panel}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#124c34', fontSize: 18 }}>Usasishaji wa Bei</h2>
          <p style={{ margin: '6px 0 0', color: '#688075', fontSize: 13 }}>
            Tarehe ya mwisho ya rekodi ya soko: {overview?.latest_kcp_recorded_at || 'Hakuna rekodi'}
          </p>
        </div>
        <AdminButton secondary onClick={loadOverview}>Pakia Upya</AdminButton>
      </div>
    </section>

    <section style={controlStyles.panel}>
      <h2 style={{ margin: '0 0 14px', color: '#124c34', fontSize: 18 }}>Shughuli za Hivi Karibuni</h2>
      {overview?.recent_activities?.length ? <div style={{ display: 'grid', gap: 10 }}>
        {overview.recent_activities.map((activity, index) => <article key={`${activity.activity_type}-${activity.occurred_at}-${index}`}
          style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, .35fr) minmax(0, 1fr) auto', gap: 12, alignItems: 'start', padding: '11px 0', borderTop: '1px solid #edf3ef' }}>
          <span style={{ color: '#087548', fontWeight: 700, fontSize: 12 }}>{activity.activity_type}</span>
          <span style={{ color: '#365347', fontSize: 13 }}><strong>{activity.title}</strong>{activity.detail ? ` · ${activity.detail}` : ''}</span>
          <time style={{ color: '#81958b', fontSize: 12, whiteSpace: 'nowrap' }}>{activity.occurred_at ? new Date(activity.occurred_at).toLocaleString('sw-TZ') : '—'}</time>
        </article>)}
      </div> : <p style={{ color: '#688075', margin: 0 }}>Bado hakuna shughuli za hivi karibuni.</p>}
    </section>
  </section>;
}
