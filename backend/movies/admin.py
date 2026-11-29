from django.contrib import admin

from .models import Director, Genre, Movie, Review, WatchlistItem


@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ["id", "emoji", "name"]


@admin.register(Director)
class DirectorAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "country", "birth_year"]


@admin.register(Movie)
class MovieAdmin(admin.ModelAdmin):
    list_display = ["id", "title", "year", "director", "created_by"]
    list_filter = ["genres"]
    search_fields = ["title"]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["id", "movie", "author", "rating", "created_at"]


@admin.register(WatchlistItem)
class WatchlistItemAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "movie", "status", "added_at"]
