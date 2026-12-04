# Event Planner

This collaborative event-planning application helps hosts organize events in one shared workspace. Usually, planning events involves chaotic group chats, lost receipts, and a plethora of folders, documents, and spreadsheets, but our app will centralize the information all on one platform. Instead of juggling group chats, note sheets, spreadsheets, and scattered documents, users can manage event details, coordinate tasks, track expenses, and collaborate with others in one place!

## Features

- **User Authentication:** Register, log in and log out. Passwords are hashed with bcrypt, and logged-out users are sent to the login page.
- **Event Workspaces:** Create and manage individual event workspaces.
- **Event Search:** Search your events by name, location or description from the dashboard.
- **Collaboration:** Invite other users to collaborate on an event.
- **Itinerary:** Create, edit, and organize event schedules.
- **Task Management:** Create planning checklists, assign tasks, and track their completion.
- **Budget Tracking:** Record expenses and calculate equal cost splits.
- **Supply Lists:** Organize supplies needed for each event.
- **Calendar Export:** Download any event as a calendar file and add it to Google or Apple Calendar.
- **RSVPs:** Share a link so guests can answer Attending, Maybe or Declined, and the host sees who's coming.

## Tech Stack

- **Frontend:** React, Vite
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Database Connection:** Node.js `pg` package
- **Version Control:** Git and GitHub

## To Run the App

### Prerequisites
- Node.js
- npm
- Git
- PostgreSQL

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/gracellii/35L--Event-Planner.git
   ```

2. Navigate into the project directory:

   ```bash
   cd 35L--Event-Planner
   ```

3. Install backend dependencies:

   ```bash
   npm install
   ```

4. Install frontend dependencies:

   ```bash
   cd client
   npm install
   cd ..
   ```

### Database Setup

For each developer to configure their own PostgreSQL database,

1. Create a PostgreSQL database named `event_planner`.

2. Create a `.env` file in the project root. See `.env.example` as a template.

3. Fill in your own PostgreSQL credentials

4. Initialize the database by running the SQL statements in `server/schema.sql` using pgAdmin or another PostgreSQL client.

5. Apply all database migrations in `server/migrations/`, in order (accounts and events, invitations, event budgets). They only add columns and tables, so they are safe to run on an existing database:

   ```bash
   for f in server/migrations/*.sql; do psql -d event_planner -f "$f"; done
   ```
   
6. Add a `JWT_SECRET` line to your `.env` (see `.env.example`). Any long random string works, for example:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   `JWT_SECRET` is required when `NODE_ENV` is `production`: the server refuses to start without it. During local development it falls back to a development key.

### Running the Application

From the root directory, run:

```bash
npm run client
```
to start the frontend

```bash
npm run server
```
to start the backend

```bash
npm run dev
```
to run both ends
 
### Running the Tests

The server tests (21 tests) cover user accounts, event workspaces and event search. They use their own database, so they don't touch your data, and test setup applies every file in `server/migrations` automatically. Create the database once, then run them:

```bash
createdb event_planner_test
npm test
```
#### End-to-end tests

The end-to-end tests use [Playwright](https://playwright.dev/) to open a real browser and click through the app: signing up, logging in and out, creating an event, and searching. They start the server and client themselves, using a separate `event_planner_e2e` database. One-time setup:

```bash
createdb event_planner_e2e
npx playwright install chromium
```

Then stop `npm run dev` if it's running, and run:

```bash
npm run test:e2e
```

To watch the browser while the tests run, use `npx playwright test --headed`.

## App Pages

| Page | URL | Story |
|---|---|---|
| Log in / Create account | `/login`, `/register` | 1 (Ananya) |
| Your events (dashboard) | `/dashboard` | 2 (Ananya) |
| Event page | `/events/:id` | 2 (Ananya) |
| Itinerary | `/events/:id/itinerary` | 4 (Natalie) |
| Planning checklist | `/events/:id/planning-checklist` | 5 (Natalie) |
| Budget tracker | `/events/:id/budget` | 6 (Natalie) |
| Supply list | `/events/:id/supplies` | 7 (Grace) |
| Planning team | `/events/:id/team` | 3 (Mark) |
| RSVPs (host view) | `/events/:id/rsvps` | 8 (Mark) |
| RSVP (guest share link) | `/rsvp/:token` | 8 (Mark) |


You need to be logged in to see every page except log in and create account.

## API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register` | `{ email, password, name? }` creates an account |
| POST | `/api/auth/login` | `{ email, password }` logs in |
| POST | `/api/auth/logout` | logs out |
| GET | `/api/auth/me` | the logged-in user |
| GET | `/api/events?q=` | the logged-in user's events; optional `q` filters by name, location or description |
| POST | `/api/events` | `{ name, date?, startTime?, endTime?, location?, description? }` creates an event, with you as host |
| GET | `/api/events/:id` | one event (404 if you don't have access) |
| POST | `/api/events/:id/invites` | `{ email }` the host invites a registered user |
| GET | `/api/events/:id/invites` | the event's members and pending invites |
| GET | `/api/invites` | invites waiting for the logged-in user |
| POST | `/api/invites/:id/accept` | accept an invite and join the planning team |
| POST | `/api/invites/:id/decline` | decline an invite |
| GET | `/api/events/:id/calendar.ics` | download the event as a calendar file (members only) |
| GET | `/api/rsvp/:token` | the event behind a share link, your RSVP and the counts |
| PUT | `/api/rsvp/:token` | `{ status }` set or change your RSVP |
| GET | `/api/events/:id/rsvps` | counts and names by status (host and co-host only) |

Passwords must be 8 to 72 characters and include a letter and a number.

To require login on a route, add `router.use(requireAuth)` (from `server/middleware/auth.js`). Then `req.user` is the logged-in user. Who can see which event is stored in the `event_members` table.


## Diagrams

### Sequence Diagram

This sequence diagram illustrates the interaction between the user interface, backend, and database when editing an existing itinerary item. This interaction assumes that the user has already logged in, created an event, and has opened the iternary page. It starts with the user viewing an existing item in the itinerary. When the user edits an item, the React frontend calls the component function and updates the UI to show the edit activity form, passing the current activity as a parameter. After clicking to Save Changes, the UI component sends a PUT request to the backend router to update the itinerary item. The router also receives the event ID as a parameter. Before the server modifies the database, it checks if the user is authorized to edit the details as a member of the event's workspace by querying the event_members data table for matching event and user IDs. The backend uses the resulting query response to determine if the user is authorized. If not, the error message passes from the server to the client to display to the user. If the user is authorized, the existing record is modified using an UPDATE SQL query, and the change is passed as JSON to the client, as well as a successful stats code. The UI then displays the updated sorted itinerary to the user. 

```mermaid
sequenceDiagram
    actor user_1 as user_1: User
    participant Client as Client: itinerary.jsx 
    participant Server as Server: itinerary.js
    participant db as : PostgreSQL Database

    user_1->>Client: Click Edit on activity
    activate Client
    Client->>Client: startEditing(activity)
    Client-->>user_1: Display edit form with current activity data
    deactivate Client

    user_1->>Client: Edit title, time, and description
    user_1->>Client: Click Save Changes
    activate Client
    Client->>Client: saveEdit(activity.id)

    Client->>Server: PUT /api/itinerary/:eventId/:id
    activate Server

    Server->>db: Check event membership (SELECT FROM event members data table)
    activate db
    db-->>Server: Membership query result
    deactivate db

    Server->>Server: Validate membership record 

    alt User is not authorized
        Server-->>Client: access error message
        Client-->>user_1: Display access error
    else User is authorized
        Server->>db: UPDATE itinerary
        activate db
        db-->>Server: Updated itinerary row (result.rows[0])
        deactivate db

        Server-->>Client: 200 OK + updated activity JSON

        Client->>Client: Update activities state with returned activity
        Client->>Client: Sort activities by time
        Client-->>user_1: Display updated itinerary
    end

    deactivate Server
    deactivate Client
```
### Class Diagram
#### Design decision: how users connect to events
These class diagrams describe the relationships between users and events. The first diagram is the original structure, which we used as a base at the beginning of the project. The second diagram shows the more developed design we chose over the original schema.

These UML class diagrams model our database schema: each class is a PostgreSQL table (`server/schema.sql` and `server/migrations/001_accounts_and_workspaces.sql`), attributes are columns, and the lines are foreign-key relationships. We don't use JavaScript classes, so there are no methods; the operations on this data live in the Express routes, such as `GET /api/events/:id` in `server/routes/events.js`, which joins `event_members` to decide who can open an event. The sequence diagram above shows the same `event_members` check in action when a member edits an itinerary item in `server/routes/itinerary.js`.

Our initial design, which was later rejected, had one owner column. One event was linked to one `user_id`, so only one person could plan an event. This design did not have any host or collaborator roles.

```mermaid
classDiagram
    direction LR
    class User {
        +int id PK
        +string email UNIQUE
        +string name
    }
    class Event {
        +int id PK
        +int user_id FK owner
        +string name
    }
    User "1" -- "0..*" Event : owns
```

The chosen design combined tables with roles in `event_members.` This allowed events to have many members and each user to have a specified role. The expanded design was crucial for nearly every event route, including the budget, planning tasks, invitations, and more. Each feature needed to check users' membership through the `event_members` table.

```mermaid
classDiagram
    direction LR
    class User {
        +int id PK
        +string email UNIQUE
        +string name
    }
    class EventMember {
        +int event_id PK FK
        +int user_id PK FK
        +string role
    }
    class Event {
        +int id PK
        +int user_id FK 
        +string name
    }
    User "1" -- "0..*" EventMember
    Event "1" -- "1..*" EventMember
```

This worked when Mark built invites: accepting an invite only adds a `'collaborator'` row to `event_members`, with no table changes.

`events.user_id` is still saved as the creator for compatibility with Grace's schema, but access is decided only by `event_members`.

## Team

Ananya Rai, Natalie Ngo, Mark Rivas, Grace Li
