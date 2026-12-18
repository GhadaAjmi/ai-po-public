# apps/projects/member_suggestion.py
"""
Suggestion de membres pour un projet, a partir des competences
requises (ProjectRequiredSkill) et des competences reelles des
membres de l'organisation (apps.skills.models.UserSkill).

Scoring deterministe (pas d'appel LLM) : rapide, explicable et
reproductible pour un besoin de simple correspondance competence/
niveau/experience -- voir chapitre 3 (etude comparative) du rapport
pour la justification de ce choix face a un agent LLM.
"""

from django.contrib.auth import get_user_model

from apps.skills.models import UserSkill

User = get_user_model()

LEVEL_WEIGHT = {
    UserSkill.Level.BEGINNER: 1,
    UserSkill.Level.INTERMEDIATE: 2,
    UserSkill.Level.ADVANCED: 3,
    UserSkill.Level.EXPERT: 4,
}

PRIORITY_WEIGHT = {
    "LOW": 1,
    "MEDIUM": 2,
    "HIGH": 3,
    "CRITICAL": 4,
}

CERTIFIED_BONUS = 1.15
YEARS_CAP = 5  # au-dela de 5 ans sur une competence, pas de bonus supplementaire


def _level_meets_minimum(level: str, min_level: str) -> bool:
    return LEVEL_WEIGHT.get(level, 0) >= LEVEL_WEIGHT.get(min_level, 0)


def suggest_members(project, limit: int = 10) -> list[dict]:
    """
    Retourne les membres de l'organisation du projet, pas encore
    membres du projet, classes par pertinence decroissante par rapport
    aux ProjectRequiredSkill du projet.

    Un candidat n'apparait que s'il couvre au moins une competence
    requise (au niveau minimum demande). Chaque resultat expose les
    competences correspondantes et manquantes, pour que le Product
    Owner comprenne le classement plutot que de le subir.
    """
    required_skills = list(project.required_skills.select_related("skill"))
    if not required_skills:
        return []

    existing_member_ids = set(project.members.values_list("id", flat=True))

    candidates = (
        User.objects.filter(organization=project.organization)
        .exclude(id__in=existing_member_ids)
    )

    required_skill_ids = [rs.skill_id for rs in required_skills]
    candidate_skills = (
        UserSkill.objects.filter(
            user__in=candidates, skill_id__in=required_skill_ids
        )
        .select_related("skill")
    )

    skills_by_user: dict[int, list[UserSkill]] = {}
    for user_skill in candidate_skills:
        skills_by_user.setdefault(user_skill.user_id, []).append(user_skill)

    results = []
    for candidate in candidates:
        user_skills = skills_by_user.get(candidate.id, [])
        user_skills_by_skill_id = {us.skill_id: us for us in user_skills}

        score = 0.0
        matched_skills = []
        missing_skills = []

        for req in required_skills:
            user_skill = user_skills_by_skill_id.get(req.skill_id)
            priority_weight = PRIORITY_WEIGHT.get(req.priority, 1)

            if user_skill is None or not _level_meets_minimum(user_skill.level, req.min_level):
                missing_skills.append({
                    "skill": req.skill.name,
                    "min_level": req.min_level,
                    "priority": req.priority,
                    "candidate_level": user_skill.level if user_skill else None,
                })
                continue

            level_weight = LEVEL_WEIGHT.get(user_skill.level, 1)
            years_factor = 1 + min(user_skill.years_of_experience, YEARS_CAP) / YEARS_CAP
            certified_factor = CERTIFIED_BONUS if user_skill.certified else 1.0

            skill_score = priority_weight * level_weight * years_factor * certified_factor
            score += skill_score

            matched_skills.append({
                "skill": req.skill.name,
                "level": user_skill.level,
                "years_of_experience": user_skill.years_of_experience,
                "certified": user_skill.certified,
            })

        if not matched_skills:
            continue

        results.append({
            "user": candidate,
            "score": round(score, 2),
            "coverage": round(len(matched_skills) / len(required_skills), 2),
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
        })

    results.sort(key=lambda r: (r["score"], r["coverage"]), reverse=True)
    return results[:limit]
