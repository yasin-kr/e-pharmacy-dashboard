# Final verification — 2026-12-02

- Production build and source formatting passed.
- UI/component suite: 9 tests passed.
- Isolated MongoDB API suite: 9 tests passed, including cross-owner access and ambiguous customer-history regression coverage.
- Firestore emulator: 4 security test groups passed, including the app's valid reads/writes and denied malicious operations.
- Real Chrome against the isolated API: 5 tests passed. Includes CRUD, filters, pagination, details, refresh persistence, logout, 320/375/768/1440px layouts, semantic HTML validation and browser console checks.
- Live Firebase Hosting: actual login, protected routes, temporary product add/edit/delete, persistence after reload, customer detail, 20 page/viewport combinations, and logout passed without console errors. The temporary product was removed.
- Existing live Render API: health 200, actual login, six protected resources, logout and subsequent 401 passed. No business records were changed by this check.
- Production dependency audit: zero reported vulnerabilities. Development tooling currently has moderate transitive advisories; no high/critical advisories remain after updating tar.

Firebase project: `e-pharmacy-yasin-kr`. Standard Firestore location verified as `europe-west3`. Imported source records: 60 products, 5 suppliers, 88 customers, 25 orders, 12 transactions. Credentials remain in local `.env`, not in Git or the frontend bundle.

Source limitations remain explicit: missing countries, missing transaction dates and product identities cannot be reconstructed from quantities. They are not fabricated. The two database adapters are independent; changes in Firebase are not mirrored into MongoDB.

Live frontend: https://e-pharmacy-yasin-kr.web.app

Live REST API: https://e-pharmacy-api-na5j.onrender.com
