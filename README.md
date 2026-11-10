# GrantFlow v0.3 — Landing + Demo Authentication + Dashboard

## Struktur
- `index.html` — public landing page
- `auth.html` — demo login and registration
- `dashboard.html` — existing animated dashboard v0.2 (retained)
- `css/public.css` — landing and auth styles
- `css/style.css` — dashboard styles
- `js/landing.js` — landing interactions
- `js/auth.js` — local demo login and registration
- `js/guard.js` — cosmetic demo-only navigation guard and logout
- `js/main.js` — existing dashboard functions

## Menjalankan
Open folder using VS Code and **Live Server**. Start at `index.html`. Click **Mulai Sekarang** to register or **Masuk**, or use **Coba sebagai Demo Admin**. The dashboard remains functional with browser-local fake data.

## PENTING: HANYA DEMO
- Semua angka beasiswa adalah data simulasi.
- Login dan register disimulasikan di browser; **BUKAN autentikasi aman**. Browser stores a salted SHA-256 hash for testing only, and sessionStorage for the active demo. Anyone controlling browser can bypass this protection. DO NOT use any real passwords, names, or emails. No secret credentials should be used.
- Untuk deployment riil nanti ganti auth dengan Supabase Auth, atur RLS, dan lindungi akses database/server. Jangan unggah versi auth demo sebagai sistem autentikasi production.
- n8n, Supabase, dan API AI asli belum tersambung.
- Google Fonts memerlukan akses internet, dengan fallback font sistem jika offline.
