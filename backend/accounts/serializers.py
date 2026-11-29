from django.contrib.auth import password_validation
from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from movies.models import Genre

from .models import Profile


class RegisterSerializer(serializers.ModelSerializer):
    # write_only: the password is accepted but never sent back in a response
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, label="Confirm password")

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "password2"]

    def validate(self, attrs):
        if attrs["password"] != attrs.pop("password2"):
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        password_validation.validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        # create_user() hashes the password (PBKDF2), it is never stored as plain text
        return User.objects.create_user(**validated_data)

    def to_representation(self, user):
        # After signup, return the user AND a pair of tokens, so the frontend is logged in at once
        refresh = RefreshToken.for_user(user)
        return {
            "user": {"id": user.id, "username": user.username, "email": user.email},
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }


class ProfileSerializer(serializers.ModelSerializer):
    favorite_genre = serializers.PrimaryKeyRelatedField(
        queryset=Genre.objects.all(), allow_null=True, required=False
    )
    favorite_genre_name = serializers.CharField(source="favorite_genre.name", read_only=True, default=None)

    class Meta:
        model = Profile
        fields = ["bio", "city", "favorite_genre", "favorite_genre_name"]


class MeSerializer(serializers.ModelSerializer):
    """The logged-in user: GET /api/auth/me/ and PATCH to update username, email, profile."""

    profile = ProfileSerializer(required=False)
    reviews_count = serializers.IntegerField(source="reviews.count", read_only=True)
    watchlist_count = serializers.IntegerField(source="watchlist.count", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "date_joined",
            "last_login", "profile", "reviews_count", "watchlist_count",
        ]
        read_only_fields = ["id", "date_joined", "last_login"]

    def validate_username(self, value):
        value = value.strip()
        if User.objects.exclude(pk=self.instance.pk).filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def update(self, instance, validated_data):
        profile_data = validated_data.pop("profile", None)
        instance = super().update(instance, validated_data)
        if profile_data is not None:
            profile, _ = Profile.objects.get_or_create(user=instance)
            for key, value in profile_data.items():
                setattr(profile, key, value)
            profile.save()
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    new_password2 = serializers.CharField(write_only=True)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password2"]:
            raise serializers.ValidationError({"new_password2": "Passwords do not match."})
        if attrs["new_password"] == attrs["old_password"]:
            raise serializers.ValidationError({"new_password": "New password must be different."})
        password_validation.validate_password(attrs["new_password"], self.context["request"].user)
        return attrs
