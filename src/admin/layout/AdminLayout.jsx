import { useState } from 'react';
import { NavLink, Navigate, Outlet } from 'react-router-dom';
import {
  BadgeCheck,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Handshake,
  LayoutDashboard,
  Leaf,
  Menu,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import BrandLeafLoader from '../../components/BrandLeafLoader';
import NotificationBell from '../../components/NotificationBell';

const navigation = [
  { to: '/admin/dashboard', label: 'Muhtasari Mkuu', icon: LayoutDashboard },
  { to: '/admin/cooperatives', label: 'Vyama vya Ushirika', icon: Handshake },
  { to: '/admin/users', label: 'Watumiaji na Majukumu', icon: Users },
  { to: '/admin/communities', label: 'Vijiwe na Jamii', icon: Leaf },
  { to: '/admin/experts', label: 'Wataalamu', icon: BadgeCheck },
  { to: '/admin/market', label: 'Bei na Nauli', icon: ChartNoAxesCombined },
];

export default function AdminLayout() {
  const { user, loading } = useAuth();
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const expanded = pinned || hovered;

  if (loading) return <main style={{ padding: 40 }}><BrandLeafLoader label="Inathibitisha akaunti..." /></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin' || !user.is_active) return <Navigate to="/dashboard" replace />;

  return <div style={{ minHeight: '100vh', display: 'flex', background: '#f5faf6', color: '#18352a' }}>
    <aside style={{
      width: expanded ? 252 : 78,
      flex: '0 0 auto',
      minHeight: '100vh',
      padding: 12,
      position: 'sticky',
      top: 0,
      alignSelf: 'flex-start',
      background: '#0f5135',
      color: '#fff',
      transition: 'width 180ms ease',
      zIndex: 2,
    }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, padding: '0 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden', whiteSpace: 'nowrap' }}>
          <Leaf size={24} />
          {expanded && <strong>Udhibiti wa Jukwaa</strong>}
        </div>
        <button type="button" aria-label={pinned ? 'Funga menyu' : 'Panua menyu'} onClick={() => setPinned((value) => !value)}
          style={{ border: 0, background: 'transparent', color: '#fff', cursor: 'pointer', padding: 6 }}>
          {pinned ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>
      <nav aria-label="Menyu ya usimamizi" style={{ display: 'grid', gap: 6, marginTop: 24 }}>
        {navigation.map(({ to, label, icon: Icon }) => <NavLink
          key={to}
          to={to}
          title={!expanded ? label : undefined}
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: 13,
            minHeight: 46,
            padding: '0 13px',
            borderRadius: 11,
            color: '#f2fff7',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            background: isActive ? 'rgba(255,255,255,.17)' : 'transparent',
            fontWeight: isActive ? 700 : 500,
          })}
        >
          <Icon size={20} />
          {expanded && <span>{label}</span>}
        </NavLink>)}
      </nav>
    </aside>
    <div style={{ flex: 1, minWidth: 0 }}>
      <header style={{
        minHeight: 64,
        padding: '12px clamp(16px, 3vw, 36px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: '#fff',
        borderBottom: '1px solid #e3eee7',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#155b3b', fontWeight: 700 }}>
          <Menu size={19} /> Kituo cha Usimamizi
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <NotificationBell />
          <span style={{ color: '#5a7367', fontSize: 13 }}>{user.name}</span>
        </div>
      </header>
      <main style={{ maxWidth: 1600, margin: '0 auto', padding: 'clamp(18px, 3vw, 36px)' }}>
        <Outlet />
      </main>
    </div>
  </div>;
}
