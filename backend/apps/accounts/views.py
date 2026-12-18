from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode

from rest_framework import generics, status, permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.tokens import RefreshToken

from .emails import send_verification_email
from .models import User
from .permissions import IsOrgAdmin
from .tokens import account_setup_token, email_verification_token
from .serializers import (
    UserSerializer,
    RegisterSerializer,
    LoginSerializer,
    UserUpdateSerializer,
    AddMemberSerializer,
    SetPasswordSerializer,
    OrgMemberSerializer,
    OrgMemberUpdateSerializer,
)
class RegisterView(generics.CreateAPIView):

    queryset = User.objects.all()

    serializer_class = RegisterSerializer

    permission_classes = [permissions.AllowAny]


class AddMemberView(APIView):
    """
    Ajoute un membre a l'organisation de l'admin connecte. Reserve aux
    ADMIN (IsOrgAdmin) -- c'est le seul moyen de faire entrer un
    nouveau compte non-administrateur sur la plateforme, l'inscription
    publique etant desormais limitee au role ADMIN (RegisterSerializer).
    """

    permission_classes = [IsOrgAdmin]

    def post(self, request):
        serializer = AddMemberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save(
            organization=request.user.organization,
            invited_by=request.user,
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):

    permission_classes = [permissions.AllowAny]

    def post(self, request):

        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        refresh = RefreshToken.for_user(user)

        return Response({
            "user": UserSerializer(user).data,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "organization_name": user.organization.name if user.organization else None
        }, status=status.HTTP_200_OK)

class ProfileView(APIView):

    #permission_classes = [permissions.IsAuthenticated]
    permission_classes = [permissions.AllowAny]

    def get(self, request):

        serializer = UserSerializer(request.user)

        return Response(serializer.data)

class UpdateProfileView(APIView):

   # permission_classes = [permissions.IsAuthenticated]

    def put(self, request):

        serializer = UserUpdateSerializer(

            request.user,

            data=request.data,

            partial=True

        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(serializer.data)

class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    #permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        try:

            refresh_token = request.data["refresh"]

            token = RefreshToken(refresh_token)

            token.blacklist()

            return Response(

                {

                    "detail":"Logged out successfully."

                }

            )

        except Exception:

            return Response(

                {

                    "detail":"Invalid token."

                },

                status=status.HTTP_400_BAD_REQUEST

            )


class VerifyEmailView(APIView):
    """
    Confirme l'adresse email d'un compte cree par RegisterSerializer
    (is_active=False) a partir du lien envoye par
    apps.accounts.emails.send_verification_email : decode l'uid,
    verifie le token (EmailVerificationTokenGenerator, valable 3 jours
    par defaut), puis active le compte.
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request, uidb64, token):
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"detail": "Lien de vérification invalide."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.is_active:
            return Response({"detail": "Ce compte est déjà activé."})

        if not email_verification_token.check_token(user, token):
            return Response(
                {"detail": "Lien de vérification invalide ou expiré."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.is_active = True
        user.save(update_fields=["is_active"])

        return Response({"detail": "Compte activé avec succès."})


class SetPasswordView(APIView):
    """
    Definit le mot de passe initial d'un compte ajoute par un admin
    (AddMemberSerializer, set_unusable_password) a partir du lien
    recu par email, puis active le compte. Ne s'applique qu'aux
    comptes sans mot de passe utilisable -- pas une reinitialisation
    de mot de passe generique pour un compte deja actif.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request, uidb64, token):
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"detail": "Lien invalide."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.has_usable_password():
            return Response(
                {"detail": "Ce compte a déjà un mot de passe défini."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not account_setup_token.check_token(user, token):
            return Response(
                {"detail": "Lien invalide ou expiré."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = SetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=user)

        return Response({"detail": "Mot de passe défini, compte activé."})


class ResendVerificationEmailView(APIView):
    """Renvoie l'email de verification, si le compte existe et n'est pas deja actif."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()
        if not email:
            return Response(
                {"detail": "Adresse email requise."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.filter(email=email).first()
        # Reponse volontairement identique que le compte existe ou non
        # (n'expose pas quelles adresses sont enregistrees) ; l'email
        # n'est effectivement renvoye que si le compte existe et est
        # encore inactif.
        if user and not user.is_active:
            send_verification_email(user)

        return Response({
            "detail": "Si ce compte existe et n'est pas encore activé, "
                      "un nouvel email de vérification vient d'être envoyé."
        })


class OrgMemberViewSet(viewsets.ModelViewSet):
    """
    Gestion des membres de l'organisation de l'admin connecte : liste,
    changement de role, activation/desactivation, suppression. Reserve
    aux ADMIN et strictement scope a leur propre organisation --
    jamais aux utilisateurs d'une autre organisation. La creation d'un
    membre se fait via AddMemberView (flux d'invitation par email),
    pas ici.
    """

    permission_classes = [IsOrgAdmin]
    queryset = User.objects.all()  # requis par le router pour le basename ; get_queryset() filtre reellement
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return User.objects.filter(
            organization=self.request.user.organization
        ).order_by("first_name", "last_name")

    def get_serializer_class(self):
        if self.action in ("partial_update", "update"):
            return OrgMemberUpdateSerializer
        return OrgMemberSerializer

    def _forbid_self(self, target_user, action_label):
        if target_user.id == self.request.user.id:
            return Response(
                {"detail": f"Impossible de {action_label} votre propre compte depuis cet écran."},
                status=status.HTTP_403_FORBIDDEN
            )
        return None

    def partial_update(self, request, *args, **kwargs):
        user = self.get_object()
        forbidden = self._forbid_self(user, "modifier")
        if forbidden:
            return forbidden

        serializer = OrgMemberUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=user)

        return Response(OrgMemberSerializer(user).data)

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        forbidden = self._forbid_self(user, "supprimer")
        if forbidden:
            return forbidden

        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)