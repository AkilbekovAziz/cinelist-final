from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import ChangePasswordSerializer, MeSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/  -> creates a user, returns tokens (201)."""

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    authentication_classes = []  # a stale token in the header must not break signup


class MeView(generics.RetrieveUpdateAPIView):
    """GET / PUT / PATCH /api/auth/me/  -> the user that the JWT token belongs to."""

    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        # request.user is filled in by JWTAuthentication from the "Authorization: Bearer ..." header
        return self.request.user


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/  {old_password, new_password, new_password2}"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save()
        # Old tokens still look valid until they expire, so hand out a fresh pair.
        refresh = RefreshToken.for_user(request.user)
        return Response(
            {"detail": "Password changed.", "access": str(refresh.access_token), "refresh": str(refresh)}
        )


class LogoutView(APIView):
    """POST /api/auth/logout/ {refresh}  -> puts the refresh token on the blacklist."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except (TokenError, TypeError):
            return Response({"detail": "Invalid or expired refresh token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_205_RESET_CONTENT)
