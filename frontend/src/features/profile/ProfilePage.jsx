import { useEffect, useState } from 'react';
import { Check, KeyRound, Lock } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import CategoryManager from '../categories/CategoryManager.jsx';
import TagManager from '../tags/TagManager.jsx';
import ChangePinForm from './ChangePinForm.jsx';
import NotificationsCard from './NotificationsCard.jsx';
import { useMe, useUpdateMe } from '../../hooks/queries/useMe.js';
import { useThemeStore } from '../../stores/themeStore.js';
import { useLockStore } from '../../stores/lockStore.js';
import { THEMES } from '../../lib/constants.js';

const MODES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  // { value: 'system', label: 'Auto' },
];

export default function ProfilePage() {
  const { data: me } = useMe();
  const updateMe = useUpdateMe();
  const theme = useThemeStore((s) => s.theme);
  const mode = useThemeStore((s) => s.mode);
  const setTheme = useThemeStore((s) => s.setTheme);
  const setMode = useThemeStore((s) => s.setMode);
  const lock = useLockStore((s) => s.lock);

  const [name, setName] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  useEffect(() => {
    if (me?.name !== undefined) setName(me.name);
  }, [me?.name]);

  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl">Profile</h1>

      <div className="card-base p-5">
        <p className="section-label mb-3">Your name</p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            updateMe.mutate({ name });
          }}
        >
          <input
            className="input-field flex-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="What should we call you?"
          />
          <button
            type="submit"
            className="btn-secondary px-4 shrink-0"
            disabled={updateMe.isPending || name === (me?.name ?? '')}
          >
            Save
          </button>
        </form>
      </div>

      <div className="card-base p-5 space-y-4">
        <div>
          <p className="section-label mb-3">Theme</p>
          <div className="flex flex-wrap gap-3">
            {THEMES.map(({ key, label, accent }) => (
              <button
                key={key}
                onClick={() => setTheme(key)}
                className="flex flex-col items-center gap-1.5"
                aria-label={`${label} theme`}
              >
                <span
                  className={`w-11 h-11 rounded-full border-2 border-line grid place-items-center transition-transform ${
                    theme === key ? 'scale-110 shadow-soft' : ''
                  }`}
                  style={{ background: accent }}
                >
                  {theme === key && <Check className="w-5 h-5 text-ink" strokeWidth={3} />}
                </span>
                {/* <span className="text-[11px] font-bold text-content-muted">{label}</span> */}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="section-label mb-2">Mode</p>
          <SegControl options={MODES} value={mode} onChange={setMode} />
        </div>
      </div>

      <div className="card-base p-5">
        <p className="section-label mb-3">Security</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary text-sm" onClick={() => setPinOpen(true)}>
            <KeyRound className="w-4 h-4" /> Change PIN
          </button>
          <button className="btn-secondary text-sm" onClick={lock}>
            <Lock className="w-4 h-4" /> Lock now
          </button>
        </div>
      </div>

      <NotificationsCard />

      <CategoryManager />
      <TagManager />

      <p className="text-center font-hand text-xl text-content-faint pt-2">
        made with love, for Lea Charlotte C. Garcia 💌
      </p>

      <ResponsiveFormShell open={pinOpen} onClose={() => setPinOpen(false)} title="Change PIN">
        <ChangePinForm onDone={() => setPinOpen(false)} />
      </ResponsiveFormShell>
    </div>
  );
}
