from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView, TokenVerifyView

from .views import ChangePasswordView, LogoutView, MeView, RegisterView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", TokenObtainPairView.as_view(), name="login"),          # {username, password} -> {access, refresh}
    path("refresh/", TokenRefreshView.as_view(), name="token_refresh"),   # {refresh} -> {access, refresh}
    path("verify/", TokenVerifyView.as_view(), name="token_verify"),      # {token} -> 200 or 401
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("change-password/", ChangePasswordView.as_view(), name="change_password"),
]
