import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const DEV_API_TARGET = process.env.VITE_API_ORIGIN || 'http://localhost:8081';

const API_PREFIXES = [
  '/api',
  '/AddSchool',
  '/academicYear',
  '/attendance',
  '/batch',
  '/dashboard',
  '/division',
  '/employee',
  '/excel',
  '/exam',
  '/fee',
  '/live-lecture',
  '/notification',
  '/owner',
  '/payroll',
  '/recorded-lecture',
  '/standard',
  '/student',
  '/student-leave',
  '/study-material',
  '/subject',
  '/syllabus',
  '/teacher',
  '/teacher-leave',
  '/teacher-payment',
  '/tickets',
  '/timetable',
  '/usermanagement',
  '/workspace',
];

const proxyConfig = Object.fromEntries(
  API_PREFIXES.map((prefix) => [
    prefix,
    {
      target: DEV_API_TARGET,
      changeOrigin: true,
      secure: false,
      bypass(req) {
        // Keep browser page navigations (e.g. /dashboard, /student/dashboard) on the SPA router.
        if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
          return req.url;
        }
      },
      configure(proxy) {
        // Strip browser Origin so local backend CORS does not reject non-5173 Vite ports.
        proxy.on('proxyReq', (proxyReq) => {
          proxyReq.removeHeader('origin');
        });
      },
    },
  ])
);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: proxyConfig,
  }
})
