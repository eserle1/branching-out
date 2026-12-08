# Developer Dating App

My Engineering Practices and Principles dating-app assignment.

A React and Express application for creating developer profiles and interacting through stars and matches.

## Features

- Create a developer profile (name, email, location, favourite language, short bio)
- Browse other profiles and filter by location and language
- Send a Star to a profile you like
- When two profiles Star each other they match
- Contact email addresses stay private until there is a match

## Tech stack

- Client: React and Vite (`client/`)
- Server: Express (`server/`), storing data in JSON files
- Tests: Jest and Supertest
- CI: GitHub Actions runs the server tests, client lint and client build

## Prerequisites

- Node.js 20 or newer (this is the version CI uses)

## Setup

Install dependencies for the server and the client:

```bash
cd server
npm install

cd ../client
npm install
```

## Running the app

The server and the client run separately, so use two terminals.

Terminal 1, the API on http://localhost:3001:

```bash
cd server
npm start
```

Terminal 2, the React app on http://localhost:5173:

```bash
cd client
npm run dev
```

Open http://localhost:5173. The client forwards `/api` requests to the server, so start the server first.

## Running the tests

Server tests (profiles, stars, matches and contact access):

```bash
cd server
npm test
```

The tests use temporary JSON files, so they never change the data in `server/data`.

Client checks:

```bash
cd client
npm run lint
npm run build
```

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the server is running |
| GET | `/api/profiles` | List public profiles (no emails) |
| POST | `/api/profiles` | Create a profile |
| PUT | `/api/profiles/:profileId` | Update a profile |
| POST | `/api/profiles/:targetUserId/stars` | Send a Star (body: `fromUserId`) |
| GET | `/api/profiles/:profileId/stars` | List Stars a profile has sent |
| GET | `/api/profiles/:profileId/matches` | List a profile's matches |
| GET | `/api/profiles/:profileId/contact?viewerId=` | Reveal an email, matched profiles only |

## Project structure

```text
client/   React app (components, styles)
server/
  src/    Express app, services and JSON repositories
  data/   Sample profiles, stars and matches
  tests/  Jest and Supertest tests
```

## Sample data

`server/data` contains fictional profiles, stars and matches so the app has something to show. Profiles you create while running the app are saved to `server/data/profiles.json` too. To go back to the sample data before committing:

```bash
git restore server/data
```

