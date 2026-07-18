import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { rangeForFilter } from '../lib/dates.js';

// Shared date-range + dimension filters, reused by transactions list, dashboard
// and (phase 5) charts. Not persisted — a fresh open starts at "this month".
export const useFilterStore = create(
  immer((set) => ({
    preset: 'month', // week | month | custom
    customFrom: null, // 'YYYY-MM-DD'
    customTo: null,
    categoryId: '',
    accountId: '',
    tagId: '',
    type: '',
    setPreset: (preset) =>
      set((s) => {
        s.preset = preset;
      }),
    setCustomRange: (customFrom, customTo) =>
      set((s) => {
        s.preset = 'custom';
        s.customFrom = customFrom;
        s.customTo = customTo;
      }),
    setDimension: (key, value) =>
      set((s) => {
        s[key] = value;
      }),
    reset: () =>
      set((s) => {
        s.preset = 'month';
        s.customFrom = null;
        s.customTo = null;
        s.categoryId = '';
        s.accountId = '';
        s.tagId = '';
        s.type = '';
      }),
  }))
);

// Snapshot of the store → API query params (ISO strings, empty keys dropped).
export const filterParams = (state) => {
  const { from, to } = rangeForFilter(state);
  const params = {};
  if (from) params.from = from.toISOString();
  if (to) params.to = to.toISOString();
  if (state.categoryId) params.categoryId = state.categoryId;
  if (state.accountId) params.accountId = state.accountId;
  if (state.tagId) params.tagId = state.tagId;
  if (state.type) params.type = state.type;
  return params;
};
