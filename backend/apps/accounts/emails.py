# apps/accounts/emails.py
"""
Envoi de l'email de verification de compte. Utilise send_mail() de
Django, qui respecte settings.EMAIL_BACKEND -- en developpement
(backend "console" par defaut), le contenu de l'email est simplement
affiche dans le terminal de `manage.py runserver`, aucun envoi reel
n'a lieu tant qu'un vrai backend SMTP n'est pas configure.

Chaque envoi est protege par un try/except : ces fonctions sont
appelees depuis transaction.on_commit() APRES que le compte a deja ete
cree en base (inscription ou ajout de membre). Une panne SMTP
(timeout reseau, identifiants invalides...) ne doit jamais transformer
une creation de compte reussie en erreur 500 cote client -- le compte
existe deja, seul l'envoi de l'email a echoue, et l'utilisateur peut
toujours redemander l'email via /resend-verification/.
"""

import logging

from django.conf import settings
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from apps.accounts.tokens import account_setup_token, email_verification_token

logger = logging.getLogger(__name__)


def build_verification_link(user) -> str:
    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
    token = email_verification_token.make_token(user)
    return f"{settings.FRONTEND_URL}/verify-email/{uidb64}/{token}"


def send_verification_email(user) -> None:
    link = build_verification_link(user)

    subject = "Confirmez votre compte AI Product Owner Assistant"
    message = (
        f"Bonjour {user.first_name or user.username},\n\n"
        f"Merci de vous être inscrit sur AI Product Owner Assistant.\n"
        f"Confirmez votre adresse email en cliquant sur le lien suivant "
        f"(valable 3 jours) :\n\n{link}\n\n"
        f"Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.\n"
    )

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except Exception:
        logger.exception("Echec envoi email de verification a %s", user.email)


def build_account_setup_link(user) -> str:
    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
    token = account_setup_token.make_token(user)
    return f"{settings.FRONTEND_URL}/set-password/{uidb64}/{token}"


def send_account_setup_email(user, invited_by) -> None:
    link = build_account_setup_link(user)
    inviter_name = invited_by.full_name if invited_by else "votre administrateur"
    org_name = user.organization.name if user.organization else ""

    subject = f"Vous êtes invité(e) à rejoindre {org_name} sur AI Product Owner Assistant"
    message = (
        f"Bonjour {user.first_name or user.username},\n\n"
        f"{inviter_name} vous a ajouté(e) à l'organisation « {org_name} » sur "
        f"AI Product Owner Assistant, avec le rôle « {user.get_role_display()} ».\n\n"
        f"Définissez votre mot de passe pour activer votre compte "
        f"(lien valable 3 jours) :\n\n{link}\n\n"
        f"Si vous ne vous attendiez pas à cette invitation, ignorez cet email.\n"
    )

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except Exception:
        logger.exception("Echec envoi email d'invitation a %s", user.email)
