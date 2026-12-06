// Where the player's name and last room are kept: per tab in emulator mode (so every tab
// is a separate player when testing locally), otherwise per browser.
const EMULATOR = import.meta.env.VITE_USE_EMULATOR === '1' || import.meta.env.MODE === 'emulator';

export const kalici: Storage = EMULATOR ? sessionStorage : localStorage;
