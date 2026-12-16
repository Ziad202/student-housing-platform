# Student Housing Platform
## Technical PRD & Team Handoff
**Version 1.1 | Academic project | 14 December 2026**

This updated handoff aligns the agreed product scope with the converted frontend and the Phase 1 and Phase 2 Web Programming requirements. The interface is an academic demonstration, not a live accommodation marketplace. The future commercial name Sakan is outside the current submission.

## 1. Product objective
Help Alexandria University students find affordable short-term Flex stays (nightly) and longer-term Residence accommodation (monthly), filter by faculty, budget, eligibility, capacity and amenities, compare properties and submit reservation requests. Administrators manage properties and review requests. No real payment, instant confirmation, real-time inventory or production authentication is required for the academic MVP; use fictional personal information only.

## 2. Core user journey
Homepage → Explore → Filter and sort → Compare up to three same-category properties → Property details → Reservation → Pending approval confirmation. Comparison is optional. Prices are per booking unit, not necessarily per student. Distance is estimated straight-line distance from the selected faculty using illustrative coordinates. Changing faculty must update distance, filter and sorting consistently.

## 3. Frontend deliverables and integration
| Page | Purpose |
|---|---|
| index.html | Light/dark homepage, search and featured listings |
| explore.html | Dynamic faculty, category, price, capacity and amenity filters |
| compare.html | Side-by-side property comparison |
| property-details.html | Gallery, accommodation details and pricing |
| reservation.html | Validated request form and estimated cost |
| confirmation.html | Request reference and pending approval |
| admin.html | List, add, edit and delete properties; view requests |

The mandatory homepage must match the provided Figma reference in both themes, changing only text and pictures. Other pages use the agreed Mediterranean identity and Warm Dark Editorial theme. Preserve the design when connecting the backend.

## 4. Academic rubric and ownership
| Phase / Part | Deliverable | Owner | Status at handoff |
|---|---|---|---|
| 1 / 1 | Project idea | Ziad + teammate | Defined |
| 1 / 2 | Exact Figma homepage, light/dark, HTML/CSS/JS | Ziad + teammate | Converted; fidelity and images pending |
| 1 / 3 | At least 3 meaningful additional pages | Ziad + teammate | Six additional pages created; browser QA pending |
| 1 / 4 | Main contribution per member | All | Responsibilities assigned; document contributions |
| 2 / 1 | Node.js/Express project structure | Other three members | Pending |
| 2 / 2 | Two Mongoose models, at least five fields each, ten seeded main records | Other three members | Sample data ready; DB implementation pending |
| 2 / 3 | Seven REST routes, filtering, 400/404 errors | Ziad + teammate | Contract proposed; implementation pending |
| 2 / 4 | Real fetch integration, CRUD and persistent requests | Other three members | Pending |
| 2 / 5 | Teamwork and README | Other three members; all contribute | Pending |
| 2 / 6 | Public GitHub, screenshots, submission form | Other three members | Pending |

Deadline: 16 December 2026, 10 PM. Confirm five-person team arrangement with the TA because Phase 1 specifies 6–7 members.

## 5. Handoff status and blockers
- Native HTML/CSS/JavaScript conversion is available in Student_Housing_Academic_Frontend.zip. It contains seven pages, sample data for ten properties and fourteen faculties, and local demo CRUD.
- Node.js smoke tests using a mock DOM passed for core logic. Real browser and exact reference checks remain pending.
- The source ZIP contained 93 Git LFS pointers, not actual photographs. Restore original photographs before presentation; instructions are in the frontend README.
- Local demo persistence is not MongoDB persistence. Replace hardcoded property data and demo reservation storage with API calls. No live backend has been implemented in the handoff.
- Agree on the proposed contract below before coding. The contract follows the current frontend field names, rather than the earlier conceptual schema.

## 6. Definition of done
- Verify homepage fidelity in both themes and all pages in a real browser.
- Run npm install, npm run seed and npm run dev using the documented backend directory.
- Load homepage cards, listing and details from the API; exercise admin CRUD and reservation submission.
- Verify faculty-dependent distance, filtering, sorting, correct pricing, validation, and database persistence after server restart.
- Return clear 400 for malformed IDs or invalid data, 404 for missing records, and appropriate other errors.
- Publish the complete frontend/ and backend/ to a public repository; exclude node_modules and .env; verify access in an incognito window.
- Root README must contain project description, full names and student IDs, actual contributions, tech stack, installation/environment/run instructions, all API routes and screenshots of main pages in light and dark modes.

## 7. Technical integration specification

### Proposed Phase 2 integration contract

Agree on this contract before coding independently. It is a proposal, not an implemented backend. Keep the current frontend design while replacing the mock data and storage with real `fetch()` requests. Use same-origin URLs `/api/...` and return JSON. Do not expose any real student data through a public demo.

## Project structure (final submission)

```
student-housing-platform/
  frontend/                 # The converted pages and static assets
  backend/
    server.js               # Express routes and connection/static serving
    models/
      Property.js
      Reservation.js
    data.js                 # Seed data
    seed.js
    package.json
    .env.example            # Placeholder only, no credentials
  .gitignore
  README.md
```

The rubric requires `npm install`, `npm run seed`, `npm run dev` from the backend folder (document this in the root README). Use `MONGO_URI` and optional `PORT` via environment variables. Do not commit `.env` or `node_modules`.

## Model 1: Property

Match the existing frontend's field names rather than creating a second naming system.

| Field | Type | Requirements |
|---|---|---|
| `_id` | ObjectId | MongoDB identifier |
| `slug` | string | Unique seed identifier, e.g. flex-01; stable for asset filenames |
| `name`, `area`, `description` | string | Required, non-empty |
| `category` | enum | Flex or Residence |
| `rate` | number | Required, positive EGP per booking unit |
| `rateUnit` | enum | night for Flex, month for Residence |
| `bookingUnit` | enum | room, bed, apartment |
| `capacity` | integer | Required, positive |
| `policy` | enum | Male, Female |
| `lat`, `lng` | number | Required illustrative coordinates; valid ranges |
| `amenities`, `rules` | string arrays | Default empty |
| `available` | boolean | Indicative availability |
| `fee`, `feeLabel` | number, string | Nonnegative one-time demonstration fee; label explains it |
| `images` | array of objects | `{src, srcSet}` with public asset URL paths |
| `beds`, `kitchen`, `bathroom`, `privacy` | string | Accommodation details |
| `createdAt`, `updatedAt` | dates | Mongoose timestamps |

For consistent routing, serialize MongoDB `_id` as frontend `id` (string). Preserve `slug` for seed asset names and featured cards. Convert image paths in `docs/properties.seed.json` to same-origin URLs, e.g. `/assets/properties/flex-01-a-800.webp`, when serving frontend as static root. The API should not embed binary photos in JSON. For demo additions, image fallback may be used with clear labeling.

## Model 2: Reservation

| Field | Type | Requirements |
|---|---|---|
| `_id` | ObjectId | MongoDB identifier |
| `propertyId` | ObjectId | Required reference to Property |
| `studentName`, `email`, `phone` | strings | Required; fictional demo data only |
| `university`, `faculty` | strings | Required, validated faculty ID or agreed short label |
| `eligibility` | enum | Male, Female; match property policy |
| `start`, `end` | date/string | Required start; end required for Flex |
| `months` | integer | Required for Residence, positive |
| `guests` | integer | Required, 1 to property capacity |
| `notes` | string | Optional |
| `acknowledge` | boolean | Required true |
| `total` | number | Calculated server-side from property rate, duration and fee |
| `reference` | string | Unique server-generated receipt reference |
| `status` | enum | Default `Pending approval` |
| `createdAt` | date | Server-generated |

Do not trust client-submitted totals, category, availability or prices. Validate IDs, dates, duration, policy and capacity on the server. Use one booking unit per request in this MVP. For nightly stays, total = rate × number of nights + fee; for residence, total = rate × months + fee. Per student is an estimate, total divided by guest count. The current prototype treats fees as one-time amounts; if monthly service fees are intended to recur, both frontend and backend must implement that explicitly. This demo does not implement real-time availability or payments.

## Required routes

| Method and path | Behavior | Success |
|---|---|---|
| GET `/api/properties` | List; support at least `category=Flex` or `Residence` | 200 array |
| GET `/api/properties/:id` | Return one property | 200 object |
| POST `/api/properties` | Validate and create | 201 object |
| PUT `/api/properties/:id` | Validate and update | 200 object |
| DELETE `/api/properties/:id` | Delete if no linked reservation exists | 200 `{message}` |
| GET `/api/reservations` | Return requests for admin demo | 200 array |
| POST `/api/reservations` | Validate and persist a request | 201 object |

Optional filters: policy, minCapacity, maxRate, amenity, facultyId, maxDistanceKm, sort. Use `docs/faculties.seed.json` for the shared 14-faculty dataset. If filtering and distance sorting stay on the client, still implement at least one backend filter to meet rubric. Recompute distance after faculty changes; never use a fixed FCDS distance. Use `400` for missing/invalid fields or malformed ObjectId, `404` for valid ID not found, `409` for deletion blocked by existing requests, `500` for unexpected server errors. Error body: `{ "message": "Readable explanation" }`.

Example reservation POST (replace placeholder ObjectId with actual property ID):

```json
{
  "propertyId": "<MongoDB ObjectId>",
  "studentName": "Demo Student",
  "email": "student@example.com",
  "phone": "01000000000",
  "university": "Alexandria University",
  "faculty": "fcds",
  "eligibility": "Male",
  "start": "2026-12-15",
  "end": "2026-12-17",
  "guests": 2,
  "acknowledge": true,
  "notes": "Fictional demonstration request"
}
```

## Integration mapping

- Homepage: load featured properties using `fetch('/api/properties')` or a filtered endpoint; replace fixed featured IDs with API records selected by `slug` or a `featured` field. Both themes must retain the mandatory reference layout.
- Explore: load API results, maintain dynamic faculty filters, and share the same collection for comparison. Use a loading state, error state and empty state.
- Property details: use `GET /api/properties/:id` and the returned MongoDB ID.
- Reservation: map current form's `details` and `draft` into the agreed POST body. Use server-returned reference/total/status for confirmation only after a successful response. Do not create a success receipt locally when the server fails.
- Admin: replace `saveDemoProperties` with POST/PUT/DELETE and reload from GET; replace `listDemoReservations` with GET. Show API validation errors.
- Remove local mock persistence for properties and reservations from the final academic submission. UI preferences can still be stored locally.
- Test add/edit/delete and reservation requests after server restart to prove MongoDB persistence.

## Responsibilities agreed by the team

Ziad and teammate: complete Phase 1, then implement Phase 2 Part 3 (API routes and validations). Other three members: Parts 1, 2, 4, 5 and 6 (setup, database, integration, teamwork and documentation, GitHub submission). All members should participate in testing and understand their own code. Confirm team-size arrangements with the TA if needed.
