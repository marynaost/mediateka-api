# API documentation

## Goal

A developer can learn the whole API and try it from one page in the browser, without reading the code. The page describes the API as it is now.

## Done when

### Page

- The app serves a Swagger UI page at `/docs`.
- The page opens without login, in every environment, including production.

### Description

- The API description is in `docs/openapi.yaml`, in the OpenAPI format, in English.
- For every endpoint, the page shows what it accepts, what it returns and which errors it gives.
- The listed errors include the general ones that the endpoint can give, such as a malformed JSON body (400) and an internal error (500).
- The `DELETE` description says that deletion is permanent.
- The description matches the business rules in `PRD.md` and the actual responses of the API.

### Requests from the page

- Every request can be sent from the page, including `DELETE`, with no extra confirmation.
- The login form is prefilled with the demo user: `demo@example.com` and `password123`.
- A user can log in as the demo user without typing anything, and then send requests from the page as that user.
- The registration form is prefilled with an email other than the demo user's.

### Upkeep

- `README.md` mentions the `/docs` page.
- The Docs section of `CLAUDE.md` has a line that says to update `docs/openapi.yaml` when an endpoint changes.
- A test checks that the routes of the app and the paths in `docs/openapi.yaml` match: paths and methods.

## Edge cases

- **The demo user does not exist.** It exists only after `npm run db:reset`; without it, login returns 401. The login description says so.
- **No session, or an expired one.** The page still opens. Requests that need a session return 401.
- **Registration with a taken email**, for example the demo user's: returns 409.
- **Another user's item.** A request from the page gets the same response as for an item that does not exist.

## Out of scope

- A download of the description file from the app. It is available in the repository.
- Changes to the behavior of existing endpoints. A bug found while writing the description is reported to the user, not fixed.
- Sorting by rating and the filter by type. They are separate tasks in `ROADMAP.md`, and each adds its own description.
- An automatic check of parameters, bodies and responses against the code. Accepted risk: if the `CLAUDE.md` rule is forgotten, they go stale unnoticed.
- API versions, descriptions in other languages and a custom page design.

## Open questions

None at the moment.
