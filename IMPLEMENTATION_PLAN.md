# Student Housing Platform implementation plan

## Goal

Deliver the Alexandria University housing demo as one Node.js, Express and MongoDB project. Students can browse Flex and Residence listings, filter by faculty and accommodation needs, compare properties and submit a reservation request. Administrators can manage properties and view requests.

## Work sequence

1. Recover the original frontend archive and open the course Figma reference. Reuse the existing frontend if recovered. Apply the Phase 1 reference to the landing page in both themes and keep the Mediterranean design for the internal pages.
2. Set up Express, MongoDB and the `Property` and `Reservation` models. Seed ten illustrative properties by stable slug. Share the 14-faculty dataset between the server and browser.
3. Implement the seven routes listed in the [README](README.md). Validate request inputs on the server. Calculate the reservation total for one booking unit and generate its reference and pending status when the request is saved.
4. Load listings and details through the API. Recalculate the distance when the selected faculty changes. Limit comparisons to two or three properties in the same category. Show the reservation receipt only after successful submission. Replace demo admin storage with API-backed CRUD.
5. Verify the app with a clean install and seed. Exercise both booking formulas, invalid IDs and inputs, linked-property deletion, and persistence after restart. Check desktop and mobile layouts and capture the main pages in both themes.
6. Complete the team details, publish the project to its designated public GitHub repository, check anonymous access and submit the repository link in the course form. Confirm the five-person team arrangement with the TA.

## Team and deadline

The technical handoff assigns Phase 1 and Phase 2 API routes to Ziad and a teammate. The other team members handle backend setup, database seeding, frontend integration, documentation and submission. Everyone participates in verification. The course deadline is **16 December 2026, 10 PM Cairo time**. The target in the approved plan was to finish submission by 8 PM.

## Reference assets

The landing page uses the team's [published Student Housing prototype](https://student-housing-80096443.figma.site/) as its current design reference. The original conversion archive and the course's separate Premium Stays design are needed to verify exact Phase 1 fidelity.
