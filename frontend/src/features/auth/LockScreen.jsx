import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ChevronLeft, Plus } from 'lucide-react';
import ChaMark from '../../components/ui/ChaMark.jsx';
import PinPad from './PinPad.jsx';
import { authApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';
import { setToken, getActiveUserId, setActiveUserId } from '../../lib/auth.js';
import { useLockStore } from '../../stores/lockStore.js';
import { APP_NAME } from '../../lib/constants.js';

const fmtCountdown = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function ProfileButton({ user, onPick }) {
  return (
    <button
      onClick={onPick}
      className="flex flex-col items-center gap-2 p-3 rounded-2xl border-2 border-line bg-surface-2 shadow-soft
        transition-all duration-150 ease-out-soft hover:-translate-y-0.5 hover:shadow-lift active:translate-y-[2px] active:shadow-press"
    >
      <span className="w-12 h-12 rounded-full bg-accent-2/60 border-2 border-line grid place-items-center font-display font-bold text-xl">
        {(user.name || '?').charAt(0).toUpperCase()}
      </span>
      <span className="font-bold text-sm truncate max-w-full">{user.name || 'Profile'}</span>
    </button>
  );
}

export default function LockScreen() {
  const unlock = useLockStore((s) => s.unlock);
  const queryClient = useQueryClient();

  // 'pick' → choose a profile, 'pin' → unlock the selected one,
  // 'create' → add a profile (also the first-run flow when none exist).
  const [stage, setStage] = useState(null);
  const [selected, setSelected] = useState(null); // { _id, name }
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmStage, setConfirmStage] = useState(null); // first PIN during create
  const [busy, setBusy] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [error, setError] = useState('');
  const [lockedForMs, setLockedForMs] = useState(0);

  const {
    data: status,
    isLoading,
    isError: statusError,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ['auth-status'],
    queryFn: authApi.status,
    staleTime: Infinity,
    retry: 2,
  });
  const users = status?.users || [];

  // First decision once the profile list arrives: fresh install → create;
  // last-used profile on this device → straight to its PIN; else → picker.
  useEffect(() => {
    if (stage !== null || !status) return;
    if (!status.users.length) {
      setStage('create');
      return;
    }
    const last = status.users.find((u) => u._id === getActiveUserId());
    if (last) {
      setSelected(last);
      setStage('pin');
    } else {
      setStage('pick');
    }
  }, [status, stage]);

  // lockout countdown tick
  useEffect(() => {
    if (lockedForMs <= 0) return;
    const t = setInterval(() => setLockedForMs((ms) => Math.max(ms - 1000, 0)), 1000);
    return () => clearInterval(t);
  }, [lockedForMs > 0]);

  const shake = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 450);
  };

  const fail = (msg) => {
    setError(msg);
    setPin('');
    shake();
  };

  const finishAuth = ({ token, user }) => {
    // Switching profiles must never leak the previous person's cached data.
    const switched = getActiveUserId() !== String(user._id);
    setToken(token);
    setActiveUserId(String(user._id));
    if (switched) queryClient.clear();
    unlock();
  };

  const pickProfile = (user) => {
    setSelected(user);
    setStage('pin');
    setPin('');
    setError('');
    setLockedForMs(0);
  };

  const startCreate = () => {
    setStage('create');
    setName('');
    setPin('');
    setConfirmStage(null);
    setError('');
    setLockedForMs(0);
  };

  const backToPick = () => {
    setStage('pick');
    setSelected(null);
    setPin('');
    setError('');
    setConfirmStage(null);
    setLockedForMs(0);
  };

  const handleSubmit = async (value) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (stage === 'create') {
        if (!name.trim()) {
          fail('Give this profile a name first');
        } else if (confirmStage === null) {
          setConfirmStage(value);
          setPin('');
        } else if (confirmStage === value) {
          const data = await authApi.setup({ pin: value, name: name.trim() });
          toast.success(`Welcome, ${data.user.name}!`);
          finishAuth(data);
        } else {
          setConfirmStage(null);
          fail("PINs didn't match — start over");
        }
      } else {
        const data = await authApi.unlock(selected?._id, value);
        setPin('');
        finishAuth(data);
      }
    } catch (err) {
      const data = err?.response?.data?.error;
      if (data?.code === 'LOCKED_OUT') {
        setLockedForMs(data.retryAfterMs || 30_000);
        fail('Too many attempts');
      } else if (data?.code === 'WRONG_PIN') {
        fail(
          data.attemptsLeft > 0
            ? `Wrong PIN — ${data.attemptsLeft} tries before a timeout`
            : 'Wrong PIN'
        );
      } else {
        fail(apiErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const lockedOut = lockedForMs > 0;

  const statusLine = lockedOut ? (
    <span className="font-bold text-danger">Try again in {fmtCountdown(lockedForMs)}</span>
  ) : error ? (
    <span className="font-bold text-danger">{error}</span>
  ) : stage === 'create' ? (
    <span className="text-content-muted">
      {confirmStage === null ? '4 digits, just for you' : 'Type it once more'}
    </span>
  ) : null;

  return (
    <motion.div
      className="fixed inset-0 z-[60] bg-surface bg-grid-paper [background-size:24px_24px] overflow-y-auto"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.25 }}
    >
      <div className="min-h-full grid place-items-center p-6">
        <div className="w-full max-w-xs">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-accent border-2 border-line shadow-soft grid place-items-center mb-3">
              <ChaMark className="w-9 h-9" />
            </div>
            <span className="font-hand text-4xl">{APP_NAME}</span>
          </div>

          <div className={`card-base p-6 ${shaking ? 'animate-shake' : ''}`}>
            {isLoading || stage === null ? (
              <div className="space-y-3">
                <div className="skeleton h-5" />
                <div className="skeleton h-40" />
              </div>
            ) : statusError ? (
              // Never fall into "Create your PIN" just because the network is
              // down — offer a retry instead.
              <div className="text-center space-y-3 py-4">
                <p className="font-display font-bold text-lg">Can't reach the server</p>
                <p className="text-sm text-content-muted">
                  Check your connection — the app needs it to unlock.
                </p>
                <button className="btn-primary" onClick={() => refetchStatus()}>
                  Try again
                </button>
              </div>
            ) : stage === 'pick' ? (
              <>
                <p className="text-center font-display font-bold text-lg mb-4">Who's this?</p>
                <div className="grid grid-cols-2 gap-3">
                  {users.map((user) => (
                    <ProfileButton key={user._id} user={user} onPick={() => pickProfile(user)} />
                  ))}
                </div>
                <button
                  className="btn-secondary w-full mt-4 text-sm"
                  onClick={startCreate}
                >
                  <Plus className="w-4 h-4" /> Add profile
                </button>
              </>
            ) : stage === 'pin' ? (
              <>
                <div className="flex items-center mb-1">
                  <button className="icon-btn -ml-2" onClick={backToPick} aria-label="Switch profile">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <p className="flex-1 text-center font-display font-bold text-lg pr-7">
                    Hi {selected?.name || 'there'}!
                  </p>
                </div>
                <p className="text-center text-sm h-5 mb-4">{statusLine}</p>
                <PinPad
                  value={pin}
                  onChange={(v) => {
                    setPin(v);
                    setError('');
                  }}
                  onSubmit={handleSubmit}
                  disabled={busy || lockedOut}
                />
              </>
            ) : (
              <>
                <div className="flex items-center mb-3">
                  {users.length > 0 ? (
                    <button className="icon-btn -ml-2" onClick={backToPick} aria-label="Back">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  ) : (
                    <span className="w-7" />
                  )}
                  <p className="flex-1 text-center font-display font-bold text-lg pr-7">
                    {users.length ? 'New profile' : 'Welcome!'}
                  </p>
                </div>
                <input
                  className="input-field mb-3"
                  placeholder="Your name"
                  value={name}
                  maxLength={60}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                />
                <p className="text-center text-sm h-5 mb-4">
                  {statusLine || <span className="text-content-muted">Create your PIN</span>}
                </p>
                <PinPad
                  value={pin}
                  onChange={(v) => {
                    setPin(v);
                    setError('');
                  }}
                  onSubmit={handleSubmit}
                  disabled={busy}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
