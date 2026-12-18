"""
Persistance des sorties IA du pipeline dans les vraies tables
apps.backlog, appelee uniquement au moment de la validation humaine
d'une PipelineRun (jamais a la generation).
"""

import logging

from django.db import transaction

from apps.backlog.models import Epic, StoryDependency, UserStory, UatScenario
from apps.pipeline.models import PipelineRun

logger = logging.getLogger(__name__)


@transaction.atomic
def persist_requirements_output(run: PipelineRun) -> None:
    """
    Cree/reutilise les lignes Epic/UserStory/AcceptanceCriteria a partir
    des 3 listes plates business_requirements/user_stories/
    acceptance_criteria de run.output, reliees entre elles par titre
    exact (requirement_title, story_title -- cf. les consignes des
    agents User Story / Acceptance Criteria). Chaque exigence metier
    devient un Epic, chaque story rattachee directement a son Epic
    (aucun niveau Feature intermediaire : aucun agent IA ne le
    differencie, il n'aurait jamais porte d'information reelle).
    Idempotent : relancer la validation ne duplique pas les lignes deja
    creees. Une story/un critere dont le titre parent ne correspond a
    rien est ignore plutot que de faire echouer toute la validation.
    """
    output = run.output or {}
    logger.info(f"🔧 [persist_requirements] Debut -- run={run.id} project={run.project_id}")

    epics_by_title: dict[str, Epic] = {}

    for req in output.get("business_requirements", []):
        epic, created = Epic.objects.get_or_create(
            project=run.project,
            title=req["title"],
            defaults={
                "description": req.get("description", ""),
                "priority": req.get("priority", Epic.Priority.MEDIUM),
            },
        )
        epics_by_title[req["title"]] = epic
        logger.debug(f"  Epic {'cree' if created else 'reutilise'} : {epic.title!r} (id={epic.id})")

    stories_by_title: dict[str, UserStory] = {}
    skipped_stories = 0

    for story_data in output.get("user_stories", []):
        epic = epics_by_title.get(story_data.get("requirement_title"))
        if not epic:
            skipped_stories += 1
            logger.warning(
                f"  ⚠️ Story ignoree : requirement_title={story_data.get('requirement_title')!r} "
                f"ne correspond a AUCUNE exigence metier de cette run (story={story_data.get('title')!r})"
            )
            continue

        story, created = UserStory.objects.get_or_create(
            epic=epic,
            title=story_data["title"],
            defaults={
                "description": story_data.get("description", ""),
                "as_a": story_data.get("as_a", ""),
                "i_want": story_data.get("i_want", ""),
                "so_that": story_data.get("so_that", ""),
            },
        )
        stories_by_title[story_data["title"]] = story
        logger.debug(f"  UserStory {'creee' if created else 'reutilisee'} : {story.title!r} (id={story.id})")

    skipped_criteria = 0

    for criterion in output.get("acceptance_criteria", []):
        story = stories_by_title.get(criterion.get("story_title"))
        if not story:
            skipped_criteria += 1
            logger.warning(
                f"  ⚠️ Critere ignore : story_title={criterion.get('story_title')!r} "
                "ne correspond a AUCUNE story de cette run"
            )
            continue

        story.acceptance_criteria.get_or_create(description=criterion["description"])

    logger.info(
        f"✅ [persist_requirements] Fin -- run={run.id} : "
        f"{len(epics_by_title)} epic(s), {len(stories_by_title)} story/stories cree(s)/reutilise(s) "
        f"({skipped_stories} ignoree(s)), {skipped_criteria} critere(s) ignore(s)"
    )


@transaction.atomic
def persist_backlog_output(run: PipelineRun) -> None:
    """
    Applique la priorisation IA sur les UserStory existantes du projet
    (matchees par titre -- limite connue si deux stories partagent le
    meme titre dans le meme projet) et cree les dependances entre
    stories. business_value_scores et prioritized_backlog sont deux
    listes distinctes (sorties de deux agents differents), fusionnees
    ici par story_title.
    """
    output = run.output or {}
    logger.info(f"🔧 [persist_backlog] Debut -- run={run.id} project={run.project_id}")
    project_stories = UserStory.objects.filter(epic__project=run.project)

    business_value_by_title = {
        item["story_title"]: item.get("business_value")
        for item in output.get("business_value_scores", [])
    }

    prioritized_count = 0
    skipped_prioritized = 0

    for order, item in enumerate(output.get("prioritized_backlog", [])):
        story = project_stories.filter(title=item["story_title"]).first()
        if not story:
            skipped_prioritized += 1
            logger.warning(
                f"  ⚠️ Priorisation ignoree : story_title={item['story_title']!r} "
                "ne correspond a AUCUNE UserStory existante de ce projet"
            )
            continue

        business_value = business_value_by_title.get(item["story_title"])
        if business_value is not None:
            story.business_value = business_value
        story.priority = item.get("priority", story.priority)
        story.order = order
        story.save(update_fields=["business_value", "priority", "order"])
        prioritized_count += 1

    dependencies_count = 0
    skipped_dependencies = 0

    for dep in output.get("dependencies", []):
        source = project_stories.filter(title=dep["source_title"]).first()
        target = project_stories.filter(title=dep["target_title"]).first()
        if not source or not target:
            skipped_dependencies += 1
            logger.warning(
                f"  ⚠️ Dependance ignoree : source={dep['source_title']!r} -> "
                f"target={dep['target_title']!r} (l'une des deux stories est introuvable)"
            )
            continue

        StoryDependency.objects.get_or_create(
            source_story=source,
            target_story=target,
            defaults={
                "dependency_type": dep.get("dependency_type", "DEPENDS_ON"),
                "description": dep.get("description", ""),
            },
        )
        dependencies_count += 1

    logger.info(
        f"✅ [persist_backlog] Fin -- run={run.id} : "
        f"{prioritized_count} story/stories priorisee(s) ({skipped_prioritized} ignoree(s)), "
        f"{dependencies_count} dependance(s) creee(s) ({skipped_dependencies} ignoree(s))"
    )


@transaction.atomic
def persist_delivery_output(run: PipelineRun) -> None:
    """
    Applique aux UserStory existantes (matchees par titre) : les
    story_points estimes par le Sprint Planning Agent, les
    assignations suggerees par le Task Assignment Agent, et cree les
    UatScenario generes par l'UAT Agent (idempotent, comme
    persist_requirements_output). sprints reste uniquement dans
    run.output : aucun modele Sprint n'existe dans cette codebase, rien
    d'autre a persister pour celui-la.
    """
    output = run.output or {}
    logger.info(f"🔧 [persist_delivery] Debut -- run={run.id} project={run.project_id}")
    project_stories = UserStory.objects.filter(epic__project=run.project)

    points_count = 0
    skipped_points = 0

    for sprint in output.get("sprints", []):
        for sprint_story in sprint.get("stories", []):
            story = project_stories.filter(title=sprint_story.get("story_title")).first()
            if not story:
                skipped_points += 1
                logger.warning(
                    f"  ⚠️ [sprints] story_title={sprint_story.get('story_title')!r} "
                    f"(sprint {sprint.get('name')!r}) ne correspond a AUCUNE UserStory existante"
                )
                continue

            story.story_points = sprint_story.get("story_points", story.story_points)
            story.save(update_fields=["story_points"])
            points_count += 1

    members_by_name = {
        membership.user.full_name: membership.user
        for membership in run.project.memberships.select_related("user")
    }
    logger.debug(f"  Membres du projet disponibles pour assignation : {list(members_by_name.keys())}")

    assigned_count = 0
    skipped_assignments = 0

    for assignment in output.get("task_assignments", []):
        story = project_stories.filter(title=assignment.get("story_title")).first()
        user = members_by_name.get(assignment.get("suggested_assignee"))
        if not story or not user:
            skipped_assignments += 1
            logger.warning(
                f"  ⚠️ [task_assignments] story_title={assignment.get('story_title')!r} "
                f"(story trouvee={bool(story)}) -> suggested_assignee={assignment.get('suggested_assignee')!r} "
                f"(membre trouve={bool(user)}) : assignation ignoree"
            )
            continue

        story.assignee = user
        story.save(update_fields=["assignee"])
        assigned_count += 1

    uat_count = 0
    skipped_uat = 0

    for scenario_data in output.get("uat_scenarios", []):
        story = project_stories.filter(title=scenario_data.get("story_title")).first()
        if not story:
            skipped_uat += 1
            logger.warning(
                f"  ⚠️ [uat_scenarios] story_title={scenario_data.get('story_title')!r} "
                "ne correspond a AUCUNE UserStory existante"
            )
            continue

        UatScenario.objects.get_or_create(
            user_story=story,
            scenario=scenario_data.get("scenario", ""),
            defaults={
                "steps": scenario_data.get("steps", []),
                "expected_result": scenario_data.get("expected_result", ""),
            },
        )
        uat_count += 1

    logger.info(
        f"✅ [persist_delivery] Fin -- run={run.id} : "
        f"{points_count} story_points applique(s) ({skipped_points} ignore(s)), "
        f"{assigned_count} assignation(s) appliquee(s) ({skipped_assignments} ignoree(s)), "
        f"{uat_count} scenario(s) UAT cree(s)/reutilise(s) ({skipped_uat} ignore(s))"
    )
