# EventSphere — Event Discovery & Booking

An editorial, Old Money–styled mobile application for curated event discovery, ticket reservation, cryptographic QR passes, and organizer studio management — built with **React Native (Expo SDK 58 / React Native 0.88 / React 19.3)** and **Node.js / Express / MongoDB / Socket.IO**.

---

## Architecture & Folder Structure

```
native-eventSphere/
├── frontend/                   # Expo SDK 58 React Native app (JSX + Expo Router)
│   ├── app/
│   │   ├── (auth)/             # welcome.jsx, login.jsx, register.jsx, forgot-password.jsx
│   │   ├── (tabs)/             # index.jsx, explore.jsx, saved.jsx, tickets.jsx, profile.jsx
│   │   ├── event/[id].jsx      # Full event detail, Maps integration, tier selection
│   │   ├── booking/            # checkout.jsx, confirmation.jsx, ticket/[id].jsx
│   │   ├── organizer/          # dashboard.jsx, create-event.jsx, manage-events.jsx, attendees.jsx
│   │   ├── notifications.jsx
│   │   ├── search.jsx
│   │   ├── _layout.jsx         # Fonts, SafeArea, GestureHandler, Context Providers
│   │   └── index.jsx           # Animated Forest Green & Gold Splash Screen
│   ├── components/             # Reusable Old Money UI components
│   ├── constants/              # Colors.js, Theme.js, Config.js
│   ├── context/                # AuthContext, WishlistContext, BookingContext, NotificationContext
│   ├── hooks/                  # useDebounce.js
│   ├── services/               # Axios client (JWT + 401 handling), Socket.IO, endpoints
│   ├── utils/                  # INR & date formatters
│   ├── app.json                # com.eventsphere.app, permissions, Expo plugins
│   └── eas.json                # EAS Build profiles (development, preview APK, production AAB/APK)
└── backend/                    # Independent Express + Mongoose + Socket.IO REST API
    ├── config/                 # env.js, db.js, razorpay.js
    ├── controllers/            # MVC controllers
    ├── middleware/             # JWT auth, role guard, multer uploads, rate limit, validation
    ├── models/                 # User, OrganizerProfile, Category, Event, Booking, Ticket, Wishlist, Notification
    ├── routes/                 # Modular REST endpoints
    ├── services/               # inventoryService (atomic reserve/release), paymentService, qrService, socketService
    ├── tests/                  # Integration tests (node --test + supertest)
    ├── utils/seed.js           # Seeds 8 categories, 10 users, 3 organizers, 16 events
    ├── app.js
    └── server.js
```

---

## Design System (Old Money Aesthetic)

- **Forest Green:** `#24352B`
- **Deep Olive:** `#354638`
- **Muted Gold:** `#C5A46D`
- **Champagne:** `#E9E0D0`
- **Ivory:** `#F7F4EC`
- **Warm Brown:** `#51483B`
- **White:** `#FFFFFF`
- **Text Dark:** `#242820`
- **Typography:** `Playfair Display` (editorial serif headings) + `Plus Jakarta Sans` (clean sans-serif body & controls).

---

## Backend Setup

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/eventsphere`) or supply your Atlas URI.
2. Configure environment variables:
   ```bash
   cd backend
   cp .env.example .env
   ```
   Edit `.env` to set `JWT_SECRET`, `MONGODB_URI`, and optionally `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` (Test Mode).
   > **Note on Payment Simulation:** If `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are left blank, the backend automatically runs a clearly labelled **Development Payment Simulation** (`mode: 'development_simulation'`) using server-signed HMAC tokens so checkout, ticket issuance, and inventory rollback can be verified end-to-end without live credentials.
3. Install dependencies, seed sample data, and start the server:
   ```bash
   npm install
   npm run seed
   npm run dev
   ```
4. Run automated API integration tests:
   ```bash
   npm test
   ```

### Development Demo Credentials (Created by `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Regular Guest** | `aarav@eventsphere.in` | `Password@123` |
| **Organizer (Maison Heritage)** | `organizer@eventsphere.in` | `Password@123` |
| **Organizer (Atelier Lumière)** | `atelier@eventsphere.in` | `Password@123` |
| **Organizer (Royal Pavilion)** | `crown@eventsphere.in` | `Password@123` |

*(10 regular user records, 3 organizer records, 8 categories, and 16 curated events are seeded.)*

---

## Frontend Setup (Expo SDK 58)

```bash
cd frontend
npm install
```

Start the Metro bundler:
```bash
npx expo start
```

- Press **`a`** for Android Emulator (connects automatically to `http://10.0.2.2:5001/api`).
- Press **`i`** for iOS Simulator (connects to `http://127.0.0.1:5001/api`).
- To point to a custom LAN IP or deployed backend, set `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5001`.

---

## Android APK & Production AAB Build Commands

`frontend/app.json` and `frontend/eas.json` are pre-configured for **`EventSphere`** (`com.eventsphere.app`).

1. Install / log in to EAS CLI:
   ```bash
   cd frontend
   npx eas-cli@latest login
   ```
2. **Development Build APK** (includes Expo Dev Client + native modules like `expo-camera`, `react-native-maps`):
   ```bash
   npx eas-cli@latest build --platform android --profile development
   ```
3. **Standalone Preview APK** (installable directly on Android devices for QA/testing):
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```
4. **Standalone Production APK**:
   ```bash
   npx eas-cli@latest build --platform android --profile production-apk
   ```
5. **Production Android App Bundle (AAB)** for Google Play Store:
   ```bash
   npx eas-cli@latest build --platform android --profile production
   ```

---

## REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register guest or organizer (`name, email, phone, password, role?, organizationName?`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `POST /api/auth/forgot-password` — Request 6-digit recovery code
- `POST /api/auth/reset-password` — Reset password using recovery code
- `GET /api/auth/me` — Get current authenticated user & organizer profile *(Bearer)*
- `PUT /api/auth/profile` — Update user profile, interests, notification preferences, or avatar *(Bearer)*
- `POST /api/auth/become-organizer` — Activate organizer profile for an existing user *(Bearer)*

### Events & Categories (`/api/events`, `/api/categories`)
- `GET /api/categories` — List active event categories
- `GET /api/events` — Search & filter (`q, category, city, eventType, minPrice, maxPrice, startDate, endDate, sort, page, limit`)
- `GET /api/events/featured` — Featured editorial events
- `GET /api/events/trending` — Trending events ordered by popularity & sales
- `GET /api/events/nearby` — Nearby events sorted by `lat`/`lng` or `city`
- `GET /api/events/recommended` — Personalized recommendations based on user interests
- `GET /api/events/:id` — Event details, organizer card, wishlist status, and similar events
- `POST /api/events` — Create event with optional multipart cover image *(Organizer)*
- `PUT /api/events/:id` — Update event and notify booked guests *(Organizer Owner)*
- `DELETE /api/events/:id` — Delete event (or mark cancelled if active bookings exist) *(Organizer Owner)*

### Bookings, Payments & Tickets (`/api/bookings`, `/api/payments`, `/api/tickets`)
- `POST /api/bookings` — Atomic ticket reservation with `idempotencyKey` duplicate protection *(Bearer)*
- `GET /api/bookings/my-bookings` — User booking history with tickets *(Bearer)*
- `GET /api/bookings/:id` — Booking details & tickets *(Bearer)*
- `POST /api/bookings/cancel` — Cancel booking & atomically release ticket inventory *(Bearer)*
- `POST /api/payments/create-order` — Create Razorpay test order (or server-signed development simulation order) *(Bearer)*
- `POST /api/payments/verify` — Server-side HMAC signature verification, ticket & QR generation, notifications *(Bearer)*
- `POST /api/payments/fail` — Record payment failure and release held seats *(Bearer)*
- `GET /api/tickets/my-tickets` — All QR passes for authenticated user *(Bearer)*
- `GET /api/tickets/:id` — Individual pass details *(Bearer)*
- `POST /api/tickets/verify` — Verify & check in a QR pass (`qrPayload` or `ticketCode`) *(Organizer)*

### Wishlist, Organizer & Notifications
- `GET /api/wishlist` | `POST /api/wishlist/:eventId` | `DELETE /api/wishlist/:eventId` *(Bearer)*
- `GET /api/organizer/dashboard` | `GET /api/organizer/events` | `GET /api/organizer/attendees` | `GET /api/organizer/revenue` *(Organizer)*
- `GET /api/notifications` | `PATCH /api/notifications/:id/read` | `PATCH /api/notifications/read-all` *(Bearer)*
