from django.conf import settings
from django.db import models


class Profile(models.Model):
    """Extra information about a user.

    One-to-one: each User has exactly one Profile (user.profile)
    and each Profile belongs to exactly one User (profile.user).
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    bio = models.TextField(blank=True)
    city = models.CharField(max_length=80, blank=True)
    favorite_genre = models.ForeignKey(
        "movies.Genre", on_delete=models.SET_NULL, null=True, blank=True, related_name="fans"
    )

    def __str__(self):
        return f"Profile of {self.user.username}"
