from django.db import connection
from django.db.models import ProtectedError
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .models import Director, Genre, Movie, Review, WatchlistItem
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    DirectorSerializer, GenreSerializer, MovieSerializer, ReviewSerializer, WatchlistItemSerializer,
)

# Rule for the catalog (genres, directors, movies, reviews):
#   GET                       -> public, no token needed
#   POST / PUT / PATCH / DELETE -> "Authorization: Bearer <access token>" required (else 401)
# That is exactly what IsAuthenticatedOrReadOnly does.


class GenreViewSet(viewsets.ModelViewSet):
    queryset = Genre.objects.all()
    serializer_class = GenreSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]


class DirectorViewSet(viewsets.ModelViewSet):
    queryset = Director.objects.all()
    serializer_class = DirectorSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This director still has movies. Delete or reassign them first."},
                status=status.HTTP_409_CONFLICT,
            )


class MovieViewSet(viewsets.ModelViewSet):
    queryset = Movie.objects.select_related("director", "created_by").prefetch_related("genres", "reviews")
    serializer_class = MovieSerializer
    # Logged-in users can add movies; only the user who added a movie may edit/delete it.
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    owner_field = "created_by"

    def perform_create(self, serializer):
        # The owner comes from the JWT token, never from the request body.
        serializer.save(created_by=self.request.user)


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.select_related("movie", "author")
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    owner_field = "author"

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class WatchlistItemViewSet(viewsets.ModelViewSet):
    """The current user's personal watchlist. Every method needs a token."""

    serializer_class = WatchlistItemSerializer
    permission_classes = [IsAuthenticated]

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
    with connection.cursor() as cursor:
        cursor.execute("SELECT version()")
        db_version = cursor.fetchone()[0]
    return Response({"status": "ok", "database": db_version.split(",")[0]})
