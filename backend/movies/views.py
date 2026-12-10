from django.db import connection
from django.db.models import Avg, Count, FloatField, ProtectedError, Value
from django.db.models.functions import Coalesce
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .filters import MovieFilter, ReviewFilter, WatchlistFilter
from .models import Director, Genre, Movie, Review, WatchlistItem
from .pagination import StandardPagination
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    DirectorSerializer, GenreSerializer, MovieSerializer, ReviewSerializer, WatchlistItemSerializer,
)

# Rule for the catalog (genres, directors, movies, reviews):
#   GET                       -> public, no token needed
#   POST / PUT / PATCH / DELETE -> "Authorization: Bearer <access token>" required (else 401)
# That is exactly what IsAuthenticatedOrReadOnly does.
#
# Query parameters (filter backends are set globally in settings.REST_FRAMEWORK):
#   ?search=text        SearchFilter   -> icontains over search_fields
#   ?ordering=-year     OrderingFilter -> only fields listed in ordering_fields
#   ?genre=1 ...        DjangoFilterBackend -> filterset_class / filterset_fields
#   ?page=2&page_size=  StandardPagination (movies, reviews)


class GenreViewSet(viewsets.ModelViewSet):
    queryset = Genre.objects.all()
    serializer_class = GenreSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    search_fields = ["name"]
    ordering_fields = ["name", "id"]


class DirectorViewSet(viewsets.ModelViewSet):
    queryset = Director.objects.all()
    serializer_class = DirectorSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filterset_fields = ["country"]
    search_fields = ["name", "country"]
    ordering_fields = ["name", "birth_year", "id"]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This director still has movies. Delete or reassign them first."},
                status=status.HTTP_409_CONFLICT,
            )


class MovieViewSet(viewsets.ModelViewSet):
    # avg_rating / num_reviews are computed by the database so we can filter and sort by them.
    queryset = (
        Movie.objects.select_related("director", "created_by")
        .prefetch_related("genres", "reviews")
        .annotate(
            avg_rating=Coalesce(Avg("reviews__rating"), Value(0.0), output_field=FloatField()),
            num_reviews=Count("reviews", distinct=True),
        )
    )
    serializer_class = MovieSerializer
    pagination_class = StandardPagination
    filterset_class = MovieFilter
    search_fields = ["title", "description", "director__name"]
    ordering_fields = ["title", "year", "created_at", "avg_rating", "num_reviews"]
    ordering = ["-year", "title"]
    # Logged-in users can add movies; only the user who added a movie may edit/delete it.
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    owner_field = "created_by"

    def perform_create(self, serializer):
        # The owner comes from the JWT token, never from the request body.
        serializer.save(created_by=self.request.user)


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.select_related("movie", "author")
    serializer_class = ReviewSerializer
    pagination_class = StandardPagination
    filterset_class = ReviewFilter
    search_fields = ["text", "movie__title"]
    ordering_fields = ["created_at", "rating"]
    ordering = ["-created_at"]
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    owner_field = "author"

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class WatchlistItemViewSet(viewsets.ModelViewSet):
    """The current user's personal watchlist. Every method needs a token."""

    serializer_class = WatchlistItemSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = WatchlistFilter
    search_fields = ["movie__title", "note"]
    ordering_fields = ["added_at", "movie__title", "movie__year", "status"]
    ordering = ["-added_at"]

    def get_queryset(self):
        # Each user only ever sees their own items (someone else's id gives 404).
        return (
            WatchlistItem.objects.filter(user=self.request.user)
            .select_related("movie__director")
            .prefetch_related("movie__genres", "movie__reviews")
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    """Shows that the backend is up and can talk to the database container."""
    query = "SELECT sqlite_version()" if connection.vendor == "sqlite" else "SELECT version()"
    with connection.cursor() as cursor:
        cursor.execute(query)
        db_version = cursor.fetchone()[0]
    return Response({"status": "ok", "database": f"{connection.vendor} {db_version}".split(",")[0]})
