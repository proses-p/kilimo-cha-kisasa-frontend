import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Bot, CloudSun, ChevronRight, LayoutDashboard, Leaf, LogOut, Menu, Store,
    MessageCircle, Sparkles, Sprout, Sun, Tractor, UserRound, X
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import NotificationBell from './NotificationBell';
import '../pages/Dashboard.css';

const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, action: 'dashboard' },
    { label: 'Soko la Wakulima', icon: Store, action: 'cooperative-market' },
    { label: 'Kijiwe cha Wakulima', icon: MessageCircle, action: 'kijiwe' },
    { label: 'My Farms', icon: Tractor, action: 'farms' },
    { label: 'Crops', icon: Sprout, action: 'crops', soon: true },
    { label: 'Weather', icon: CloudSun, action: 'weather' },
    { label: 'AI Assistant', icon: Bot, action: 'assistant' },
];

export default function DashboardLayout({
    children,
    breadcrumb = 'Dashboard',
    activeAction = 'dashboard',
    shellClassName = '',
    mainClassName = '',
    contentClassName = '',
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const firstName = user?.name?.split(' ')[0] || 'Mkulima';
    const go = action => {
        setSidebarOpen(false);
        if (action === 'farms') navigate('/farms');
        if (action === 'dashboard') navigate('/dashboard');
        if (action === 'marketplace') navigate('/dashboard/marketplace');
        if (action === 'cooperative-market') navigate('/dashboard/soko-ushirika');
        if (action === 'kijiwe') navigate('/kijiwe');
        if (action === 'weather') navigate('/weather');
        if (action === 'assistant') navigate('/ai-assistant');
    };
    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };
    const content = typeof children === 'function'
        ? children({ openSidebar: () => setSidebarOpen(true) })
        : children;

    return <div className={`dashboard-shell ${shellClassName}`.trim()}>
        <button className={`dashboard-overlay ${sidebarOpen ? 'visible' : ''}`} aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />
        <aside className={`dashboard-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
            <div className="sidebar-brand"><span className="brand-icon"><Leaf size={19} /></span><span>Kilimo <b>Smart</b></span><button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={19} /></button></div>
            <div className="sidebar-label">Workspace</div>
            <nav className="sidebar-nav" aria-label="Dashboard navigation">{navItems.map(({ label, icon: Icon, action, soon }) => <button key={label} className={`sidebar-link ${action === activeAction ? 'active' : ''}`} onClick={() => go(action)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{soon && <small>Soon</small>}</button>)}</nav>
            <div className="sidebar-spacer" />
            <div className="sidebar-tip"><div className="tip-sun"><Sun size={17} /></div><strong>Good farming starts with good insight.</strong><span>Keep your farm details up to date for better recommendations.</span></div>
            <button className="sidebar-link sidebar-profile"><span className="profile-avatar">{firstName.charAt(0)}</span><span className="profile-copy"><b>{user?.name || 'Mkulima'}</b><small>Farm owner</small></span><UserRound size={16} /></button>
            <button className="sidebar-logout" onClick={handleLogout}><LogOut size={17} /> Log out</button>
        </aside>
        <main className={`dashboard-main ${mainClassName}`.trim()}>
            <header className="dashboard-topbar">
                <button className="mobile-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
                <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><b>{breadcrumb}</b></div>
                <div className="topbar-actions">
                    <span className="topbar-date">Friday, 11 September 2026</span>
                    <button className="ai-chat-trigger" onClick={() => navigate('/ai-assistant')} aria-label="Uliza AI">
                        <Sparkles size={16} aria-hidden="true" /> <span>Uliza AI</span>
                    </button>
                    <div className="notification-wrap"><NotificationBell /></div>
                    <button className="topbar-avatar" aria-label="Open profile">{firstName.charAt(0)}</button>
                </div>
            </header>
            <div className={`dashboard-content ${contentClassName}`.trim()}>{content}</div>
        </main>
    </div>;
}
