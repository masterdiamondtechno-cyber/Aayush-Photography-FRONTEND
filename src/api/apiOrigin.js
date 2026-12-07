// Use relative paths in Vite dev mode so requests go through the dev proxy without CORS issues.
const DEV_API_ORIGIN = '';
const PROD_API_ORIGIN =
  typeof window !== 'undefined' ? window.location.origin : '';

const normalizeOrigin = (origin = '') => origin.replace(/\/+$/, '');
export const API_ORIGIN = normalizeOrigin(
  import.meta.env.VITE_API_ORIGIN ??
  (import.meta.env.DEV ? DEV_API_ORIGIN : PROD_API_ORIGIN)
);

export const withApiOrigin = (path) => `${API_ORIGIN}${path}`;