# CineList REST API documentation

Base URL: `http://localhost:8000/api` (direct) or `http://localhost:3000/api` (through the frontend's nginx).
Interactive docs generated from the code: **Swagger UI** at `http://localhost:8000/api/docs/`, OpenAPI schema at `/api/schema/`.
Postman collection with tests for every endpoint: [`postman/CineList-Final.postman_collection.json`](../postman/CineList-Final.postman_collection.json).

All bodies are JSON (`Content-Type: application/json`).

## Authentication

CineList uses **JWT** (djangorestframework-simplejwt).

1. Sign up with `POST /auth/register/` or log in with `POST /auth/login/` → you get `access` and `refresh`.
2. Send the access token in every protected request: `Authorization: Bearer <access>`.
3. The access token lives 15 minutes. Get a new one with `POST /auth/refresh/` (the refresh token is rotated: the old one is blacklisted).
4. `POST /auth/logout/` blacklists the refresh token, so it cannot be used again.

There are **no demo accounts** and no credentials in the code: every user registers through the app or the API.

### Who can do what

| | Guest (no token) | Logged-in user |
|---|---|---|
| Browse, search, filter, sort movies, genres, directors, reviews | ✅ | ✅ |
| Add movies, genres, directors | ❌ `401` | ✅ |
| Edit / delete a movie | ❌ `401` | only movies they added (`403` otherwise); catalog movies with no owner: any user |
| Write a review | ❌ `401` | ✅ one per movie |
| Edit / delete a review | ❌ `401` | only their own (`403` otherwise) |
| Watchlist | ❌ `401` | only their own items (someone else's id → `404`) |
| Profile, change password, logout | ❌ `401` | ✅ |
| `?mine=true` "movies I added" filter | ignored | ✅ |

## Endpoints

### Auth — `/api/auth/`

| # | Method | URL | Auth | Body | Success | Errors |
|---|---|---|---|---|---|---|
| 1 | POST | `/auth/register/` | – | `username`, `email?`, `password`, `password2` | `201` `{user, access, refresh}` | `400` username taken, passwords do not match, weak password |
| 2 | POST | `/auth/login/` | – | `username`, `password` | `200` `{access, refresh}` | `401` wrong credentials |
| 3 | POST | `/auth/refresh/` | – | `refresh` | `200` `{access, refresh}` | `401` invalid / blacklisted token |
| 4 | POST | `/auth/verify/` | – | `token` | `200` `{}` | `401` invalid token |
| 5 | POST | `/auth/logout/` | ✅ | `refresh` | `205` | `400` invalid token, `401` |
| 6 | GET | `/auth/me/` | ✅ | – | `200` user + `profile` | `401` |
| 7 | PUT / PATCH | `/auth/me/` | ✅ | `username`, `email`, `first_name`, `last_name`, `profile{bio, city, favorite_genre}` | `200` | `400` username taken, `401` |
| 8 | POST | `/auth/change-password/` | ✅ | `old_password`, `new_password`, `new_password2` | `200` + new `{access, refresh}` | `400` wrong old password / mismatch / weak |

### Movies — `/api/movies/`

| # | Method | URL | Auth | Success | Errors |
|---|---|---|---|---|---|
| 9 | GET | `/movies/` | – | `200` paginated list | `400` bad filter value, `404` page out of range |
| 10 | POST | `/movies/` | ✅ | `201` | `400` validation, `401` |
| 11 | GET | `/movies/{id}/` | – | `200` | `404` |
| 12 | PUT / PATCH | `/movies/{id}/` | ✅ owner | `200` | `400`, `401`, `403`, `404` |
| 13 | DELETE | `/movies/{id}/` | ✅ owner | `204` | `401`, `403`, `404` |

Body: `{"title": "Oppenheimer", "year": 2023, "director": 1, "genre_ids": [2, 10], "description": "..."}`.
Validation: `title` required and not blank, `year` 1888–2100, `director` and `genre_ids` must exist.
Response adds `director_name`, `genres[]`, `average_rating`, `reviews_count`, `created_by`.

**Query parameters for `GET /movies/`:**

| Param | Example | Meaning |
|---|---|---|
| `search` | `?search=nolan` | text in title, description or director name |
| `genre` | `?genre=1` | movies that have this genre (M2M) |
| `director` | `?director=2` | movies by this director |
| `year_min`, `year_max` | `?year_min=2000&year_max=2010` | year range |
| `min_rating` | `?min_rating=8` | average rating at least 8 |
| `mine` | `?mine=true` | only movies added by the current user (needs a token) |
| `ordering` | `?ordering=-avg_rating` | `title`, `year`, `created_at`, `avg_rating`, `num_reviews`; `-` = descending. Default `-year` |
| `page`, `page_size` | `?page=2&page_size=12` | pagination, default 12 per page, max 100 |

Paginated response:

```json
{
  "count": 17,
  "next": "http://localhost:8000/api/movies/?page=2",
  "previous": null,
  "results": [{ "id": 7, "title": "Dune", "year": 2021, "...": "..." }]
}
```

### Reviews — `/api/reviews/`

| # | Method | URL | Auth | Success | Errors |
|---|---|---|---|---|---|
| 14 | GET | `/reviews/` | – | `200` paginated | `400` |
| 15 | POST | `/reviews/` | ✅ | `201` | `400` rating not 1–10, second review of the same movie; `401` |
| 16 | GET | `/reviews/{id}/` | – | `200` | `404` |
| 17 | PUT / PATCH | `/reviews/{id}/` | ✅ author | `200` | `400`, `401`, `403` |
| 18 | DELETE | `/reviews/{id}/` | ✅ author | `204` | `401`, `403` |

Body: `{"movie": 3, "rating": 9, "text": "..."}`. The author is taken from the token.
Query: `movie`, `author` (username), `min_rating`, `search` (text, movie title), `ordering` (`created_at`, `rating`), `page`, `page_size`.

### Watchlist — `/api/watchlist/` (private, every method needs a token)

| # | Method | URL | Success | Errors |
|---|---|---|---|---|
| 19 | GET | `/watchlist/` | `200` only my items | `401` |
| 20 | POST | `/watchlist/` | `201` | `400` movie already in the list, `401` |
| 21 | GET | `/watchlist/{id}/` | `200` | `404` (also for someone else's item) |
| 22 | PUT / PATCH | `/watchlist/{id}/` | `200` | `400` invalid status, `404` |
| 23 | DELETE | `/watchlist/{id}/` | `204` | `404` |

Body: `{"movie": 3, "status": "planned" | "watching" | "watched", "note": "..."}`.
Query: `status`, `search` (movie title, note), `ordering` (`added_at`, `movie__title`, `movie__year`, `status`).

### Genres — `/api/genres/` and Directors — `/api/directors/`

| # | Method | URL | Auth | Success | Errors |
|---|---|---|---|---|---|
| 24 | GET | `/genres/`, `/directors/` | – | `200` list (not paginated: small lookup tables) | |
| 25 | POST | `/genres/`, `/directors/` | ✅ | `201` | `400` duplicate name, `401` |
| 26 | GET | `/genres/{id}/`, `/directors/{id}/` | – | `200` | `404` |
| 27 | PUT / PATCH | `/genres/{id}/`, `/directors/{id}/` | ✅ | `200` | `400`, `401` |
| 28 | DELETE | `/genres/{id}/`, `/directors/{id}/` | ✅ | `204` | `401`, `409` director still has movies |

Query: genres `search`, `ordering` (`name`); directors `search` (name, country), `country`, `ordering` (`name`, `birth_year`).

### Service

| Method | URL | Result |
|---|---|---|
| GET | `/health/` | `200 {"status": "ok", "database": "postgresql ..."}` |

## Status codes and error format

| Code | When |
|---|---|
| `200 OK` | read / update succeeded |
| `201 Created` | object created |
| `204 No Content` | object deleted |
| `205 Reset Content` | logout |
| `400 Bad Request` | validation error, body: `{"field": ["message"]}` |
| `401 Unauthorized` | no token, invalid or expired token, wrong login: `{"detail": "..."}` |
| `403 Forbidden` | logged in but not the owner: `{"detail": "You can only change objects that you created."}` |
| `404 Not Found` | no such object, someone else's watchlist item, page out of range |
| `409 Conflict` | deleting a director who still has movies |

Example `400`:

```json
{ "year": ["Ensure this value is greater than or equal to 1888."], "title": ["This field is required."] }
```

## Data model

```
User 1──1 Profile (bio, city, favorite_genre → Genre)
User 1──* Review *──1 Movie *──1 Director
User 1──* WatchlistItem *──1 Movie       (User *──* Movie through WatchlistItem)
Movie *──* Genre
```
