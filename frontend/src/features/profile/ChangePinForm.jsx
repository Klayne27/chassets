import { useState } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';

const PinInput = ({ label, value, onChange, autoFocus = false }) => (
  <div>
    <label className="section-label block mb-1.5">{label}</label>
    <input
      type="password"
      inputMode="numeric"
      pattern="\d{4,6}"
      maxLength={6}
      className="input-field font-display font-bold tracking-[0.4em]"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      autoFocus={autoFocus}
      required
    />
  </div>
);

export default function ChangePinForm({ onDone }) {
  const isDesktop = useIsDesktop();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPin.length < 4) return toast.error('New PIN must be 4 digits');
    if (newPin !== confirmPin) return toast.error("New PINs don't match");
    setBusy(true);
    try {
      await authApi.changePin({ currentPin, newPin });
      toast.success('PIN changed');
      onDone();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PinInput
        label="Current PIN"
        value={currentPin}
        onChange={setCurrentPin}
        autoFocus={isDesktop}
      />
      <PinInput label="New PIN" value={newPin} onChange={setNewPin} />
      <PinInput label="Confirm new PIN" value={confirmPin} onChange={setConfirmPin} />
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        Change PIN
      </button>
    </form>
  );
}
