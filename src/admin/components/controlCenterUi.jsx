import BrandLeafLoader from '../../components/BrandLeafLoader';

export function PageHeader({ title, subtitle, action }) {
  return <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
    <div>
      <h1 style={{ margin: 0, color: '#124c34', fontSize: 26, letterSpacing: 'normal', wordSpacing: '0.08em' }}>{title}</h1>
      {subtitle && <p style={{ margin: '6px 0 0', color: '#688075', fontSize: 14 }}>{subtitle}</p>}
    </div>
    {action}
  </header>;
}

export function AdminButton({ children, onClick, type = 'button', disabled = false, secondary = false, danger = false, style = {} }) {
  const background = danger ? '#fff1f0' : secondary ? '#fff' : '#07834f';
  const color = danger ? '#a92c24' : secondary ? '#087548' : '#fff';
  return <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    style={{
      minHeight: 40,
      border: `1px solid ${danger ? '#f3c5c1' : secondary ? '#b9d8c6' : '#07834f'}`,
      borderRadius: 10,
      padding: '9px 14px',
      background,
      color,
      fontWeight: 700,
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.65 : 1,
      ...style,
    }}
  >{children}</button>;
}

export function AdminNotice({ children, error = false }) {
  if (!children) return null;
  return <div role="alert" style={{
    borderRadius: 10,
    padding: '11px 14px',
    background: error ? '#fff1f0' : '#e9f8ef',
    color: error ? '#a92c24' : '#17633f',
    fontSize: 13,
  }}>{children}</div>;
}

export function AdminLoading({ label = 'Inapakia taarifa...' }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 64, color: '#587466' }}>
    <BrandLeafLoader label={label} size={20} />
  </div>;
}

