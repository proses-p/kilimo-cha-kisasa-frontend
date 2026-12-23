import { Leaf } from 'lucide-react';
import './BrandLeafLoader.css';

export default function BrandLeafLoader({ size = 20, label, compact = false, className = '' }) {
  const classes = [
    'brand-leaf-loader',
    compact && 'brand-leaf-loader-compact',
    label && 'brand-leaf-loader-section',
    className,
  ].filter(Boolean).join(' ');

  return <span
    className={classes}
    {...(label
      ? { role: 'status', 'aria-live': 'polite' }
      : { 'aria-hidden': 'true' })}
  >
    <Leaf className="brand-leaf-loader-icon" size={size} />
    {label && <span className="brand-leaf-loader-text">{label}</span>}
  </span>;
}
