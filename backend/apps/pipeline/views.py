import logging

from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

logger = logging.getLogger(__name__)

from ai_platform.domains.backlog.graph import run_backlog
from ai_platform.domains.delivery.graph import run_delivery
from ai_platform.domains.discovery.graph import run_discovery
from ai_platform.domains.monitoring.graph import run_monitoring
from ai_platform.domains.requirements.graph import run_requirements

from apps.accounts.permissions import IsProjectManager
from apps.pipeline.memory_indexing import index_pipeline_run
from apps.pipeline.models import PipelineRun
from apps.pipeline.serializers import PipelineRunCreateSerializer, PipelineRunSerializer
from apps.pipeline.services import (
    persist_backlog_output,
    persist_delivery_output,
    persist_requirements_output,
)


class PipelineRunViewSet(viewsets.ModelViewSet):
    serializer_class = PipelineRunSerializer

    def get_permissions(self):
        # Lancer une phase (create) ou valider une run est reserve a
        # PO/ADMIN ; la consultation (list/retrieve) reste ouverte aux
        # membres du projet (DEV/SM), qui suivent l'avancement sans agir.
        if self.action in ("list", "retrieve"):
            return [permissions.IsAuthenticated()]
        return [IsProjectManager()]

    def get_queryset(self):
        queryset = PipelineRun.objects.select_related("project")

        project_id = self.request.query_params.get("project")
        if project_id:
            queryset = queryset.filter(project_id=project_id)

        return queryset

    def create(self, request, *args, **kwargs):
        input_serializer = PipelineRunCreateSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)

        project = input_serializer.validated_data["project"]
        phase = input_serializer.validated_data["phase"]

        if phase == PipelineRun.Phase.DISCOVERY:
            output, error = self._run_discovery(
                project,
                prompt=input_serializer.validated_data.get("prompt"),
                documents=input_serializer.validated_data.get("documents"),
                meetings=input_serializer.validated_data.get("meetings"),
            )
        elif phase == PipelineRun.Phase.REQUIREMENTS:
            discovery_run = self._latest_validated(project, PipelineRun.Phase.DISCOVERY)
            if not discovery_run:
                return Response(
                    {"detail": "Aucune run Discovery validée pour ce projet."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            output, error = self._run_requirements(
                project,
                discovery_run,
                prompt=input_serializer.validated_data.get("prompt"),
                documents=input_serializer.validated_data.get("documents"),
                meetings=input_serializer.validated_data.get("meetings"),
            )
        elif phase == PipelineRun.Phase.BACKLOG:
            requirements_run = self._latest_validated(project, PipelineRun.Phase.REQUIREMENTS)
            if not requirements_run:
                return Response(
                    {"detail": "Aucune run Requirements validée pour ce projet."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            discovery_run = self._latest_validated(project, PipelineRun.Phase.DISCOVERY)
            output, error = self._run_backlog(
                project,
                requirements_run,
                discovery_run,
                prompt=input_serializer.validated_data.get("prompt"),
                documents=input_serializer.validated_data.get("documents"),
                meetings=input_serializer.validated_data.get("meetings"),
            )
        elif phase == PipelineRun.Phase.DELIVERY:
            backlog_run = self._latest_validated(project, PipelineRun.Phase.BACKLOG)
            if not backlog_run:
                return Response(
                    {"detail": "Aucune run Backlog validée pour ce projet."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            requirements_run = self._latest_validated(project, PipelineRun.Phase.REQUIREMENTS)
            output, error = self._run_delivery(
                project,
                backlog_run,
                requirements_run,
                prompt=input_serializer.validated_data.get("prompt"),
                documents=input_serializer.validated_data.get("documents"),
                meetings=input_serializer.validated_data.get("meetings"),
            )
        elif phase == PipelineRun.Phase.MONITORING:
            delivery_run = self._latest_validated(project, PipelineRun.Phase.DELIVERY)
            if not delivery_run:
                return Response(
                    {"detail": "Aucune run Delivery validée pour ce projet."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            discovery_run = self._latest_validated(project, PipelineRun.Phase.DISCOVERY)
            requirements_run = self._latest_validated(project, PipelineRun.Phase.REQUIREMENTS)
            backlog_run = self._latest_validated(project, PipelineRun.Phase.BACKLOG)
            output, error = self._run_monitoring(
                project,
                discovery_run,
                requirements_run,
                backlog_run,
                prompt=input_serializer.validated_data.get("prompt"),
                documents=input_serializer.validated_data.get("documents"),
                meetings=input_serializer.validated_data.get("meetings"),
            )
        else:
            return Response(
                {"detail": f"Phase inconnue : {phase}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        run = PipelineRun.objects.create(
            project=project,
            phase=phase,
            status=PipelineRun.Status.FAILED if error else PipelineRun.Status.COMPLETED,
            output=output,
            error=error or "",
        )

        return Response(PipelineRunSerializer(run).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="validate")
    def validate(self, request, pk=None):
        run = self.get_object()

        logger.info(f"✅ [validate] Demande de validation -- run={run.id} phase={run.phase} status={run.status}")

        if run.status != PipelineRun.Status.COMPLETED:
            logger.warning(
                f"❌ [validate] Refuse -- run={run.id} phase={run.phase} status={run.status} "
                "(seul COMPLETED peut etre valide)"
            )
            return Response(
                {"detail": "Seule une run terminée avec succès peut être validée."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            if run.phase == PipelineRun.Phase.REQUIREMENTS:
                logger.info(f"🔧 [validate] persist_requirements_output -- run={run.id}")
                persist_requirements_output(run)
            elif run.phase == PipelineRun.Phase.BACKLOG:
                logger.info(f"🔧 [validate] persist_backlog_output -- run={run.id}")
                persist_backlog_output(run)
            elif run.phase == PipelineRun.Phase.DELIVERY:
                logger.info(f"🔧 [validate] persist_delivery_output -- run={run.id}")
                persist_delivery_output(run)
            # DISCOVERY : rien a persister dans apps.backlog, la run sert
            # uniquement d'input pour la phase Requirements suivante.
        except Exception as exc:
            logger.exception(
                f"❌ [validate] Echec de la persistance -- run={run.id} phase={run.phase} : {exc}"
            )
            return Response(
                {"detail": f"Échec de la validation ({run.phase}) : {exc}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            index_pipeline_run(run)
        except Exception as exc:
            # L'indexation memoire alimente le chat projet mais ne doit
            # jamais bloquer la validation elle-meme si ChromaDB est
            # indisponible.
            logger.warning(f"⚠️ [validate] Indexation memoire echouee -- run={run.id} : {exc}")

        run.status = PipelineRun.Status.VALIDATED
        run.validated_at = timezone.now()
        run.save(update_fields=["status", "validated_at"])

        logger.info(f"✅ [validate] Run validee avec succes -- run={run.id} phase={run.phase}")

        return Response(PipelineRunSerializer(run).data)

    @staticmethod
    def _latest_validated(project, phase):
        return (
            PipelineRun.objects
            .filter(project=project, phase=phase, status=PipelineRun.Status.VALIDATED)
            .order_by("-validated_at")
            .first()
        )

    @staticmethod
    def _run_discovery(project, prompt=None, documents=None, meetings=None):
        objectives = project.business_goal or project.vision
        prompt = (prompt or "").strip()
        documents = documents or []
        meetings = meetings or []

        if not prompt and not documents and not meetings:
            # Aucune source fournie (comportement historique du stepper
            # generique) : brief construit depuis le projet lui-meme.
            prompt = "\n\n".join(
                filter(None, [project.vision, project.business_goal, project.description])
            ) or project.name

        try:
            state = run_discovery(
                organization_id=str(project.organization_id),
                project_id=str(project.id),
                project_name=project.name,
                project_objectives=objectives,
                trigger_prompt=prompt,
                trigger_document_ids=[str(d.id) for d in documents],
                trigger_meeting_ids=[str(m.id) for m in meetings],
            )
        except Exception as exc:
            return None, str(exc)

        if state.get("error"):
            return None, state["error"]

        return {
            "opportunities": state.get("opportunities", []),
            "voc_opportunities": state.get("voc_opportunities", []),
            "market_trends": state.get("market_trends", []),
            "market_competitors": state.get("market_competitors", []),
            "intake_sources": state.get("intake_sources", []),
        }, None

    @staticmethod
    def _run_requirements(project, discovery_run, prompt=None, documents=None, meetings=None):
        documents = documents or []
        meetings = meetings or []

        try:
            state = run_requirements(
                organization_id=str(project.organization_id),
                project_id=str(project.id),
                project_name=project.name,
                project_objectives=project.business_goal or project.vision,
                opportunities=(discovery_run.output or {}).get("opportunities", []),
                trigger_prompt=(prompt or "").strip(),
                trigger_document_ids=[str(d.id) for d in documents],
                trigger_meeting_ids=[str(m.id) for m in meetings],
            )
        except Exception as exc:
            return None, str(exc)

        if state.get("error"):
            return None, state["error"]

        return {
            "product_vision": state.get("product_vision") or {},
            "business_requirements": state.get("business_requirements", []),
            "user_stories": state.get("user_stories", []),
            "acceptance_criteria": state.get("acceptance_criteria", []),
            "non_functional_requirements": state.get("non_functional_requirements", []),
            "risks": state.get("risks", []),
            "intake_sources": state.get("intake_sources", []),
        }, None

    @staticmethod
    def _run_backlog(project, requirements_run, discovery_run=None, prompt=None, documents=None, meetings=None):
        user_stories = (requirements_run.output or {}).get("user_stories", [])
        opportunities = (discovery_run.output or {}).get("opportunities", []) if discovery_run else []
        documents = documents or []
        meetings = meetings or []

        try:
            state = run_backlog(
                organization_id=str(project.organization_id),
                project_id=str(project.id),
                project_name=project.name,
                user_stories=user_stories,
                opportunities=opportunities,
                trigger_prompt=(prompt or "").strip(),
                trigger_document_ids=[str(d.id) for d in documents],
                trigger_meeting_ids=[str(m.id) for m in meetings],
            )
        except Exception as exc:
            return None, str(exc)

        if state.get("error"):
            return None, state["error"]

        return {
            "business_value_scores": state.get("business_value_scores", []),
            "dependencies": state.get("dependencies", []),
            "prioritized_backlog": state.get("prioritized_backlog", []),
            "roadmap_milestones": state.get("roadmap_milestones", []),
            "intake_sources": state.get("intake_sources", []),
        }, None

    @staticmethod
    def _run_delivery(project, backlog_run, requirements_run=None, prompt=None, documents=None, meetings=None):
        backlog_output = backlog_run.output or {}
        requirements_output = (requirements_run.output or {}) if requirements_run else {}
        documents = documents or []
        meetings = meetings or []

        try:
            state = run_delivery(
                organization_id=str(project.organization_id),
                project_id=str(project.id),
                project_name=project.name,
                prioritized_backlog=backlog_output.get("prioritized_backlog", []),
                roadmap_milestones=backlog_output.get("roadmap_milestones", []),
                dependencies=backlog_output.get("dependencies", []),
                user_stories=requirements_output.get("user_stories", []),
                acceptance_criteria=requirements_output.get("acceptance_criteria", []),
                trigger_prompt=(prompt or "").strip(),
                trigger_document_ids=[str(d.id) for d in documents],
                trigger_meeting_ids=[str(m.id) for m in meetings],
            )
        except Exception as exc:
            return None, str(exc)

        if state.get("error"):
            return None, state["error"]

        return {
            "sprints": state.get("sprints", []),
            "task_assignments": state.get("task_assignments", []),
            "uat_scenarios": state.get("uat_scenarios", []),
            "intake_sources": state.get("intake_sources", []),
        }, None

    @staticmethod
    def _run_monitoring(
        project, discovery_run=None, requirements_run=None, backlog_run=None,
        prompt=None, documents=None, meetings=None,
    ):
        discovery_output = (discovery_run.output or {}) if discovery_run else {}
        requirements_output = (requirements_run.output or {}) if requirements_run else {}
        backlog_output = (backlog_run.output or {}) if backlog_run else {}
        documents = documents or []
        meetings = meetings or []

        try:
            state = run_monitoring(
                organization_id=str(project.organization_id),
                project_id=str(project.id),
                project_name=project.name,
                opportunities=discovery_output.get("opportunities", []),
                product_vision=requirements_output.get("product_vision") or {},
                dependencies=backlog_output.get("dependencies", []),
                trigger_prompt=(prompt or "").strip(),
                trigger_document_ids=[str(d.id) for d in documents],
                trigger_meeting_ids=[str(m.id) for m in meetings],
            )
        except Exception as exc:
            return None, str(exc)

        if state.get("error"):
            return None, state["error"]

        return {
            "real_metrics": state.get("real_metrics", {}),
            "real_feedback": state.get("real_feedback", {}),
            "kpis": state.get("kpis", []),
            "adoption_rate_estimate": state.get("adoption_rate_estimate", ""),
            "adoption_blockers": state.get("adoption_blockers", []),
            "adoption_recommendations": state.get("adoption_recommendations", []),
            "risks": state.get("risks", []),
            "intake_sources": state.get("intake_sources", []),
        }, None
