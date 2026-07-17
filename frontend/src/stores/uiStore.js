import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

// Which sheet/modal is open + its payload, e.g. openSheet('account', { editId }).
export const useUiStore = create(
  immer((set) => ({
    sheet: null, // { name, payload } | null
    openSheet: (name, payload = null) =>
      set((s) => {
        s.sheet = { name, payload };
      }),
    closeSheet: () =>
      set((s) => {
        s.sheet = null;
      }),
  }))
);
