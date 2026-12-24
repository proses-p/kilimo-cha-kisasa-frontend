import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Handshake,
  Leaf,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Scale,
  UserRoundPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import BrandLeafLoader from './BrandLeafLoader';
import './NotificationBell.css';

const iconByType = {
  new_user: UserRoundPlus,
  cooperative_member_joined: Handshake,
  harvest_submitted: PackageCheck,
  harvest_verified: Scale,
  settlement_published: Wallet,
  kijiwe_reply: MessageCircle,
  expert_response: Leaf,
  sync_completed: RefreshCw,
  sync_failed: AlertTriangle,
  announcement: Bell,
};

function relativeTime(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'Muda usiojulikana';
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (elapsedMinutes === 0) return 'Sasa hivi';
  if (elapsedMinutes < 60) {
    return `Dakika ${elapsedMinutes} ${elapsedMinutes === 1 ? 'iliyopita' : 'zilizopita'}`;
  }
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `Saa ${elapsedHours} ${elapsedHours === 1 ? 'iliyopita' : 'zilizopita'}`;
  }
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `Siku ${elapsedDays} ${elapsedDays === 1 ? 'iliyopita' : 'zilizopita'}`;
}

function internalActionUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  const url = new URL(value, window.location.origin);
  return url.origin === window.location.origin
    ? `${url.pathname}${url.search}${url.hash}`
    : null;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(Array.isArray(response.data?.data) ? response.data.data : []);
      setUnreadCount(Number(response.data?.unread_count || 0));
      setError('');
    } catch {
      setError('Imeshindikana kupakia taarifa mpya. Tafadhali jaribu tena.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadNotifications);
    const interval = window.setInterval(() => void loadNotifications(), 25000);
    const refreshOnFocus = () => void loadNotifications();
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [loadNotifications]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) setShow(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const markAllRead = async () => {
    if (unreadCount === 0 || working) return;
    const now = new Date().toISOString();
    setWorking(true);
    setNotifications((current) => current.map((notification) => (
      notification.read_at ? notification : { ...notification, read_at: now }
    )));
    setUnreadCount(0);
    try {
      await api.post('/notifications/read-all');
      setError('');
    } catch {
      await loadNotifications();
      setError('Imeshindikana kuweka taarifa zote kuwa zimesomwa.');
    } finally {
      setWorking(false);
    }
  };

  const openNotification = async (notification) => {
    if (working) return;
    if (!notification.read_at) {
      const now = new Date().toISOString();
      setNotifications((current) => current.map((item) => (
        item.id === notification.id ? { ...item, read_at: now } : item
      )));
      setUnreadCount((count) => Math.max(0, count - 1));
      try {
        await api.post(`/notifications/${encodeURIComponent(notification.id)}/read`);
        setError('');
      } catch {
        await loadNotifications();
        setError('Taarifa haikuweza kuwekwa kuwa imesomwa. Jaribu tena.');
        return;
      }
    }
    setShow(false);
    const target = internalActionUrl(notification.action_url);
    if (target) navigate(target);
  };

  return (
    <div className="notification-bell" ref={panelRef}>
      <button
        type="button"
        className="notification-button"
        onClick={() => setShow((current) => !current)}
        aria-label={`Fungua taarifa, ${unreadCount} hazijasomwa`}
        aria-expanded={show}
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
      </button>
      {show && (
        <section className="notification-panel" aria-label="Taarifa zako">
          <div className="notification-panel-header">
            <div>
              <h3>Taarifa</h3>
              <span>{unreadCount} hazijasomwa</span>
            </div>
            <div className="notification-panel-actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="notification-mark-all"
                  onClick={markAllRead}
                  disabled={working}
                >
                  Soma Zote
                </button>
              )}
              <button
                type="button"
                className="notification-close"
                onClick={() => setShow(false)}
                aria-label="Funga taarifa"
              >
                <X size={17} />
              </button>
            </div>
          </div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          <div className="notification-list">
            {loading ? (
              <div className="notification-empty"><BrandLeafLoader compact label="Inapakia taarifa..." /></div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <Check size={20} />
                <p>{error ? 'Taarifa hazijapatikana kwa sasa.' : 'Hakuna taarifa mpya.'}</p>
              </div>
            ) : notifications.map((notification) => {
              const Icon = iconByType[notification.type] || Bell;
              return (
                <button
                  type="button"
                  className={`notification-item ${notification.read_at ? 'is-read' : 'is-unread'}`}
                  key={notification.id}
                  onClick={() => void openNotification(notification)}
                >
                  <span className="notification-item-icon"><Icon size={16} aria-hidden="true" /></span>
                  <span className="notification-item-content">
                    <strong>{notification.title || 'Taarifa mpya'}</strong>
                    <span className="notification-item-message">{notification.message || ''}</span>
                    <small>{relativeTime(notification.created_at)}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
