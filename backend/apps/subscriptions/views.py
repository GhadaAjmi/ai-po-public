from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.accounts.permissions import IsOrgAdmin

from .models import Plan, Subscription
from .serializers import PlanSerializer, SubscriptionSerializer


class PlanViewSet(ModelViewSet):
    """
    Catalogue des plans -- PAS rattache a une organisation (un seul
    catalogue partage par toute la plateforme). Lecture ouverte a tout
    utilisateur connecte (pour choisir un plan), ecriture reservee aux
    admins : un admin qui cree/modifie un plan ici l'ajoute/le change
    pour TOUTES les organisations, pas seulement la sienne -- limite du
    modele de donnees actuel (Plan n'a pas de FK organisation).
    """

    queryset = Plan.objects.all()
    serializer_class = PlanSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsAuthenticated()]
        return [IsOrgAdmin()]


class SubscriptionViewSet(ModelViewSet):
    """
    Abonnement d'une organisation. Reserve aux ADMIN, et strictement
    limite a LEUR PROPRE organisation (Subscription.organization est un
    OneToOne, jamais expose pour une autre organisation que celle de
    l'admin connecte).
    """

    permission_classes = [IsOrgAdmin]
    serializer_class = SubscriptionSerializer
    queryset = Subscription.objects.all()  # requis par le router pour deduire le basename ; get_queryset() ci-dessous fait le vrai filtrage
    http_method_names = ["get", "patch", "head", "options"]  # pas de create/delete : 1 abonnement/organisation deja cree a l'inscription

    def get_queryset(self):
        return Subscription.objects.filter(organization=self.request.user.organization)
