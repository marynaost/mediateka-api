# Mediateka: product requirements

## Product

Mediateka is a REST API for a personal list of books, movies, series and games. A user records what they plan to read, watch or play, what is in progress and what they completed, and rates completed items.

Each user is one person who keeps their own private list. This is a learning project: there are no real users and no client app. Users are created only to confirm that the API works, and all data is fictional.

## Main features

- Register, log in, log out and get the current user.
- Add, view, change and delete media items.
- List items page by page, newest first, with an optional status filter, an optional type filter and an optional sort by rating.

## Business rules

### Items

- An item has a title (1 to 100 characters), a type (`book`, `movie`, `series`, `game`) and a status (`planned`, `in_progress`, `completed`). The default status is `planned`. Any status can change to any other.
- The type can change after creation.
- Duplicates are allowed: one user can have several items with the same title and type.
- Deletion is permanent. The API deletes at once; if a client app is built, it must ask the user to confirm first.

### Completion and rating

- A rating is a whole number from 1 to 5. It is optional, and only a completed item can have one.
- A rating can be replaced, but it cannot be removed while the item stays completed.
- The server sets the completion date when an item becomes completed. The date does not change while the item stays completed.
- When an item leaves `completed`, its rating and completion date are cleared without a warning.

### Accounts and privacy

- **Most important rule:** a user sees and changes only their own items. Another user's item looks like it does not exist.
- One account per email. Letter case in the email does not matter. A password has at least 8 characters.
- A session ends 7 days after login, even if the user is active. A user can have several sessions at the same time, and logout ends only the current one.

## Out of scope

- A "dropped" status.
- Shared or public lists, and an admin role.
- Password reset and account deletion.
- Completion dates entered by the user.
- A history of repeated reading, watching or playing.
- Search, sorting other than by rating, and filters other than status and type. They may come later.

## Open questions

None at the moment.
