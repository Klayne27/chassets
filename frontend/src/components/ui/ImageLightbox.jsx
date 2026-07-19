import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

// Fullscreen viewer for attached images. Closes on backdrop click, the X, or
// Escape (captured so the sheet underneath doesn't close with it).
export default function ImageLightbox({ src, alt = '', open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  return createPortal(
    <div className={open ? undefined : 'pointer-events-none'}>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] grid place-items-center p-4" onClick={onClose}>
            <motion.div
              className="absolute inset-0 bg-ink/80"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.img
              src={src}
              alt={alt}
              className="relative max-w-full max-h-full rounded-2xl border-2 border-line shadow-lift"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
            />
            <button
              type="button"
              className="absolute top-4 right-4 icon-btn bg-surface-2 border-2 border-line shadow-soft"
              onClick={onClose}
              aria-label="Close image"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
