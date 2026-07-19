import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { X } from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';

// Every add/edit flow renders inside this shell exactly once:
// mobile → bottom sheet (spring slide-up, drag-to-dismiss)
// desktop → centered modal
// Overlays can briefly overlap (e.g. the calendar day sheet handing off to the
// transaction sheet), so the scroll lock is reference-counted — a save/restore
// of the previous inline style would "restore" the other overlay's 'hidden'
// and leave the page unscrollable forever.
let overlayCount = 0;

function useBodyOverlay(open) {
  useEffect(() => {
    if (!open) return;
    overlayCount += 1;
    // Lock scroll on the real scroller (html). Hiding overflow on body would
    // collapse the page's scroll height (body is height:100%) and snap the
    // scroll position back to the top; the scroller itself keeps its offset.
    document.body.classList.add('overlay-open');
    document.documentElement.style.overflow = 'hidden';
    return () => {
      overlayCount -= 1;
      if (overlayCount === 0) {
        document.body.classList.remove('overlay-open');
        document.documentElement.style.overflow = '';
      }
    };
  }, [open]);
}

export default function ResponsiveFormShell({ open, onClose, title, children }) {
  const isDesktop = useIsDesktop();
  const dragControls = useDragControls();
  useBodyOverlay(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // The pointer-events gate lives ABOVE AnimatePresence: exiting subtrees are
  // frozen with their last props, so nothing *inside* can reliably drop its own
  // pointer-events. If an exit ever fails to complete (AnimatePresence can lose
  // exit-completion when the exiting tree re-renders mid-exit, e.g. a query
  // invalidation firing in the same tick as onClose), the leftover invisible
  // overlay must never block the page.
  return createPortal(
    <div className={open ? undefined : 'pointer-events-none'}>
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {isDesktop ? (
            <motion.div
              role="dialog"
              aria-modal="true"
              className="absolute left-1/2 top-1/2 w-[min(92vw,480px)] max-h-[85vh] overflow-y-auto card-base shadow-lift p-6"
              initial={{ opacity: 0, scale: 0.95, y: 16, x: '-50%', translateY: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: 0, x: '-50%', translateY: '-50%' }}
              exit={{ opacity: 0, scale: 0.97, y: 10, x: '-50%', translateY: '-50%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-xl">{title}</h2>
                <button className="icon-btn" onClick={onClose} aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {children}
            </motion.div>
          ) : (
            <motion.div
              role="dialog"
              aria-modal="true"
              className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-surface-2 border-2 border-b-0 border-line px-5 pt-2 pb-[max(env(safe-area-inset-bottom),1.25rem)]"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              drag="y"
              dragListener={false}
              dragControls={dragControls}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(e, info) => {
                if (info.offset.y > 120 || info.velocity.y > 800) onClose();
              }}
            >
              {/* Drag-to-dismiss starts only from the handle; the sheet body
                  keeps native touch scrolling. */}
              <div
                className="-mx-5 px-5 pt-1.5 pb-3 touch-none cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <div className="mx-auto h-1.5 w-12 rounded-full bg-content/20" />
              </div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-xl">{title}</h2>
                <button className="icon-btn" onClick={onClose} aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {children}
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
    </div>,
    document.body
  );
}
