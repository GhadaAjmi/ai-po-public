

import re

from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import serializers

from apps.organizations.models import Organization
from apps.subscriptions.models import Plan, Subscription
from apps.accounts.models import User
from apps.accounts.emails import send_account_setup_email, send_verification_email
from apps.skills.serializers import UserSkillSerializer


class UserSerializer(serializers.ModelSerializer):

    full_name = serializers.ReadOnlyField()
    user_skills = UserSkillSerializer(
        many=True,
        read_only=True
    )
    class Meta:
        model = User

        fields = [
            "id",
            "email",
            "username",
            "first_name",
            "last_name",
            "full_name",
            "role",
            "avatar",
            "organization",
            "created_at",
            "updated_at",
            "user_skills"
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at"
        ]


class RegisterSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        # username volontairement absent : genere automatiquement a
        # partir de l'email dans create() (voir _generate_username),
        # comme pour AddMemberSerializer -- un administrateur n'a pas
        # a choisir un identifiant technique distinct de son email.
        fields = [
            "email",
            "first_name",
            "last_name",
            "password",
            "confirm_password",
            "organization_name"
        ]
        extra_kwargs = {
            "password": {"write_only": True},
        }

    def validate(self, attrs):
        # Vérifier les mots de passe
        if attrs["password"] != attrs.pop("confirm_password"):
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )

        # L'inscription publique ne sert qu'à fonder une nouvelle
        # organisation (role ADMIN) -- les autres membres sont ajoutés
        # par leur administrateur (voir AddMemberSerializer) et
        # définissent leur mot de passe via le lien reçu par email,
        # jamais en s'inscrivant eux-mêmes.
        organization_name = attrs.get("organization_name", "").strip()

        if not organization_name:
            raise serializers.ValidationError(
                {"organization_name": "Organization name is required."}
            )

        if Organization.objects.filter(name=organization_name).exists():
            raise serializers.ValidationError(
                {"organization_name": "Organization already exists."}
            )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop("password")
        org_name = validated_data.pop("organization_name")

        # Créer l'organisation
        organization = Organization.objects.create(name=org_name)

        # Créer l'utilisateur ADMIN -- inactif tant que l'email n'est pas
        # verifie (voir apps.accounts.emails.send_verification_email)
        user = User(
            **validated_data,
            username=_generate_username(validated_data["email"]),
            role=User.Role.ADMIN,
            organization=organization,
            is_active=False
        )
        user.set_password(password)
        user.save()

        # L'ADMIN devient propriétaire de l'organisation
        organization.owner = user
        organization.save()

        # Créer un abonnement gratuit
        plan, created = Plan.objects.get_or_create(
            name="Free",
            defaults={
                'description': 'Plan gratuit pour les nouveaux utilisateurs',
                'price': 0.00,
                'max_users': 5,
                'max_projects': 3,
                'max_storage': 100,
                'is_active': True
            }
        )

        Subscription.objects.create(
            organization=organization,
            plan=plan
        )

        # Envoye seulement si la transaction commite reellement -- pas
        # d'email pour un compte qui finirait annule par une erreur
        # survenue plus loin dans la meme requete.
        transaction.on_commit(lambda: send_verification_email(user))

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        user = authenticate(
            username=email,
            password=password
        )

        if not user:
            # authenticate() renvoie None a la fois pour un mauvais mot
            # de passe ET pour un compte inactif -- on affine le message
            # SEULEMENT quand on peut le faire sans reveler davantage
            # que ce que revele deja le reste du flux (compte
            # admin-ajoute sans mot de passe encore defini : aucun mot
            # de passe ne "matchera" jamais, donc verifier le mot de
            # passe fourni n'a pas de sens ; compte auto-inscrit en
            # attente de verification email : on ne le confirme que si
            # le mot de passe fourni est effectivement le bon).
            inactive = User.objects.filter(email=email, is_active=False).first()
            if inactive and not inactive.has_usable_password():
                raise serializers.ValidationError(
                    "Ce compte n'a pas encore été activé. Consultez l'email "
                    "reçu pour définir votre mot de passe."
                )
            if inactive and inactive.check_password(password):
                raise serializers.ValidationError(
                    "Ce compte n'est pas encore activé. Vérifiez votre boîte "
                    "mail et cliquez sur le lien de confirmation."
                )
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        attrs["user"] = user
        return attrs


class UserUpdateSerializer(serializers.ModelSerializer):

    class Meta:

        model = User

        fields = [
            "first_name",
            "last_name",
            "avatar",
            "role"
        ]


def _generate_username(email: str) -> str:
    """Derive une base de username unique a partir de l'email (l'admin
    n'a besoin de fournir que l'email, le prenom et le nom pour ajouter
    un membre -- pas de saisie de username en plus)."""
    base = re.sub(r"[^a-zA-Z0-9_]", "", email.split("@")[0]) or "user"
    candidate = base
    suffix = 1
    while User.objects.filter(username=candidate).exists():
        suffix += 1
        candidate = f"{base}{suffix}"
    return candidate


class AddMemberSerializer(serializers.ModelSerializer):
    """
    Reservee a un ADMIN (verification faite dans la vue) : ajoute un
    membre a SA propre organisation. Le compte est cree sans mot de
    passe utilisable (set_unusable_password) et inactif -- le membre
    definit son propre mot de passe via le lien recu par email
    (voir SetPasswordSerializer), il ne peut jamais s'inscrire lui-meme.
    """

    class Meta:
        model = User
        fields = ["email", "first_name", "last_name", "role"]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "Un compte existe déjà avec cet email."
            )
        return value

    def validate_role(self, value):
        if value == User.Role.ADMIN:
            raise serializers.ValidationError(
                "Un autre administrateur ne peut pas être ajouté par ce formulaire."
            )
        return value

    def save(self, organization, invited_by):
        user = User(
            **self.validated_data,
            username=_generate_username(self.validated_data["email"]),
            organization=organization,
            is_active=False,
        )
        user.set_unusable_password()
        user.save()

        transaction.on_commit(lambda: send_account_setup_email(user, invited_by))
        return user


class SetPasswordSerializer(serializers.Serializer):
    """Definition du mot de passe initial par un membre ajoute par son admin."""

    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs

    def save(self, user):
        user.set_password(self.validated_data["password"])
        user.is_active = True
        user.save(update_fields=["password", "is_active"])
        return user


class OrgMemberSerializer(serializers.ModelSerializer):
    """Lecture d'un membre de l'organisation, pour l'ecran de gestion admin."""

    full_name = serializers.ReadOnlyField()

    class Meta:
        model = User
        fields = [
            "id", "email", "username", "first_name", "last_name",
            "full_name", "role", "is_active", "avatar", "created_at",
        ]
        read_only_fields = fields


class OrgMemberUpdateSerializer(serializers.Serializer):
    """
    Modification d'un membre par l'admin de son organisation : role
    et/ou statut actif. La promotion au role ADMIN est volontairement
    exclue (meme logique que AddMemberSerializer) -- transferer le
    rôle d'administrateur n'est pas un simple changement de champ.
    """

    role = serializers.ChoiceField(choices=User.Role.choices, required=False)
    is_active = serializers.BooleanField(required=False)

    def validate_role(self, value):
        if value == User.Role.ADMIN:
            raise serializers.ValidationError(
                "Le rôle administrateur ne peut pas être attribué depuis cet écran."
            )
        return value

    def save(self, user):
        for field, value in self.validated_data.items():
            setattr(user, field, value)
        user.save(update_fields=list(self.validated_data.keys()))
        return user