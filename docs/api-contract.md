# Draft API contract

The frontend sends JSON to FastAPI. The API handles permissions and persistence in SQLite. The routing and allocation functions will live independently of HTTP handlers. Health, accounts, incident submission, report history and the Office routes are implemented. Staff can view the fleet and its capability requirements. Administrators can also create and edit units.

| Method and route | Access | Expected result |
| --- | --- | --- |
| `GET /health` | Everyone | `200` with `{"status":"ok"}` |
| `POST /auth/register` | Everyone | Creates a public account and its profile, including a required `photo_base64` image |
| `POST /auth/login` | Everyone | Starts a cookie session and returns `name`, `email`, and `role` |
| `GET /auth/me` | Signed-in user | Returns `name`, `email`, and `role` |
| `GET /auth/profile` | Public account | Returns the signed-in user’s saved profile, or `null` if absent |
| `GET /auth/profile/photo` | Public account | Returns the signed-in user’s JPEG photo, or `404` if absent |
| `POST /auth/logout` | Everyone | Ends the current session |
| `POST /emergencies` | Signed-in public user | Creates a pending report and returns its ID and status |
| `GET /office/overview` | Admin | Returns system information and counts |
| `GET /office/users`, `GET /office/users/{id}` | Admin | Lists public accounts or returns a saved user profile |
| `GET /office/reports`, `GET /office/reports/{id}` | Admin or operator | Lists reports by priority or returns incident details, the priority explanation, and response history |
| `POST /office/reports/{id}/responses` | Admin or operator | Saves a note. Operators can move a pending report into review |
| `POST /ai/priority` | Admin or operator | Evaluates severity, people affected, and immediate danger and returns a priority, rule ID, and explanation |
| `GET /emergencies` | Public user or operator | Returns `{items, more}` in pages of 20 using `offset`. Public accounts see their reports newest first. Operators see all reports in priority order |
| `GET /emergencies/{id}` | Report owner or operator | Returns incident fields, current status and assessed priority. An inaccessible or missing report returns `404` |
| `GET /map/area` | Everyone | Returns the inclusive `south`, `north`, `west`, and `east` bounds of the Islamabad–Rawalpindi demo area |
| `GET /units` | Operator or admin | Lists simulated units with ID, name, type, coordinates, speed, active flag and status |
| `GET /units/requirements` | Operator or admin | Maps each incident category to the unit types required together |
| `POST /units`, `PATCH /units/{id}` | Admin | Returns the saved unit, with HTTP 201 for creation and 200 for updates |

## Fleet changes

Create a unit with a unique name, unit type, latitude and longitude inside the demo area. Speed defaults to 40 km/h and must be positive. Units start active and available by default. PATCH accepts any nonempty subset of the creation fields.

Admins can set availability to `available` or `unavailable`. Deactivation also sets the unit to unavailable. Reactivating a unit preserves its availability unless the request supplies a new status. An explicit request for an inactive, available unit returns 409. A duplicate name or an edit to a unit reserved by an active dispatch also returns 409. Assignment is managed by the dispatch lifecycle.

Each entry in the requirements list represents one required unit. The simulation uses an ambulance and a police unit for road accidents. Flood and wild-animal incidents require a rescue unit.

## Report payload

```json
{
  "category": "medical",
  "severity": "high",
  "description": "Simulated incident",
  "affected_people": 1,
  "immediate_danger": false,
  "latitude": 33.65,
  "longitude": 73.03
}
```

The server assigns the report ID, owner, creation timestamp, initial `pending` status, and rule-based priority. The Office queue includes the saved coordinates for every report on its current page. New reports outside the demo boundary receive `422` with an explanation. Earlier reports retain their original coordinates. Coordinates use decimal degrees with named latitude and longitude fields. Routing API distances and durations will use metres and seconds.

The account routes use an HTTP-only session cookie. Expected errors include `401` for invalid or missing credentials, `403` for forbidden role actions, `404` for missing resources or reports outside the caller's visibility, and `422` for invalid input.

## Facility website

| Endpoint | Access | Result |
| --- | --- | --- |
| POST /facilities/register | Everyone | Register a station with its service, entrance and required registration_details (contact_name, address, staff_count, staff_roles and equipment) |
| GET /office/facilities | Admin | Review paginated applications |
| PATCH /office/facilities/{id} | Admin | Approve or decline a pending application |
| GET /facilities/inbox | Facility session | Application status and the station’s own paginated incident alerts and road routes |
| POST /facilities/alerts/{id}/acknowledge | Approved assigned facility | Acknowledge once and move a pending report into review |

Facility sign-in uses `portal=facility` in the login JSON and a separate session cookie. The facility account uses the query `?portal=facility` for session lookup and logout.

`GET /facilities/notifications?account=<facility id>&after=<report id>&wait=16` returns the signed-in approved facility ID and up to 50 outstanding report IDs in ascending order. Omit the query on first connection. Waiting requests wake after an assignment commits. Each client remembers its last displayed report per facility.
