export const controlStyles = {
  page: { display: 'grid', gap: 20, color: '#18352a', wordSpacing: '0.08em' },
  panel: { padding: 20, border: '1px solid #dcece3', borderRadius: 18, background: '#fff', boxShadow: '0 12px 30px rgba(15, 65, 43, 0.06)' },
  input: { width: '100%', minHeight: 42, border: '1px solid #cfe2d7', borderRadius: 10, padding: '9px 12px', background: '#fff', color: '#18352a' },
  label: { display: 'grid', gap: 6, color: '#496257', fontSize: 12, fontWeight: 700 },
  tableWrap: { overflowX: 'auto', border: '1px solid #e1eee6', borderRadius: 14, background: '#fff' },
  table: { width: '100%', minWidth: 720, borderCollapse: 'collapse', textAlign: 'left' },
  th: { padding: '12px 14px', background: '#e8f5ed', color: '#145c3d', fontSize: 12, whiteSpace: 'nowrap' },
  td: { padding: '13px 14px', borderTop: '1px solid #edf3ef', color: '#365347', fontSize: 13, verticalAlign: 'top' },
};

export function formatTzs(value) {
  return new Intl.NumberFormat('sw-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(Number(value || 0));
}
