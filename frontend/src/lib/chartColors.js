// Chart color system — validated with the dataviz palette validator against
// both app surfaces (#fffdf8 light / #2c243f dark). The raw pastel tokens fail
// as chart fills (too light/gray), so charts use these stepped slots instead.
//
// Rules encoded here:
// - 8 categorical slots in FIXED order (the ordering is the CVD-safety
//   mechanism — do not reorder). Slot assignment follows the ENTITY (stable
//   per category by creation order), never rank; extras fold into gray Other.
// - Income/expense is a validated blue/rose pair (red-green fails deutan).
// - Sub-3:1 contrast slots are covered by the relief rule: every chart ships
//   labeled legend rows and tooltips, never color-alone identity.

export const CATEGORICAL = {
  light: ['#2a78d6', '#008300', '#e87ba4', '#eda100', '#1baf7a', '#eb6834', '#4a3aa7', '#e34948'],
  dark: ['#3987e5', '#008300', '#d55181', '#c98500', '#199e70', '#d95926', '#9085e9', '#e66767'],
};

export const OTHER_COLOR = '#898781'; // neutral gray for the folded "Other" slice

export const INCOME_COLOR = '#2f6bb0';
export const EXPENSE_COLOR = '#e04578';

export const LINE_COLOR = { light: '#2a78d6', dark: '#3987e5' };

// Stable slot per category: index by creation order (never by value/rank).
export function categorySlotMap(categories = [], dark = false) {
  const palette = dark ? CATEGORICAL.dark : CATEGORICAL.light;
  const sorted = [...categories].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );
  const map = {};
  sorted.forEach((category, i) => {
    map[category._id] = i < palette.length ? palette[i] : OTHER_COLOR;
  });
  return map;
}

// Recessive chrome (grid/axis/labels ride on the app's ink token).
export const chartChrome = {
  grid: 'rgb(var(--line) / 0.08)',
  axis: 'rgb(var(--content) / 0.45)',
  tickFontSize: 11,
};
