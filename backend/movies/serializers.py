from rest_framework import serializers

from .models import Director, Genre, Movie, Review, WatchlistItem


class GenreSerializer(serializers.ModelSerializer):
    movies_count = serializers.IntegerField(source="movies.count", read_only=True)

    class Meta:
        model = Genre
        fields = ["id", "name", "emoji", "movies_count"]


class DirectorSerializer(serializers.ModelSerializer):
    movies_count = serializers.IntegerField(source="movies.count", read_only=True)

    class Meta:
        model = Director
        fields = ["id", "name", "country", "birth_year", "movies_count"]


class MovieSerializer(serializers.ModelSerializer):
    # Write with ids ("director": 1, "genre_ids": [1, 2]); read with readable names.
    director_name = serializers.CharField(source="director.name", read_only=True, default=None)
    genres = GenreSerializer(many=True, read_only=True)
    genre_ids = serializers.PrimaryKeyRelatedField(
        source="genres", queryset=Genre.objects.all(), many=True, write_only=True, required=False
    )
    created_by = serializers.CharField(source="created_by.username", read_only=True, default=None)
    average_rating = serializers.SerializerMethodField()
    reviews_count = serializers.IntegerField(source="reviews.count", read_only=True)

    class Meta:
        model = Movie
        fields = [
            "id", "title", "year", "description", "director", "director_name",
            "genres", "genre_ids", "average_rating", "reviews_count",
            "created_by", "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_average_rating(self, obj):
        ratings = [r.rating for r in obj.reviews.all()]
        return round(sum(ratings) / len(ratings), 1) if ratings else None

    def validate_title(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Title cannot be empty.")
        return value


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    movie_title = serializers.CharField(source="movie.title", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "movie", "movie_title", "author", "rating", "text", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        # One review per user per movie: give a clear 400 instead of a database error.
        request = self.context["request"]
        movie = attrs.get("movie") or getattr(self.instance, "movie", None)
        qs = Review.objects.filter(movie=movie, author=request.user)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({"movie": "You have already reviewed this movie."})
        return attrs


class WatchlistItemSerializer(serializers.ModelSerializer):
    movie_detail = MovieSerializer(source="movie", read_only=True)

    class Meta:
        model = WatchlistItem
        fields = ["id", "movie", "movie_detail", "status", "note", "added_at"]
        read_only_fields = ["added_at"]

    def validate(self, attrs):
        request = self.context["request"]
        movie = attrs.get("movie") or getattr(self.instance, "movie", None)
        qs = WatchlistItem.objects.filter(movie=movie, user=request.user)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({"movie": "This movie is already in your watchlist."})
        return attrs
