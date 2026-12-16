# Student Housing Platform

An academic web app for browsing illustrative student accommodation around Alexandria University. **Flex** stays are priced nightly and **Residence** stays are priced monthly. Students can filter listings, compare up to three stays in one category, and submit a request for approval. The administration page manages listings and displays saved requests.

## Technology

- Frontend uses native HTML, CSS, JavaScript modules and the Fetch API.
- Backend uses Node.js, Express, MongoDB and Mongoose.
- The demo runs as one Express process and serves the frontend and API on the same origin.
- Listings, faculty coordinates and student details are illustrative. Use fictional names and contact information in the demo.

## Run locally

Install Node.js 22 or later and start a MongoDB server. Use the local URI from the example or supply a URI for your own development database.

```sh
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The optional `PORT` overrides the default port. `MONGO_URI` defaults to `mongodb://127.0.0.1:27017/student_housing`. The development server binds to loopback by default. The seed inserts ten properties by slug and preserves existing edits and reservation requests on repeat runs.

Run `npm run seed` to apply the new galleries to existing demo properties that still use the original default photos. Run `npm run build` to check production JavaScript and local image references, then `npm start` to serve the production app. The native frontend is served directly.

## API routes

| Method | Route | Result |
|---|---|---|
| GET | `/api/properties` | `200` list of properties. Accepts `?category=Flex` or `?category=Residence`. |
| GET | `/api/properties/:id` | `200` property by MongoDB ID. |
| POST | `/api/properties` | `201` newly created property. |
| PUT | `/api/properties/:id` | `200` updated property. Send the full editable fields. |
| DELETE | `/api/properties/:id` | `200` deletion message. Returns `409` when the property has a request. |
| GET | `/api/reservations` | `200` saved reservation requests for the demo administration page. |
| POST | `/api/reservations` | `201` saved request with server-generated `reference`, `total` and `Pending approval` status. |

Errors use JSON with a readable `message`. A malformed ID or invalid input returns `400`. A valid ID that has no matching record returns `404`. Use dates in `YYYY-MM-DD` format and a faculty ID from [the faculty dataset](frontend/data/faculties.json). Send `start` and `end` for a Flex stay, or `start` and `months` for a Residence stay. The server calculates one booking unit’s price from its rate, the stay duration and one application of the fee.

## Screenshots

| Page | Light | Dark |
|---|---|---|
| Home | [Light](docs/screenshots/home-light.jpg) | [Dark](docs/screenshots/home-dark.jpg) |
| Explore | [Light](docs/screenshots/explore-light.jpg) | [Dark](docs/screenshots/explore-dark.jpg) |
| Property details | [Light](docs/screenshots/details-light.jpg) | [Dark](docs/screenshots/details-dark.jpg) |
| Reservation | [Light](docs/screenshots/reservation-light.jpg) | [Dark](docs/screenshots/reservation-dark.jpg) |
| Administration | [Light](docs/screenshots/admin-light.jpg) | [Dark](docs/screenshots/admin-dark.jpg) |

The home screenshots show the layout adapted from the team's [published Student Housing prototype](https://student-housing-80096443.figma.site/). Featured listings, prices and faculty options come from the application data. The course's separate Premium Stays Figma file still needs to be checked for exact Phase 1 fidelity.

## Team

Full names, student IDs and individual contributions are pending confirmation from the team. The handoff assigns Phase 1 and Phase 2 API routes to Ziad and a teammate, with setup, data, integration and submission shared among the other three members.

## Photo credits

The ten seeded properties use 17 generated photos and three photos recovered from the supplied Figma archive via the team's published site. The recovered files matched the archive's Git LFS checksums. All photos illustrate fictional listings, and each gallery is unique. The four legacy photos remain available to administrators under the Unsplash License. [Josh Applegate](https://unsplash.com/photos/a-dimly-lit-room-with-a-bed-and-a-window-s1-kUQN1RCU), [Alex Tyson](https://unsplash.com/photos/a-bedroom-with-a-bed-and-a-desk-in-it-MjjCUeiZMdY), [Francesco Ungaro](https://unsplash.com/photos/sunlit-hallway-leading-to-a-bedroom-with-a-bed-_y2-c0z93dI) and [Clay Banks](https://unsplash.com/photos/a-blue-couch-sitting-in-a-living-room-next-to-two-windows-nL2CbhdingE).

The homepage hero photo comes from the team's [published prototype](https://student-housing-80096443.figma.site/).

[Image sources, compression sizes and desktop/mobile measurements](docs/image-audit.md).
