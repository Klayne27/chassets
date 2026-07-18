import { useEffect } from "react";
import { Delete, Check } from "lucide-react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const MAX_LEN = 6;
const MIN_LEN = 4;

export default function PinPad({ value, onChange, onSubmit, disabled = false }) {
  const addDigit = (d) => {
    if (disabled || value.length >= MAX_LEN) return;
    const next = value + d;
    onChange(next);
    if (next.length === MAX_LEN) onSubmit(next);
  };
  const backspace = () => !disabled && onChange(value.slice(0, -1));

  // Keyboard support for PC/laptop/Mac: number row + numpad digits, Backspace
  // to delete, Enter to submit once MIN_LEN is met. Skipped while an input/
  // textarea/contentEditable has focus so we don't hijack typing elsewhere,
  // and skipped when a modifier is held so browser/OS shortcuts still work.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (disabled) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target;
      const isTypingElsewhere =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTypingElsewhere) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        addDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Enter") {
        if (value.length >= MIN_LEN) {
          e.preventDefault();
          onSubmit(value);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [value, disabled, onChange, onSubmit]);

  return (
    <div className="select-none">
      {/* dots */}
      <div className="flex justify-center gap-3 h-5 mb-6">
        {Array.from({ length: Math.max(value.length, MIN_LEN) }).map((_, i) => (
          <span
            key={i}
            className={`w-4 h-4 rounded-full border-2 border-line transition-colors duration-100 ${
              i < value.length ? "bg-accent" : "bg-transparent"
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {DIGITS.map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => addDigit(d)}
            className="h-16 rounded-2xl bg-surface-2 border-2 border-line shadow-soft font-display font-bold text-2xl
              transition-all duration-100 ease-out-soft active:translate-x-[2px] active:translate-y-[2px] active:shadow-press
              disabled:opacity-40"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={backspace}
          aria-label="Backspace"
          className="h-16 rounded-2xl grid place-items-center text-content-muted
            transition-all duration-100 active:scale-90 disabled:opacity-30"
        >
          <Delete className="w-7 h-7" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => addDigit("0")}
          className="h-16 rounded-2xl bg-surface-2 border-2 border-line shadow-soft font-display font-bold text-2xl
            transition-all duration-100 ease-out-soft active:translate-x-[2px] active:translate-y-[2px] active:shadow-press
            disabled:opacity-40"
        >
          0
        </button>
        <button
          type="button"
          disabled={disabled || value.length < MIN_LEN}
          onClick={() => onSubmit(value)}
          aria-label="Submit PIN"
          className="h-16 rounded-2xl bg-accent border-2 border-line shadow-soft grid place-items-center
            transition-all duration-100 ease-out-soft active:translate-x-[2px] active:translate-y-[2px] active:shadow-press
            disabled:opacity-40"
        >
          <Check className="w-7 h-7 text-ink" strokeWidth={2.75} />
        </button>
      </div>
    </div>
  );
}
