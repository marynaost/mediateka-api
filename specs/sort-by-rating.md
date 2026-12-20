# Sort by rating

## Goal

A user can see their list ordered by rating, so that the best or the worst rated items come first. A user who does not ask for this order gets the list as it is now.

## Done when

### Order

- The client can ask for the list sorted by rating.
- The client can choose the direction: highest rating first, or lowest rating first.
- When the client asks for the sort by rating and gives no direction, the list is highest rating first.
- Items without a rating come after all rated items, in both directions.
- Items with the same rating are newest first, in both directions. This includes the items without a rating at the end of the list.
- When the client does not ask for the sort by rating, the list is newest first, as before.

### With the status filter and pages

- The sort by rating works together with the status filter.
- The sort by rating works together with pages. Each item is on exactly one page.
- The sort changes only the order. The same items are returned and counted as without the sort.

### Errors

- An unknown sort returns 400.
- An unknown direction returns 400.
- A direction without the sort by rating returns 400.
- These 400 responses have the same format as the other validation errors of the list.

### Upkeep

- `docs/openapi.yaml` describes the sort, its directions, the default direction and the 400 errors.

## Edge cases

- **No rated items on the list or after the filter**, for example with `status=planned` or `in_progress`. Only completed items have a rating, so all items are in the unrated group. The order is newest first, the same as without the sort.
- **All items have the same rating.** The order is newest first.
- **Lowest rating first.** Items without a rating still come last. They do not come before the rating 1.
- **Another user's items.** They are not in the list and are not counted, with or without the sort.

## Out of scope

- Sorting by any other field, such as title, type, status or completion date.
- An oldest-first order.
- A sort by several fields that the client chooses.
- The filter by type. It is a separate task in `ROADMAP.md`.

## Decisions

- The request uses `sort=rating` and `order=desc` or `order=asc`. Without `order`, the order is `desc`.
- A `sort` or an `order` that is given twice, or with an empty value, returns 400, the same as `status`.

## Open questions

None at the moment.
