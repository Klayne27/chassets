const KEY = 'budget-token';
const USER_KEY = 'budget-active-user';

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (token) => localStorage.setItem(KEY, token);
export const clearToken = () => localStorage.removeItem(KEY);

// Which profile last unlocked on this device — used to preselect it on the
// lock screen and to detect a profile switch (→ drop the query cache).
export const getActiveUserId = () => localStorage.getItem(USER_KEY);
export const setActiveUserId = (id) => localStorage.setItem(USER_KEY, id);
