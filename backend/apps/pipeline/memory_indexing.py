"""
Indexation ChromaDB des sorties de pipeline, APPELEE APRES validate()
(comme apps.documents.tasks pour les documents) -- c'est ce qui permet
au chat projet de repondre sur l'historique reel du projet et le
"pourquoi" des choix (champs rationale/mitigation de chaque agent).
"""

from ai_platform.capabilities.memory import service as memory_service


def _entries_for_discovery(output: dict) -> list[tuple[str, dict]]:
    entries = []
    for opp in output.get("opportunities", []):
        entries.append((
            f"Opportunité produit : {opp.get('title')}. {opp.get('description')}",
            {"kind": "opportunity", "estimated_impact": opp.get("estimated_impact", "")},
        ))
    for voc in output.get("voc_opportunities", []):
        entries.append((
            f"Douleur client identifiée : {voc.get('pain')} -> résultat recherché : {voc.get('desired_outcome')}",
            {"kind": "voc_opportunity"},
        ))
    for trend in output.get("market_trends", []):
        entries.append((f"Tendance marché : {trend.get('trend')}", {"kind": "market_trend"}))
    for comp in output.get("market_competitors", []):
        strengths = ", ".join(comp.get("strengths") or []) or "non precisees"
        weaknesses = ", ".join(comp.get("weaknesses") or []) or "non precisees"
        text = (
            f"Concurrent {comp.get('name')} : positionnement {comp.get('positioning')}, "
            f"cible {comp.get('target_segment') or 'non precisee'}, "
            f"modele de prix {comp.get('pricing_model') or 'inconnu'}. "
            f"Points forts : {strengths}. Points faibles : {weaknesses}."
        )
        if comp.get("notes"):
            text += f" {comp['notes']}"
        entries.append((text, {"kind": "market_competitor"}))
    return entries


def _entries_for_requirements(output: dict) -> list[tuple[str, dict]]:
    entries = []
    vision = output.get("product_vision") or {}
    if vision:
        entries.append((
            f"Vision produit {vision.get('name', '')} : {vision.get('tagline', '')}. "
            f"Problème : {vision.get('problem', '')}. Solution : {vision.get('solution', '')}",
            {"kind": "product_vision"},
        ))
    for req in output.get("business_requirements", []):
        entries.append((
            f"Exigence métier : {req.get('title')} (priorité {req.get('priority')}). Pourquoi : {req.get('description')}",
            {"kind": "business_requirement"},
        ))
    for story in output.get("user_stories", []):
        entries.append((
            f"User Story '{story.get('title')}' (exigence : {story.get('requirement_title')}) : "
            f"En tant que {story.get('as_a')}, je veux {story.get('i_want')}, afin de {story.get('so_that')}",
            {"kind": "user_story"},
        ))
    for criterion in output.get("acceptance_criteria", []):
        entries.append((
            f"Critère d'acceptation pour la story '{criterion.get('story_title')}' : "
            f"{criterion.get('description')}",
            {"kind": "acceptance_criterion"},
        ))
    for nfr in output.get("non_functional_requirements", []):
        items = ", ".join(nfr.get("items") or [])
        entries.append((
            f"Exigence non-fonctionnelle ({nfr.get('category')}) : {items}",
            {"kind": "non_functional_requirement"},
        ))
    for risk in output.get("risks", []):
        entries.append((
            f"Risque identifié (Requirements) : {risk.get('title')} (impact {risk.get('impact')}, "
            f"probabilité {risk.get('probability')}). Mitigation : {risk.get('mitigation')}",
            {"kind": "requirements_risk"},
        ))
    return entries


def _entries_for_backlog(output: dict) -> list[tuple[str, dict]]:
    entries = []
    for score in output.get("business_value_scores", []):
        entries.append((
            f"Pourquoi la story '{score.get('story_title')}' a une valeur métier de {score.get('business_value')}/100 : "
            f"{score.get('rationale')}",
            {"kind": "business_value"},
        ))
    for item in output.get("prioritized_backlog", []):
        entries.append((
            f"Pourquoi '{item.get('story_title')}' est priorisée {item.get('priority')} "
            f"(position {item.get('order')}) : {item.get('rationale')}",
            {"kind": "prioritization"},
        ))
    for dep in output.get("dependencies", []):
        entries.append((
            f"Dépendance : '{dep.get('source_title')}' {dep.get('dependency_type')} '{dep.get('target_title')}'. "
            f"{dep.get('description')}",
            {"kind": "dependency"},
        ))
    return entries


def _entries_for_delivery(output: dict) -> list[tuple[str, dict]]:
    entries = []
    for sprint in output.get("sprints", []):
        story_titles = ", ".join(s.get("story_title", "") for s in sprint.get("stories", []))
        entries.append((
            f"Sprint '{sprint.get('name')}' : objectif '{sprint.get('goal')}'. Stories : {story_titles}",
            {"kind": "sprint"},
        ))
    for assignment in output.get("task_assignments", []):
        entries.append((
            f"Pourquoi '{assignment.get('story_title')}' est assignée à {assignment.get('suggested_assignee')} : "
            f"{assignment.get('rationale')}",
            {"kind": "task_assignment"},
        ))
    return entries


def _entries_for_monitoring(output: dict) -> list[tuple[str, dict]]:
    entries = []
    if output.get("adoption_rate_estimate"):
        entries.append((f"Estimation d'adoption : {output['adoption_rate_estimate']}", {"kind": "adoption"}))
    for blocker in output.get("adoption_blockers", []):
        entries.append((f"Frein à l'adoption : {blocker}", {"kind": "adoption_blocker"}))
    for risk in output.get("risks", []):
        entries.append((
            f"Risque post-livraison : {risk.get('title')} ({risk.get('category')}, impact {risk.get('impact')}). "
            f"Mitigation : {risk.get('mitigation')}",
            {"kind": "monitoring_risk"},
        ))
    return entries


_ENTRY_BUILDERS = {
    "DISCOVERY": _entries_for_discovery,
    "REQUIREMENTS": _entries_for_requirements,
    "BACKLOG": _entries_for_backlog,
    "DELIVERY": _entries_for_delivery,
    "MONITORING": _entries_for_monitoring,
}


def index_pipeline_run(run) -> None:
    """
    Indexe le contenu utile (opportunites, exigences, rationale de
    priorisation, assignations, risques...) d'une PipelineRun validee
    dans la memoire vectorielle du projet, pour que le chat projet
    puisse repondre sur l'historique et le "pourquoi" des choix.
    """
    builder = _ENTRY_BUILDERS.get(run.phase)
    if not builder:
        return

    entries = builder(run.output or {})
    organization_id = str(run.project.organization_id)

    for i, (text, extra_metadata) in enumerate(entries):
        if not text.strip():
            continue
        memory_service.upsert_context(
            organization_id=organization_id,
            doc_id=f"pipelinerun-{run.id}-{i}",
            text=text,
            metadata={
                "source": "pipeline",
                "phase": run.phase,
                "project_id": str(run.project_id),
                "pipeline_run_id": str(run.id),
                **extra_metadata,
            },
        )
