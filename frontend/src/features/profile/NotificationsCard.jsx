import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, BellOff, Loader2 } from 'lucide-react';
import { useMe, useUpdateMe } from '../../hooks/queries/useMe.js';
import { enablePush, disablePush, isPushEnabled, pushSupported } from '../../lib/push.js';
import { apiErrorMessage } from '../../api/client.js';

const PREFS = [
  { key: 'billReminders', label: 'Bill reminders', hint: 'A heads-up before a charge is due' },
  { key: 'autoPostReceipts', label: 'Auto-post alerts', hint: 'When a recurring charge posts' },
  { key: 'budgetAlerts', label: 'Budget alerts', hint: 'At 80% and 100% of a budget' },
  { key: 'lowBalance', label: 'Low balance', hint: 'When an account dips below its limit' },
];

function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full border-2 border-line transition-colors duration-150 shrink-0 disabled:opacity-40 ${
        checked ? 'bg-accent' : 'bg-content/10'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-surface-2 border border-line transition-transform duration-150 ${
          checked ? 'translate-x-5' : ''
        }`}
      />
    </button>
  );
}

export default function NotificationsCard() {
  const { data: me } = useMe();
  const updateMe = useUpdateMe();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const supported = pushSupported();

  useEffect(() => {
    isPushEnabled().then(setEnabled);
  }, []);

  const togglePush = async () => {
    setBusy(true);
    try {
      if (enabled) {
        await disablePush();
        setEnabled(false);
        toast.success('Notifications off');
      } else {
        const result = await enablePush();
        if (result === 'subscribed') {
          setEnabled(true);
          toast.success('Notifications on');
        } else if (result === 'denied') {
          toast.error('Permission blocked in your browser settings');
        } else {
          toast.error('Not supported on this device');
        }
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const setPref = (key, value) =>
    updateMe.mutate({ notificationPrefs: { ...me?.notificationPrefs, [key]: value } });

  return (
    <div className="card-base p-5">
      <p className="section-label mb-3">Notifications</p>

      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-accent-2/40 border-2 border-line grid place-items-center shrink-0">
          {enabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm">Push notifications</p>
          <p className="text-xs text-content-muted">
            {supported ? (enabled ? 'On for this device' : 'Off') : 'Not supported here'}
          </p>
        </div>
        <button
          className="btn-secondary !py-1.5 text-xs"
          onClick={togglePush}
          disabled={busy || !supported}
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {enabled ? 'Turn off' : 'Turn on'}
        </button>
      </div>

      <div className="space-y-3 border-t-2 border-line/10 pt-3">
        {PREFS.map((pref) => (
          <div key={pref.key} className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm">{pref.label}</p>
              <p className="text-xs text-content-muted">{pref.hint}</p>
            </div>
            <Toggle
              checked={Boolean(me?.notificationPrefs?.[pref.key])}
              onChange={(v) => setPref(pref.key, v)}
              disabled={updateMe.isPending}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
