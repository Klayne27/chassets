import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  danger = true,
}) {
  // Same guard as ResponsiveFormShell: if the exit animation ever fails to
  // complete, the closed overlay must never keep blocking clicks.
  return createPortal(
    <div className={open ? undefined : 'pointer-events-none'}>
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[55] grid place-items-center p-6">
          <motion.div
            className="absolute inset-0 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            className="relative card-base shadow-lift p-5 w-full max-w-sm"
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            <p className="font-display font-bold text-lg">{title}</p>
            {message && <p className="mt-1 text-sm text-content-muted">{message}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-secondary px-4 py-2 text-sm" onClick={onCancel}>
                Cancel
              </button>
              <button
                className={`${danger ? 'btn-danger' : 'btn-primary'} px-4 py-2 text-sm`}
                onClick={onConfirm}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </div>,
    document.body
  );
}
