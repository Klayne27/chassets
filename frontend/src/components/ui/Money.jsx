import { formatCentavos } from '../../lib/currency.js';

export default function Money({ centavos, className = '' }) {
  return <span className={`font-display ${className}`}>{formatCentavos(centavos)}</span>;
}
