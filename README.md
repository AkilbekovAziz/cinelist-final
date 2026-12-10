# 🎬 CineList — Full-Stack Movie App with JWT Auth

Final project for **Web Application Development** (KBTU, Fall 2026).

A movie catalog where anyone can browse, search, filter and sort movies and read reviews,
and registered users can add movies, write reviews and keep a private watchlist.

**Problem it solves:** one place to find a movie (by genre, director, years, rating), see what other
people think of it, and remember what you plan to watch, what you are watching and what you have seen.

- **Backend:** Django 5.2 + Django REST Framework + SimpleJWT
- **Frontend:** React 19 + Vite + React Router 7 (served by nginx)
- **Database:** PostgreSQL 16
- **Run:** Docker Compose, three separate services: `frontend`, `backend`, `db`

![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django) ![DRF](https://img.shields.io/badge/DRF-3.16-red) ![JWT](https://img.shields.io/badge/auth-JWT-black?logo=jsonwebtokens) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)

## Quick start

You only need **Docker Desktop** (with Docker Compose).

```bash
git clone https://github.com/AkilbekovAziz/cinelist-final.git
cd cinelist-final
cp .env.example .env      # then put your own secret key and database password into .env
docker compose up --build
```

Wait until the backend log says `Listening at: http://0.0.0.0:8000`, then open:

| What | URL |
|------|-----|
| **Web app (React)** | http://localhost:3000 |
| REST API | http://localhost:8000/api/ |
| Swagger docs | http://localhost:8000/api/docs/ |
| Django admin | http://localhost:8000/admin/ |

**There are no demo accounts.** Open http://localhost:3000/register, create your own account and log in.
The database starts with a movie catalog (12 genres, 12 directors, 17 movies); reviews and watchlists
are created by the users themselves.

**Secrets:** `.env` is in `.gitignore`. `docker-compose.yml` and the code contain no passwords or keys:
Compose stops with a clear message if `DJANGO_SECRET_KEY` or `POSTGRES_PASSWORD` is missing.

Useful commands:

```bash
docker compose down              # stop (data is kept in the pgdata volume)
docker compose down -v           # stop and delete the database
docker compose exec backend python manage.py seed_data --reset   # fresh movie catalog
docker compose exec backend python manage.py createsuperuser     # admin account
```

## Requirements checklist

| Requirement | Where |
|-------------|-------|
| 3+ entities with one-to-one, one-to-many, many-to-many | `User 1–1 Profile`, `Director 1–* Movie`, `Movie *–* Genre`, plus `Review` and `WatchlistItem` (see diagram) |
| Starter catalog | `backend/movies/management/commands/seed_data.py`, runs on start: 12 genres, 12 directors, 17 movies. **No user accounts are seeded** |
| 12+ API endpoints | 28 endpoint/method groups, see [`docs/API.md`](docs/API.md) |
| Filtering, search, sorting, pagination via query params | `?search=`, `?genre=`, `?director=`, `?year_min=`, `?year_max=`, `?min_rating=`, `?mine=`, `?ordering=`, `?page=`, `?page_size=` (`movies/filters.py`, `movies/pagination.py`) |
| Query params kept after reload | Movies page and Watchlist page read and write filters with `useSearchParams` (URL is the source of truth) |
| API services separated from UI | `frontend/src/api/*Service.js`; components never build URLs or call `fetch` |
| Guest vs user content | guests browse only; users add/edit movies, review, watchlist, profile, "only my movies" filter |
| API documentation | [`docs/API.md`](docs/API.md) + Swagger UI at `/api/docs/` |
| Full CRUD | `GET / POST / PUT / PATCH / DELETE` for genres, directors, movies, reviews, watchlist |
| Public GET, protected POST/PUT/PATCH/DELETE | `IsAuthenticatedOrReadOnly` in `settings.py` and the views; no token → `401` |
| Signup, login, JWT | `/api/auth/register/`, `/api/auth/login/`, `/api/auth/refresh/`, `/api/auth/logout/` |
| 2+ protected frontend routes | `/profile`, `/watchlist`, `/movies/new`, `/movies/:id/edit` (wrapped in `ProtectedRoute`) |
| Show user info, update username, change password | Profile page → `GET/PATCH /api/auth/me/`, `POST /api/auth/change-password/` |
| API errors, loading states, JWT handling | `frontend/src/api/client.js`, `Spinner`, `ErrorMessage`, auto token refresh |
| Separate Docker services | `docker-compose.yml`: `db`, `backend`, `frontend` |
| Postman collection | `postman/CineList-Final.postman_collection.json` (84 requests, 128 tests) |

## Architecture

```
                         your computer
 ┌───────────────────────────────────────────────────────────────────┐
 │ Browser ── http://localhost:3000 ─┐         Postman ── :8000 ─┐    │
 │                                   ▼                           │    │
 │  ┌──────────── Docker network (created by Compose) ───────────┼──┐ │
 │  │  frontend  (nginx + built React app)                       │  │ │
 │  │     /            -> index.html (React Router)              │  │ │
 │  │     /api/*       -> proxy to http://backend:8000 ──┐       │  │ │
 │  │                                                    ▼       ▼  │ │
 │  │  backend   (Django + DRF + SimpleJWT + Gunicorn) :8000        │ │
 │  │                         │  host "db", port 5432               │ │
 │  │                         ▼                                     │ │
 │  │  db        (postgres:16-alpine)  ── volume "pgdata"           │ │
 │  └───────────────────────────────────────────────────────────────┘ │
 └───────────────────────────────────────────────────────────────────┘
```

The browser only talks to `localhost:3000`. nginx forwards `/api/...` to the backend container,
so the frontend and API share one origin and the browser does not need CORS.

## Data model

```
 User ──1:1── Profile (bio, city, favorite_genre → Genre)
  │
  ├──1:*── Review ──*:1── Movie ──*:1── Director
  │                        │
  └──1:*── WatchlistItem ──┘ (user ↔ movie, status, note)
                           │
                     Movie *:* Genre   (join table movies_movie_genres)
```

| Relationship | Type | Code |
|---|---|---|
| User ↔ Profile | one-to-one | `Profile.user = OneToOneField(User)` (`accounts/models.py`), created by a `post_save` signal |
| Director → Movies | one-to-many | `Movie.director = ForeignKey(Director, PROTECT)` |
| Movie ↔ Genres | many-to-many | `Movie.genres = ManyToManyField(Genre)` |
| User → Reviews, Movie → Reviews | one-to-many | `Review.author`, `Review.movie` (one review per user per movie) |
| User ↔ Movies (watchlist) | many-to-many through a model | `WatchlistItem(user, movie, status, note)` |

## API

Full documentation with every endpoint, query parameter, body and status code: **[`docs/API.md`](docs/API.md)**.

Base URL: `http://localhost:8000/api` (or `http://localhost:3000/api` through nginx).
Protected requests need the header `Authorization: Bearer <access token>`.

### Auth

| Method | URL | Auth | Body | Result |
|---|---|---|---|---|
| POST | `/auth/register/` | – | `username, email?, password, password2` | `201` user + `access` + `refresh` |
| POST | `/auth/login/` | – | `username, password` | `200` `access` + `refresh` (`401` wrong password) |
| POST | `/auth/refresh/` | – | `refresh` | `200` new `access` + new `refresh` (old one is blacklisted) |
| POST | `/auth/verify/` | – | `token` | `200` valid / `401` invalid |
| POST | `/auth/logout/` | ✅ | `refresh` | `205`, refresh token is blacklisted |
| GET | `/auth/me/` | ✅ | – | current user + profile |
| PUT/PATCH | `/auth/me/` | ✅ | `username, email, first_name, last_name, profile{bio, city, favorite_genre}` | updated user |
| POST | `/auth/change-password/` | ✅ | `old_password, new_password, new_password2` | `200` + a fresh token pair |

### Resources

| Resource | List / create | Detail (get, put, patch, delete) | Who can write |
|---|---|---|---|
| Genres | `/genres/` | `/genres/{id}/` | any logged-in user |
| Directors | `/directors/` | `/directors/{id}/` | any logged-in user (`409` if the director still has movies) |
| Movies | `/movies/` | `/movies/{id}/` | create: logged-in; edit/delete: only the user who added it (`403`) |
| Reviews | `/reviews/` | `/reviews/{id}/` | create: logged-in; edit/delete: only the author (`403`) |
| Watchlist | `/watchlist/` | `/watchlist/{id}/` | **all methods need a token**; you only see your own items |

`GET` on genres, directors, movies and reviews is **public**. `GET /api/health/` checks the database.

Query parameters (lists): movies `search, genre, director, year_min, year_max, min_rating, mine, ordering, page, page_size`;
reviews `movie, author, min_rating, search, ordering, page, page_size`; watchlist `status, search, ordering`;
genres/directors `search, ordering`. Example: `GET /api/movies/?search=the&genre=2&ordering=-avg_rating&page=1&page_size=6`.

Example movie body: `{"title": "Oppenheimer", "year": 2023, "director": 1, "genre_ids": [2, 10], "description": "..."}`

Status codes: `200 OK`, `201 Created`, `204 No Content`, `400` validation error (field → messages),
`401` no/invalid/expired token, `403` not the owner, `404` not found (or someone else's watchlist item), `409` conflict.

## Frontend

| Route | Access | What it does |
|---|---|---|
| `/` | public | Movie catalog with search, filters, sorting and pages, all kept in the URL (`/?genre=1&ordering=-avg_rating&page=2`) |
| `/movies/:id` | public | Movie details and reviews; logged-in users can add to watchlist and write a review |
| `/login`, `/register` | guests only | Login / signup forms with validation errors |
| `/profile` | 🔒 protected | User info, edit username and profile, change password, decoded JWT payload |
| `/watchlist` | 🔒 protected | Private watchlist: add, change status, edit note, remove, status tabs and sort in the URL (`/watchlist?status=watched`) |
| `/movies/new`, `/movies/:id/edit` | 🔒 protected | Create / edit a movie (director, many genres) |

Key files:

- `src/api/client.js` — `fetch` wrapper: adds `Authorization: Bearer`, on `401` refreshes the token once and repeats the request, turns DRF errors into readable messages.
- `src/api/authService.js`, `moviesService.js`, `reviewsService.js`, `watchlistService.js`, `catalogService.js` — one function per API call; pages and the auth context only call these services.
- `src/api/tokens.js` — keeps `access`/`refresh` in `localStorage`, decodes the JWT payload.
- `src/context/AuthContext.jsx` — `user`, `login`, `register`, `logout`, `updateProfile`, `changePassword` via React Context.
- `src/components/ProtectedRoute.jsx` — not logged in → `<Navigate to="/login" />`, else `<Outlet />`.

## Postman

Import `postman/CineList-Final.postman_collection.json` and click **Run collection**.
It signs up new users (random usernames and passwords), logs in, saves the tokens into collection variables
(collection-level auth is `Bearer {{access}}`), and checks public GETs, filtering/search/sorting/pagination, `401` without a token,
CRUD with a token, `403` for someone else's objects, token refresh and logout.

From the command line: `npx newman run postman/CineList-Final.postman_collection.json` → 84 requests, 128 assertions, 0 failed.

## Development without Docker (optional)

```bash
# backend (SQLite instead of Postgres)
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export USE_SQLITE=1 DJANGO_DEBUG=True   # in DEBUG a random secret key is generated if none is set
python manage.py migrate
python manage.py seed_data
python manage.py runserver

# frontend (Vite proxies /api to localhost:8000)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

## Project structure

```
cinelist-final/
├── docker-compose.yml          # db + backend + frontend
├── .env.example
├── backend/
│   ├── Dockerfile, entrypoint.sh, requirements.txt
│   ├── config/                 # settings.py (JWT, DRF, CORS), urls.py
│   ├── accounts/               # Profile (1:1), register, me, change-password, logout
│   └── movies/                 # Genre, Director, Movie, Review, WatchlistItem, seed_data command
├── frontend/
│   ├── Dockerfile, nginx.conf
│   └── src/ api/ context/ components/ pages/
├── docs/API.md                 # API documentation
├── postman/CineList-Final.postman_collection.json
```
