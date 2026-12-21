# mediateka-api

## Docs

- `PRD.md`: product scope and business rules. Read it before you add or change a feature or a business rule, and before you report product behavior as a bug.
- `ROADMAP.md`: planned tasks in priority order. Read it when you choose or start the next task.
- `specs/`: one specification per feature. Read the feature's file before you plan, implement, test or review that feature.
- `docs/openapi.yaml`: the API description that `/docs` shows. Update it in the same change when you add, change or remove an endpoint, including its validation, responses and errors. `src/docs/openapi-routes.test.ts` fails when a route and the paths in this file do not match.

## User isolation

Users must never see each other's items. For each new media route or query, filter by `userId` and add a test with a second user to `describe("another user's items")` in `src/media/media.router.test.ts`.

## Reuse before you write new code

- Request validation: `validate` in `src/middleware/validate.ts`. Use `z.strictObject` for bodies, and build new schemas from `mediaTypeSchema`, `mediaStatusSchema` and `ratingSchema` in `src/media/media.schema.ts`.
- Current user: `authenticate` on the route, then `getAuthUser(res)` in the controller, both from `src/middleware/authenticate.ts`.
- Any write to `status`, `rating` or `completedAt`: `applyCompletionRule` in `src/media/completion-rule.ts`. The database does not enforce this rule.
- Errors: throw `createError` from `http-errors` and let `errorHandler` respond. For a field error that a schema cannot express, throw a `ZodError`, as `applyCompletionRule` does, so that the 400 response keeps the same format.

## Checks

After a code change, run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm test`.

## Pitfalls

- Ask the user before you run `npm run db:reset`: it deletes all data in `dev.db`. For a clean test database, `npm test` is enough.
- In controllers, read `res.locals.query` and `res.locals.params`. `req.query` and `req.params` hold raw strings without defaults, even after `validate`.
