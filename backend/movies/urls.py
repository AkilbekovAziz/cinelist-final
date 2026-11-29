from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import DirectorViewSet, GenreViewSet, MovieViewSet, ReviewViewSet, WatchlistItemViewSet, health

# The router creates for each ViewSet:
#   /movies/       -> GET list, POST create
#   /movies/<id>/  -> GET one, PUT/PATCH update, DELETE
router = DefaultRouter()
router.register("genres", GenreViewSet)
router.register("directors", DirectorViewSet)
router.register("movies", MovieViewSet)
router.register("reviews", ReviewViewSet)
router.register("watchlist", WatchlistItemViewSet, basename="watchlist")

urlpatterns = [path("health/", health, name="health")] + router.urls
