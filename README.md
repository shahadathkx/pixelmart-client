# PixelMart Client

PixelMart is a digital-goods marketplace where buyers discover and purchase
products from independent creators, and sellers manage their storefronts.

**Live site:** [https://pixelmart-client-ten.vercel.app](https://pixelmart-client-ten.vercel.app)

## Features

- Product discovery with search, category, price, rating, file-type, sorting,
  and pagination controls.
- Product pages with galleries, reviews, seller profiles, and buy, cart,
  wishlist, and compare actions.
- Cart, checkout, Stripe payment result pages, and digital downloads.
- Buyer, seller, and admin dashboards with role-based navigation and tools.
- Seller applications, product uploads, sales and earnings reporting.
- AI product recommendations through the server API.
- Responsive layouts, loading states, and accessible error and empty states.

## Development

```bash
npm ci
```

Copy `.env.example` to `.env.local`, configure the values for your environment,
then run:

```bash
npm run dev
```

Useful scripts:

```bash
npm run lint
npm run build
npm run start
```

## Environment

`BETTER_AUTH_SECRET` must be identical in every environment that uses the same
MongoDB database. Better Auth uses it to encrypt the JWT plugin keys stored in
the `jwks` collection. If the secret changes, empty the `jwks` collection
before using authentication with the new secret.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend API origin |
| `NEXT_PUBLIC_APP_URL` | Client application origin used by authentication |
| `BETTER_AUTH_URL` | Better Auth server origin |
| `BETTER_AUTH_SECRET` | Better Auth signing secret |
| `MONGODB_URI` | MongoDB connection string for authentication |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `NEXT_PUBLIC_IMGBB_KEY` | ImgBB image uploads; this key is exposed to the browser |

Never commit real credentials. Any variable prefixed with `NEXT_PUBLIC_` is
available in the browser bundle and must not contain a server-side secret.

## Main packages

- **Next.js**, **React**, and **TypeScript** for the application.
- **Better Auth** and **MongoDB** for authentication and persistence.
- **Tailwind CSS** for responsive styling.
- **Recharts** and **Motion** for dashboard charts and interface animation.
- **Zod** for validation and **Sonner** for notifications.
- **ESLint** and the React Compiler for code quality and optimization.
