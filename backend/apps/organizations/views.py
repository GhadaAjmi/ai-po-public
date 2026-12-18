from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.accounts.permissions import IsOrgAdmin

from .models import Organization
from .serializers import OrganizationSerializer


class OrganizationViewSet(ModelViewSet):
    """
    Lecture ouverte a tout utilisateur connecte (necessaire pour
    afficher le nom de sa propre organisation un peu partout dans
    l'app), ecriture reservee a l'ADMIN de cette organisation. Chacun
    ne voit/modifie que SA PROPRE organisation, jamais une autre.
    """

    queryset = Organization.objects.all()  # requis par le router pour le basename ; get_queryset() filtre reellement
    serializer_class = OrganizationSerializer
    http_method_names = ["get", "patch", "head", "options"]  # pas de create/delete via cet ecran

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsAuthenticated()]
        return [IsOrgAdmin()]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated or not user.organization_id:
            return Organization.objects.none()
        return Organization.objects.filter(pk=user.organization_id)
