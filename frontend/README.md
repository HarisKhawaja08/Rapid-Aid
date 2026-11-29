# Frontend

Initialize SQLite and start FastAPI using the [backend setup](../backend/README.md). Then start Next.js from this directory.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 for the intro page. Select **Create an account** or **Sign in** to enter the user portal. Select **Office** in the bottom corner to sign in with an administrator account.

Office shows system status and the user directory at `/office`. Open **Emergency reports** at `/office/reports` to review a report and save a response. To populate the queue, sign in as a user and submit a simulation report from the user dashboard.

Operators sign in at `/operations`. Select a report from the priority-sorted queue to see why it received its priority and to record a review.

Next.js proxies API requests to FastAPI. Set `RAPID_AID_API_URL` in the frontend environment if the backend uses a different URL. Existing `NEXT_PUBLIC_API_URL` configurations also work when `RAPID_AID_API_URL` is unset. Restart Next.js after changing either value.

Location access requires a secure browser context. Loopback desktop previews work over HTTP. For mobile testing over a local network, serve the frontend over HTTPS to use browser geolocation.

Signup requires a JPG, PNG, or WebP profile photo up to 6 MB. On supported phones, **Take photo** opens the front camera and **Choose from gallery** opens the device picker. The device controls the permission prompts.

See the [API contract](../docs/api-contract.md).
