# E-Pharmacy acceptance criteria

The user supplied the frontend/backend text files beside this document and the original images in the repository. The visual design was intentionally changed; functional requirements remain in scope.

General requirements: React or native JavaScript with a bundler; responsive mobile/tablet/desktop layout; valid semantic HTML; no browser console errors; Firebase authentication and collections; working interactive features; formatted code; README with technology and reference documentation; third-party deployment.

The supplied backend task additionally requests MongoDB and REST endpoints. These are implemented as a separate selectable adapter. Firebase mode satisfies the general Firebase criterion; API mode satisfies the MongoDB/REST implementation criterion. The two adapters do not silently synchronize databases. A live Firebase deployment does not prove deployment of the separate MongoDB API.

Frontend: login validation with React Hook Form/Yup, protected routes, shared header/sidebar, active navigation, logout, total statistics, recent customers, income/expenses, name filters, product CRUD, supplier create/update, customer edit/details and pagination. Added last-30-day summary excludes undated financial transactions.

Customer history uses stable customer IDs. Ambiguous or missing source relationships remain unlinked rather than being assigned by name at display time. The source orders contain product quantities, not product identities. The UI supports product arrays when supplied, but does not invent the missing names. Country is optional because the supplied customer records omit it.

The decorative pill is a resolution-independent SVG. Icons use the SVG sprite, fonts are self-hosted, page modules are lazy-loaded, and a favicon is provided.

Firestore prototype rules enforce private administrator-owned paths, strict writable fields, type/range checks, immutable creation timestamps, and protected financial records. Automated emulator tests cover unauthenticated access, cross-owner access, privilege escalation, schema pollution, oversized text, invalid values, timestamp changes, deleted required fields, and valid UI writes. Review authorization assumptions before expanding the app's audience or adding roles.

Delivery deadline and whether this project was selected in a previous course module are student/course facts that cannot be established from the repository.
