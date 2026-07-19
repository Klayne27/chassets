import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import ChaMark from '../../components/ui/ChaMark.jsx';
import PinPad from './PinPad.jsx';
import { authApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';
import { setToken } from '../../lib/auth.js';
import { useLockStore } from '../../stores/lockStore.js';
import { APP_NAME } from '../../lib/constants.js';

const fmtCountdown = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function LockScreen() {
  const unlock = useLockStore((s) => s.unlock);
  const [pin, setPin] = useState('');
  const [confirmStage, setConfirmStage] = useState(null); // first PIN during setup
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
  const initialized = status?.initialized;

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

  const handleSubmit = async (value) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (!initialized) {
        if (confirmStage === null) {
          setConfirmStage(value);
          setPin('');
        } else if (confirmStage === value) {
          const { token } = await authApi.setup({ pin: value });
          setToken(token);
          toast.success('PIN set — welcome!');
          unlock();
        } else {
          setConfirmStage(null);
          fail("PINs didn't match — start over");
        }
      } else {
        const { token } = await authApi.unlock(value);
        setToken(token);
        setPin('');
        unlock();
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

  const heading = !initialized
    ? confirmStage === null
      ? 'Create your PIN'
      : 'Type it once more'
    : 'Enter your PIN';

  const lockedOut = lockedForMs > 0;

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
            {isLoading ? (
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
            ) : (
              <>
                <p className="text-center font-display font-bold text-lg mb-1">{heading}</p>
                <p className="text-center text-sm h-5 mb-4">
                  {lockedOut ? (
                    <span className="font-bold text-danger">
                      Try again in {fmtCountdown(lockedForMs)}
                    </span>
                  ) : error ? (
                    <span className="font-bold text-danger">{error}</span>
                  ) : !initialized ? (
                    <span className="text-content-muted">4 digits, just for you</span>
                  ) : null}
                </p>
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
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
