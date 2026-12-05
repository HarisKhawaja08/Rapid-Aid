# Frontend

Initialize SQLite and start FastAPI using the [backend setup](../backend/README.md). Then start Next.js from this directory.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 for the intro page. Select **Create an account** or **Sign in** to enter the user portal. Select **Office** in the bottom corner to sign in with an administrator account.

Office shows system status and the user directory at `/office`. Open **Emergency reports** at `/office/reports` to review a report and save a response. To populate the queue, sign in as a user and submit a simulation report from the user dashboard.

Public users can open **My reports** on the dashboard to view their submitted reports, check the current status, and open incident details.

Operators sign in at `/operations`. Select a report from the priority-sorted queue to see why it received its priority and to record a review.

Admins can open **Fleet** at `/office/fleet` to add units and edit their name, type, speed, coordinates and availability. Operators can open `/operations/fleet` for the read-only table, map and incident requirements. Their fleet data refreshes every 15 seconds.

Next.js proxies API requests to FastAPI. Set `RAPID_AID_API_URL` in the frontend environment if the backend uses a different URL. Existing `NEXT_PUBLIC_API_URL` configurations also work when `RAPID_AID_API_URL` is unset. Restart Next.js after changing either value.

The report form opens a map across Islamabad and Rawalpindi. Click inside the outlined demo area or focus the map, pan with the arrow keys and press Enter. **Use my location** selects an in-bounds device location. The operator map displays the current queue page and simulated units. Selecting a report in the queue centers its marker. Street tiles load from OpenStreetMap when the map is open.

Device location access requires a secure browser context. Loopback desktop previews work over HTTP. For mobile testing over a local network, serve the frontend over HTTPS to use browser geolocation.

Signup requires a JPG, PNG, or WebP profile photo up to 6 MB. On supported phones, **Take photo** opens the front camera and **Choose from gallery** opens the device picker. The device controls the permission prompts.

See the [API contract](../docs/api-contract.md).

## Emergency facilities

Open `/facilities` for the mobile and desktop facility website. The **Office** link opens the admin portal. Each station registers its service and map entrance at `/facilities/register`. An admin can approve or decline registrations at `/office/facilities`. The approved station’s signed-in inbox refreshes every five seconds and shows assigned reports, road routes, distances and acknowledgment controls. It runs as a web page while open.
