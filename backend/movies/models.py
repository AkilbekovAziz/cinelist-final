from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

# Relationships in this app
# -------------------------
#   User     1 ── 1  Profile        (one-to-one, accounts app)
#   Director 1 ── *  Movie          (one-to-many: a director has many movies)
#   Movie    * ── *  Genre          (many-to-many: a movie has many genres and back)
#   User     1 ── *  Review  * ── 1 Movie   (a user writes many reviews)
#   User     * ── *  Movie  through WatchlistItem (the user's personal watchlist)


class Genre(models.Model):
    name = models.CharField(max_length=50, unique=True)
    emoji = models.CharField(max_length=8, blank=True, default="🎬")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Director(models.Model):
    name = models.CharField(max_length=120, unique=True)
    country = models.CharField(max_length=80, blank=True)
    birth_year = models.PositiveIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1850), MaxValueValidator(2100)]
    )

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Movie(models.Model):
    title = models.CharField(max_length=200)
    year = models.PositiveIntegerField(validators=[MinValueValidator(1888), MaxValueValidator(2100)])
    description = models.TextField(blank=True)
    # One-to-many: many movies point to one director.
    # PROTECT: you cannot delete a director who still has movies.
    director = models.ForeignKey(
        Director, on_delete=models.PROTECT, null=True, blank=True, related_name="movies"
    )
    # Many-to-many: Django creates the join table movies_movie_genres for us.
    genres = models.ManyToManyField(Genre, related_name="movies", blank=True)
    # Who added the movie (only that user may edit or delete it).
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="movies_added",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-year", "title"]

    def __str__(self):
        return f"{self.title} ({self.year})"


class Review(models.Model):
    movie = models.ForeignKey(Movie, on_delete=models.CASCADE, related_name="reviews")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews"
    )
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(10)])
    text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        # One review per user per movie
        constraints = [
            models.UniqueConstraint(fields=["movie", "author"], name="one_review_per_user_per_movie")
        ]

    def __str__(self):
        return f"{self.author} → {self.movie}: {self.rating}/10"


class WatchlistItem(models.Model):
    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        WATCHING = "watching", "Watching"
        WATCHED = "watched", "Watched"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="watchlist"
    )
    movie = models.ForeignKey(Movie, on_delete=models.CASCADE, related_name="watchlist_items")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PLANNED)
    note = models.CharField(max_length=255, blank=True)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "movie"], name="movie_once_per_watchlist")
        ]

    def __str__(self):
        return f"{self.user}: {self.movie} [{self.status}]"
