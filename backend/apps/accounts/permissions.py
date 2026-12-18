# apps/accounts/permissions.py
"""Permissions DRF partagees entre plusieurs apps (accounts, subscriptions...)."""
from rest_framework import permissions

from .models import User


class IsOrgAdmin(permissions.BasePermission):
    """Reserve une vue aux utilisateurs authentifies avec le role ADMIN."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )


# PO et ADMIN pilotent l'execution des projets (creation, equipe, pipeline
# IA, validation des runs et des tests UAT, organisation des reunions) ;
# le role unique "Membre equipe" (ex Scrum Master + Developer, fusionnes
# car ils n'avaient aucune permission distincte) ne fait que consulter
# (voir apps.projects.views.ProjectViewSet.get_queryset).
PROJECT_MANAGER_ROLES = (User.Role.ADMIN, User.Role.PRODUCT_OWNER)


class IsProjectManager(permissions.BasePermission):
    """Reserve une action aux roles ADMIN/PRODUCT_OWNER -- le Membre equipe ne fait que consulter."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in PROJECT_MANAGER_ROLES
        )
