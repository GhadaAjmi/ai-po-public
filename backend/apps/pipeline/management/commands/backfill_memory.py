from django.core.management.base import BaseCommand

from apps.pipeline.memory_indexing import index_pipeline_run
from apps.pipeline.models import PipelineRun


class Command(BaseCommand):
    help = (
        "Indexe dans la memoire vectorielle (ChromaDB) les PipelineRun deja "
        "VALIDATED, pour que le chat projet puisse repondre sur l'historique "
        "existant sans attendre une nouvelle validation."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--project", type=int, default=None,
            help="Limiter le backfill a un seul projet (id). Par defaut, tous les projets.",
        )

    def handle(self, *args, **options):
        runs = PipelineRun.objects.filter(status=PipelineRun.Status.VALIDATED).select_related("project")

        project_id = options.get("project")
        if project_id:
            runs = runs.filter(project_id=project_id)

        indexed, failed = 0, 0

        for run in runs:
            try:
                index_pipeline_run(run)
                indexed += 1
            except Exception as exc:
                failed += 1
                self.stderr.write(f"Echec indexation run {run.id} ({run.phase}) : {exc}")

        self.stdout.write(self.style.SUCCESS(f"Backfill termine : {indexed} runs indexees, {failed} echecs."))
