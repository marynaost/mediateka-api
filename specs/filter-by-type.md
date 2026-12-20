# Filter by type

## Goal

A user can see only the items of one type in their list, for example only books. A user who does not ask for this filter gets the list as it is now.

## Done when

### Filter

- The client can ask for the list of items of one type with the `type` query parameter, the same as `status`: `book`, `movie`, `series` or `game`.
- The list holds only the user's items of that type.
- `totalItems` and `totalPages` count only the items of that type.
- When the client does not ask for the filter by type, the list holds the items of all types, as before.

### With the status filter, the sort and pages

- The filter by type works together with the status filter. The list holds only the items that have both the type and the status.
- The filter by type works together with the sort by rating. The sort orders only the filtered items.
- The filter by type works together with pages. Each filtered item is on exactly one page.

### Errors

Each of these requests returns 400:

- An unknown type, for example `podcast`.
- An empty type.
- A type that is given more than once.
- A type with any capital letter, for example `Book` or `BOOK`. Only lower case is valid.

These 400 responses have the same format as the errors of the status filter.

### Upkeep

- `docs/openapi.yaml` describes the filter by type, its values and the 400 errors.

## Edge cases

- **No items of the type**, or none after the status filter, for example no completed games. The response is 200 with an empty list, `totalItems: 0` and `totalPages: 0`. It is not an error.
- **An item whose type changed.** The type can change after creation, so the item is in the list of its current type only.
- **Another user's items.** They are not in the list and are not counted, with or without the filter by type.

## Out of scope

- Several types in one request. To get books and movies, the client makes two requests.
- The number of items of each type in one response, for example "5 books, 3 movies".
- Search by title and filters other than status and type.
- New types, for example `podcast`.

## Open questions

None at the moment.
