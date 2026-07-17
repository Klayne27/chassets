// ₱ amount input — parent keeps a pesos string ("1250.50"); convert to
// centavos with pesosToCentavos() on submit.
export default function AmountInput({ value, onChange, placeholder = '0.00', ...rest }) {
  const handleChange = (e) => {
    const raw = e.target.value.replace(/[^0-9.]/g, '');
    // allow a single decimal point, max 2 decimals
    const match = raw.match(/^\d*(\.\d{0,2})?/);
    onChange(match ? match[0] : '');
  };

  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-content-muted">
        ₱
      </span>
      <input
        type="text"
        inputMode="decimal"
        className="input-field pl-9 font-display font-bold"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        {...rest}
      />
    </div>
  );
}
