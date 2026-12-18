from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
 RegisterView, LoginView, ProfileView, UpdateProfileView, LogoutView,
 VerifyEmailView, ResendVerificationEmailView, AddMemberView, SetPasswordView,
 OrgMemberViewSet )

router = DefaultRouter()
router.register("org-members", OrgMemberViewSet, basename="org-member")

urlpatterns = [

    path("register/",

        RegisterView.as_view(),

        name="register"

    ),

    path(

        "login/",

        LoginView.as_view(),

        name="login"

    ),

    path(

        "profile/",

        ProfileView.as_view(),

        name="profile"

    ),

    path(

        "profile/update/",

        UpdateProfileView.as_view(),

        name="update-profile"

    ),


    path(

        "logout/",

        LogoutView.as_view(),

        name="logout"

    ),

    path(
        "verify-email/<uidb64>/<token>/",
        VerifyEmailView.as_view(),
        name="verify-email"
    ),

    path(
        "resend-verification/",
        ResendVerificationEmailView.as_view(),
        name="resend-verification"
    ),

    path(
        "add-member/",
        AddMemberView.as_view(),
        name="add-member"
    ),

    path(
        "set-password/<uidb64>/<token>/",
        SetPasswordView.as_view(),
        name="set-password"
    ),

    path("", include(router.urls)),

]