# apps/accounts/tokens.py
"""
Generateur de token de verification d'email, sur le meme principe que
le token de reinitialisation de mot de passe de Django
(PasswordResetTokenGenerator) : un HMAC signe base sur le pk, le mot
de passe hashe et l'etat is_active de l'utilisateur, sans necessiter
de table dediee pour stocker le token. Un salt dedie ("email_verification")
garantit qu'un token de verification d'email ne peut pas etre reutilise
comme token de reinitialisation de mot de passe, et inversement.
"""

from django.contrib.auth.tokens import PasswordResetTokenGenerator


class EmailVerificationTokenGenerator(PasswordResetTokenGenerator):
    key_salt = "apps.accounts.tokens.EmailVerificationTokenGenerator"

    def _make_hash_value(self, user, timestamp):
        # Inclut is_active : une fois le compte active, l'ancien token
        # devient automatiquement invalide (le hash change), ce qui
        # empeche sa reutilisation apres verification.
        return f"{user.pk}{user.password}{user.is_active}{timestamp}"


email_verification_token = EmailVerificationTokenGenerator()


class AccountSetupTokenGenerator(PasswordResetTokenGenerator):
    """
    Token du lien "definir mon mot de passe" envoye a un membre ajoute
    par son administrateur (compte cree avec set_unusable_password()).
    Salt distinct de EmailVerificationTokenGenerator : les deux flux
    sont differents (confirmer un mot de passe deja choisi vs en
    choisir un pour la premiere fois) et un token de l'un ne doit pas
    valider l'autre.
    """
    key_salt = "apps.accounts.tokens.AccountSetupTokenGenerator"

    def _make_hash_value(self, user, timestamp):
        # user.password change des que set_password() est appele, donc
        # le lien devient invalide de lui-meme une fois le mot de passe
        # defini -- pas besoin de le supprimer explicitement.
        return f"{user.pk}{user.password}{user.is_active}{timestamp}"


account_setup_token = AccountSetupTokenGenerator()
