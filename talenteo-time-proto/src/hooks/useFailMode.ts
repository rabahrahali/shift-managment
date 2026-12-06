import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const KEY = 'talenteo-time-proto-fail';

/**
 * Hidden test toggle: `?fail=1` makes deletes and publishes fail (to show the error toasts).
 * It sticks for the browser tab until `?fail=0`.
 */
export const isFailMode = () => sessionStorage.getItem(KEY) === '1';

/** Mounted once in App: syncs the URL flag into sessionStorage. */
export function useFailModeSync() {
  const { search } = useLocation();
  useEffect(() => {
    const v = new URLSearchParams(search).get('fail');
    if (v === '1') sessionStorage.setItem(KEY, '1');
    if (v === '0') sessionStorage.removeItem(KEY);
  }, [search]);
}

export const NETWORK_ERROR = 'Vérifiez votre connexion, puis réessayez.';
