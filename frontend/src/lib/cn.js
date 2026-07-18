// Tiny class-name joiner (no clsx dependency needed at this size).
export const cn = (...parts) => parts.filter(Boolean).join(' ');
