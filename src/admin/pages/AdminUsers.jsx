import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, UserRoundCog } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import {
  assignControlCenterUserRole,
  fetchControlCenterUsers,
  fetchVerifiedCooperatives,
  setControlCenterUserStatus,
} from '../../services/adminApi';
import {
  AdminButton,
  AdminLoading,
  AdminNotice,
  PageHeader,
} from '../components/controlCenterUi';
import { controlStyles } from '../components/controlCenterUtils';

const fieldStyle = controlStyles.input;

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [cooperatives, setCooperatives] = useState([]);
  const [filters, setFilters] = useState({ q: '', role: '', region: '' });
  const [appliedFilters, setAppliedFilters] = useState({ q: '', role: '', region: '' });
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1 });
  const [page, setPage] = useState(1);
  const [roles, setRoles] = useState({});
  const [cooperativeIds, setCooperativeIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      const response = await fetchControlCenterUsers({ ...appliedFilters, page, per_page: 25 });
      const paginator = response.data.data;
      setUsers(paginator.data || []);
      setPagination({ current_page: paginator.current_page, last_page: paginator.last_page });
      setError('');
      setRoles((current) => Object.fromEntries((paginator.data || []).map((item) => [
        item.id,
        current[item.id] || (item.role === 'user' ? 'farmer' : item.role),
      ])));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kupakia orodha ya watumiaji.');
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    let active = true;
    fetchControlCenterUsers({ ...appliedFilters, page, per_page: 25 })
      .then((response) => {
        if (!active) return;
        const paginator = response.data.data;
        setUsers(paginator.data || []);
        setPagination({ current_page: paginator.current_page, last_page: paginator.last_page });
        setRoles((current) => Object.fromEntries((paginator.data || []).map((item) => [
          item.id,
          current[item.id] || (item.role === 'user' ? 'farmer' : item.role),
        ])));
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Imeshindikana kupakia orodha ya watumiaji.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [appliedFilters, page]);

  useEffect(() => {
    fetchVerifiedCooperatives()
      .then((response) => setCooperatives(response.data.data || []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Imeshindikana kupakia vyama vya ushirika.'));
  }, []);

  const assignRole = async (target) => {
    const role = roles[target.id] || (target.role === 'user' ? 'farmer' : target.role);
    const cooperative_id = cooperativeIds[target.id];
    if (role === 'collector' && !cooperative_id) {
      setError('Chagua ushirika uliothibitishwa kabla ya kumpa mtumiaji jukumu la mkusanyaji.');
      return;
    }
    setWorking(target.id);
    setError('');
    setNotice('');
    try {
      await assignControlCenterUserRole(target.id, { role, cooperative_id: role === 'collector' ? cooperative_id : null });
      setNotice(role === 'collector'
        ? 'Jukumu limewekwa; uanachama unasubiri mtumiaji akubali sheria za ushirika.'
        : 'Jukumu la mtumiaji limesasishwa.');
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kubadilisha jukumu.');
    } finally {
      setWorking(null);
    }
  };

  const toggleStatus = async (target) => {
    setWorking(target.id);
    setError('');
    setNotice('');
    try {
      await setControlCenterUserStatus(target.id, { is_active: !target.is_active });
      setNotice(target.is_active ? 'Akaunti imesimamishwa.' : 'Akaunti imewashwa tena.');
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Imeshindikana kubadilisha hali ya akaunti.');
    } finally {
      setWorking(null);
    }
  };

  const search = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  return <section style={controlStyles.page}>
    <PageHeader title="Watumiaji na Majukumu" subtitle="Tafuta akaunti, pangia jukumu na dhibiti hali ya akaunti." />
    <AdminNotice error={Boolean(error)}>{error || notice}</AdminNotice>
    <form onSubmit={search} style={{ ...controlStyles.panel, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, alignItems: 'end' }}>
      <label style={controlStyles.label}>Tafuta jina, barua pepe au simu<input style={fieldStyle} value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} /></label>
      <label style={controlStyles.label}>Jukumu<select style={fieldStyle} value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })}>
        <option value="">Majukumu yote</option><option value="farmer">Mkulima</option><option value="collector">Mkusanyaji</option><option value="admin">Msimamizi</option><option value="bwana_shamba">Mtaalamu</option>
      </select></label>
      <label style={controlStyles.label}>Mkoa<input style={fieldStyle} value={filters.region} onChange={(event) => setFilters({ ...filters, region: event.target.value })} /></label>
      <AdminButton type="submit"><span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Search size={16} />Tafuta</span></AdminButton>
    </form>

    {loading ? <AdminLoading label="Inapakia watumiaji..." /> : <div style={controlStyles.tableWrap}>
      <table style={controlStyles.table}>
        <thead><tr>{['Mtumiaji', 'Mawasiliano', 'Mkoa', 'Ushirika', 'Jukumu', 'Hali', 'Vitendo'].map((title) => <th key={title} style={controlStyles.th}>{title}</th>)}</tr></thead>
        <tbody>
          {users.length === 0 ? <tr><td style={controlStyles.td} colSpan={7}>Hakuna watumiaji waliopatikana.</td></tr> : users.map((item) => {
            const currentRole = item.role === 'user' ? 'farmer' : item.role;
            const protectedAccount = item.role === 'admin' || item.id === currentUser?.id;
            return <tr key={item.id}>
              <td style={controlStyles.td}><strong>{item.name}</strong><div style={{ color: '#789084', fontSize: 11 }}>#{item.id}</div></td>
              <td style={controlStyles.td}>{item.email || '—'}<div>{item.phone || '—'}</div></td>
              <td style={controlStyles.td}>{item.region || '—'}</td>
              <td style={controlStyles.td}>{item.cooperatives?.length ? item.cooperatives.map((cooperative) => (
                `${cooperative.name}${cooperative.status === 'pending' ? ' (inasubiri kukubali sheria)' : ''}`
              )).join(', ') : 'Hajajiunga na kikundi'}</td>
              <td style={controlStyles.td}>
                {['farmer', 'user', 'collector'].includes(item.role) ? <div style={{ display: 'grid', gap: 7, minWidth: 150 }}>
                  <select style={fieldStyle} value={roles[item.id] || currentRole} onChange={(event) => setRoles({ ...roles, [item.id]: event.target.value })}>
                    <option value="farmer">Mkulima</option><option value="collector">Mkusanyaji</option>
                  </select>
                  {(roles[item.id] || currentRole) === 'collector' && <select style={fieldStyle} value={cooperativeIds[item.id] || ''} onChange={(event) => setCooperativeIds({ ...cooperativeIds, [item.id]: event.target.value })}>
                    <option value="">Chagua ushirika</option>
                    {cooperatives.map((cooperative) => <option key={cooperative.id} value={cooperative.id}>{cooperative.name}</option>)}
                  </select>}
                  <AdminButton secondary disabled={working === item.id || protectedAccount} onClick={() => assignRole(item)}>
                    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><UserRoundCog size={14} />Weka jukumu</span>
                  </AdminButton>
                </div> : <span style={{ color: '#087548', fontWeight: 700 }}>
                  {item.role === 'admin' ? 'Msimamizi' : ['bwana_shamba', 'agronomist'].includes(item.role) ? 'Mtaalamu' : item.role === 'extension_officer' ? 'Afisa Ugani' : item.role}
                </span>}
              </td>
              <td style={controlStyles.td}><span style={{ color: item.is_active ? '#087548' : '#a92c24', fontWeight: 700 }}>{item.is_active ? 'Imewashwa' : 'Imesimamishwa'}</span></td>
              <td style={controlStyles.td}>
                <AdminButton secondary disabled={working === item.id || protectedAccount} onClick={() => toggleStatus(item)}>
                  {item.is_active ? 'Simamisha' : 'Washa tena'}
                </AdminButton>
                {protectedAccount && item.role !== 'admin' && <div style={{ marginTop: 6, color: '#84968d', fontSize: 11 }}><ShieldCheck size={12} /> Akaunti yako</div>}
              </td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>}
    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
      <span style={{ color: '#688075', fontSize: 13 }}>Ukurasa {pagination.current_page} kati ya {pagination.last_page}</span>
      <AdminButton secondary disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Nyuma</AdminButton>
      <AdminButton secondary disabled={page >= pagination.last_page || loading} onClick={() => setPage((value) => value + 1)}>Mbele</AdminButton>
    </div>
  </section>;
}
