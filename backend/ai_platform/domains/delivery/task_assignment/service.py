# ai_platform/domains/delivery/task_assignment/service.py
"""
Pont vers apps.projects/apps.skills/apps.backlog. Seul point de
contact entre Delivery et l'ORM Django pour reconstituer le contexte
equipe (competences + charge actuelle) necessaire au Task Assignment
Agent.
"""


def fetch_team_context(project_id: str) -> list[dict]:
    from apps.backlog.models import UserStory
    from apps.projects.models import ProjectMembership

    memberships = (
        ProjectMembership.objects
        .filter(project_id=project_id)
        .select_related("user")
    )

    team = []

    for membership in memberships:
        user = membership.user

        skills = [
            {
                "skill": user_skill.skill.name,
                "level": user_skill.level,
                "years_of_experience": user_skill.years_of_experience,
            }
            for user_skill in user.user_skills.select_related("skill").all()
        ]

        active_stories = UserStory.objects.filter(
            assignee=user,
            epic__project_id=project_id,
        ).exclude(status="DONE")

        team.append({
            "name": user.full_name or user.username,
            "role": membership.role,
            "skills": skills,
            "active_story_count": active_stories.count(),
            "active_story_points": sum(s.story_points for s in active_stories),
        })

    return team
