import django_filters

from .models import Movie, Review, WatchlistItem


class MovieFilter(django_filters.FilterSet):
    """GET /api/movies/?genre=1&director=2&year_min=2000&year_max=2020&min_rating=8&mine=true"""

    genre = django_filters.NumberFilter(field_name="genres__id")
    director = django_filters.NumberFilter(field_name="director_id")
    year_min = django_filters.NumberFilter(field_name="year", lookup_expr="gte")
    year_max = django_filters.NumberFilter(field_name="year", lookup_expr="lte")
    min_rating = django_filters.NumberFilter(field_name="avg_rating", lookup_expr="gte")
    mine = django_filters.BooleanFilter(method="filter_mine")

    class Meta:
        model = Movie
        fields = ["genre", "director", "year_min", "year_max", "min_rating", "mine"]

    def filter_mine(self, queryset, name, value):
        # Only makes sense for a logged-in user: movies that I added.
        user = self.request.user
        if not value or not user.is_authenticated:
            return queryset
        return queryset.filter(created_by=user)


class ReviewFilter(django_filters.FilterSet):
    """GET /api/reviews/?movie=3&author=alice&min_rating=7"""

    author = django_filters.CharFilter(field_name="author__username", lookup_expr="iexact")
    min_rating = django_filters.NumberFilter(field_name="rating", lookup_expr="gte")

    class Meta:
        model = Review
        fields = ["movie", "author", "min_rating"]


class WatchlistFilter(django_filters.FilterSet):
    """GET /api/watchlist/?status=planned"""

    class Meta:
        model = WatchlistItem
        fields = ["status"]
