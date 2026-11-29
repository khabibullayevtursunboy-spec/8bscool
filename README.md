# 8class — 8-Sinf Ta'lim va Multiplayer Platformasi

React 19 + Vite 8 + TypeScript + Tailwind 4 frontend. Ixtiyoriy backend: **Django (DRF + JWT)** (`8bbackend-main`). Lokal rejimda Express (`server.ts`) + `localStorage` ham ishlaydi.

## Ishga tushirish

```bash
npm install            # esbuild konflikti bartaraf etilgan; kerak bo'lsa --legacy-peer-deps
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

### Backend (Django) bilan

```bash
# .env.local
VITE_API_URL=http://localhost:8000   # yoki https://school-backend-lecj.onrender.com
VITE_ADMIN_PASSWORD=...              # admin panel paroli (hardcoded EMAS)
VITE_DEFAULT_TEACHER_PASSWORD=...    # seeded ustoz paroli (hardcoded EMAS)
```

Backend: `8bbackend-main` da `pip install -r requirements.txt; python manage.py migrate; python manage.py runserver`. Frontend `apiClient` JWT (`/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/me`) ishlatadi; agar backend sozlangan bo'lsa kirish/registratsiya Django'ga, aks holda lokal (offline) rejimga tushadi.

## Skriptlar

- `npm run dev` / `npm start`
- `npm run build` / `npm run preview`
- `npm run lint` — `tsc --noEmit` (strict)
- `npm run test` — Vitest
- `npm run clean` — cross-platform

## Asosiy imkoniyatlar

- **Testlar** (fan + ona tili per-sinf), kunlik savol, Fisher-Yates shuffle, per-o'quvchi yechilgan savollar
- **Uy vazifalari**: ustoz vazifa beradi, muddat, biriktirma, per-o'quvchi holat, topshiriq, baho+izoh, bildirishnoma (`HomeworkPanel`)
- **Sinf boshqaruvi**: sinf yaratish, invite-kod, roster, ustoz biriktirish, grade sync (`ClassesPanel`)
- **Dars jadvali**: haftalik, per-sinf, sana/izoh, vazifa bog'lash (`SchedulePanel`)
- **Bildirishnomalar**: in-app, o'qildi, havolalar (`NotificationsPanel`)
- **Progress/Analytics**: XP/coin/level/streak, fan bo'yicha aniqlik, 7-kun faollik, vazifa, sinf (`ProgressDashboard`)
- **Reyting**: per-user, badge'lar; (kengaytma: sinf/haftalik/oylik filter)
- **Kutubxona**: qidiruv, filtr, sevimlilar, tur, havola/PDF
- **Multiplayer**: 1v1 duel, shaxmat/shashka, arqon tortish, va h.k. (code-split lazy); server-authoritative backend (Django)
- **Missiyalar & do'kon**: per-o'quvchi, kunlik reset, shart tekshiruvi, shop
- **Kunlik bonus**, promokodlar, admin panel, ustoz paneli, mavzu, i18n infra, PWA/offline, backup/restore
- **Savol banki**: CSV import/eksport, dublikat tekshiruvi, qiyinlik/tag/rasm, statistika
- **Routing**: URL-hash tab routing + `React.lazy` code-splitting

## Xavfsizlik

Amalga oshirilgan (frontend + hamisha-lokal Express + Django backend):

- Hech qanday hardcoded parol (`29maktab`, `8m7n6b5v` olib tashlandi); admin `VITE_ADMIN_PASSWORD`, ustoz `VITE_DEFAULT_TEACHER_PASSWORD`; env bo'sh → admin yopiq
- `password`/`__proto__`/`constructor`/`prototype` hech qachon serverga sync qilinmaydi (`scrubSecrets` / `_scrub`); `data/db.json` gitignore; plaintext parollar `data/db.json`/seed'dan tozalangan
- **Lokal (offline) rejimda parol faqat `localStorage`da, hech qachon serverga yuborilmaydi** va tarmoq o'chsa local fallback ishlaydi. **Production uchun Django backend** tavsiya: parol hashing + JWT + `IsAuthenticated` + rol (`student`/`teacher`) + rate-limit + CORS allowlist + `SECRET_KEY`. **Autentifikatsiyasiz parolsiz kirish rad etildi** (`: true` olib tashlandi)
- Sync: **allowlist bo'limlar**, himoyalangan (`users`,`teacher_accounts`) uchun **auth + admin/teacher roli**, atomik yozuv (temp+rename), write-queue, versioning, prototype-pollution himoya

### Cheklovlar (hali to'liq kuchga kirmagan)

- **Multiplayer (1v1/shaxmat/shashka) hozir synced client-authoritative**: room holati localStorage + `/api/rooms/sync`; **`correctIndex` roomda bor** va ball klientda hisoblanadi; istalgan klient roomni yozishi mumkin. Django backend'da xona sync bor, lekin **server-authoritative answer/score endpoint** va opponentga `correctIndex`ni bermaslik frontend'ga to'liq ulanmagan. (Rich test savollari uchun Django `AnswerView` server-side tekshiradi; **frontend hali uni ishlatmaydi** — joriy `TestsSection` lokal hisoblaydi.)
- **Promokod**: joriy frontend `claimPromo` **lokal**; Django `RedeemPromoView` (atomik, `select_for_update`, `PromoRedemption`, throttle) **mavjud, lekin frontend ulanmagan**.
- Sync last-write-wins; `setStorage` background fetch tartiblanmagan; offline navbat (PWA cache) sodda.

## Test & CI

- Vitest unit testlar; Django testlar; `.github/workflows/ci.yml` (lint + test + build)

> Sun'iy intellekt (AI/Gemini) foydalanuvchi so'roviga ko'ra qo'shilmagan; `@google/genai` olib tashlandi.
