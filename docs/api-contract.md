# Draft API contract

The frontend sends JSON to FastAPI. The API handles permissions and persistence in SQLite. The routing and allocation functions will live independently of HTTP handlers. Health, accounts, incident submission and the Office routes are implemented. User report history and unit routes remain proposed.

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
| `GET /emergencies` | Public user or operator | Lists the caller's reports for public users and the incident queue for operators |
| `GET /emergencies/{id}` | Report owner or operator | Returns the requested report |
| `GET /units` | Operator or admin | Lists simulated units |
| `POST /units`, `PATCH /units/{id}` | Admin | Creates or updates a simulated unit |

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

The server assigns the report ID, owner, creation timestamp, initial `pending` status, and rule-based priority. Coordinates use decimal degrees with named latitude and longitude fields. Routing API distances and durations will use metres and seconds.

The account routes use an HTTP-only session cookie. Expected errors include `401` for invalid or missing credentials, `403` for forbidden role actions, `404` for missing resources or reports outside the caller's visibility, and `422` for invalid input.
