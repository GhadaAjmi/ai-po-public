# ai_platform/domains/monitoring/kpi/service.py
"""
Pont vers apps.backlog/apps.pipeline/apps.meetings. Calcule des
metriques et recupere des donnees REELLES (pas inventees par un LLM) a
partir des UserStory persistees, de la derniere run Delivery et des
reunions du projet -- les agents de Monitoring ne font que mettre en
forme ou raisonner sur ces donnees, jamais les generer eux-memes.
"""


def fetch_project_metrics(project_id: str) -> dict:
    from apps.backlog.models import UserStory
    from apps.pipeline.models import PipelineRun

    stories = UserStory.objects.filter(epic__project_id=project_id)
    total_stories = stories.count()
    done_stories = stories.filter(status="DONE").count()
    total_points = sum(s.story_points for s in stories)
    completed_points = sum(s.story_points for s in stories.filter(status="DONE"))

    # VALIDATED uniquement, trie par date de validation -- un run
    # Delivery encore en brouillon (COMPLETED, jamais valide par le PO)
    # ne doit jamais servir a calculer une vraie metrique.
    delivery_run = (
        PipelineRun.objects
        .filter(project_id=project_id, phase="DELIVERY", status="VALIDATED")
        .order_by("-validated_at")
        .first()
    )
    delivery_output = delivery_run.output if delivery_run and delivery_run.output else {}
    sprints = delivery_output.get("sprints", [])

    per_sprint = []
    for sprint in sprints:
        story_titles = [s.get("story_title") for s in sprint.get("stories", [])]
        sprint_stories = stories.filter(title__in=story_titles)
        planned = sum(s.get("story_points", 0) for s in sprint.get("stories", []))
        completed = sum(s.story_points for s in sprint_stories.filter(status="DONE"))
        per_sprint.append({
            "name": sprint.get("name"),
            "planned_points": planned,
            "completed_points": completed,
        })

    average_velocity = (
        round(sum(s["completed_points"] for s in per_sprint) / len(per_sprint), 1)
        if per_sprint else 0
    )

    return {
        "total_stories": total_stories,
        "done_stories": done_stories,
        "completion_rate_pct": round(done_stories / total_stories * 100, 1) if total_stories else 0,
        "total_points": total_points,
        "completed_points": completed_points,
        "sprints": per_sprint,
        "average_velocity": average_velocity,
    }


def fetch_real_feedback(project_id: str) -> dict:
    """
    Recupere automatiquement, sans action du PO, les retours reels deja
    captures en reunion : insights categorises FEEDBACK (toutes
    reunions confondues) et les resumes des reunions Sprint
    Review/Sprint Retrospective. Meme niveau d'abstraction que
    fetch_meeting_brief (resume + insights, jamais la transcription
    brute) -- reutilise ce qui a deja ete extrait, ne relit rien de
    zero.
    """
    from apps.meetings.models import Meeting, MeetingInsight

    feedback_insights = [
        {
            "meeting_title": insight.meeting.title,
            "title": insight.title,
            "description": insight.description,
        }
        for insight in MeetingInsight.objects.filter(
            meeting__project_id=project_id, category="FEEDBACK"
        ).select_related("meeting")
    ]

    review_retro_meetings = []
    meetings = Meeting.objects.filter(
        project_id=project_id,
        meeting_type__in=["SPRINT_REVIEW", "SPRINT_RETRO"],
        status="COMPLETED",
    ).select_related("summary")

    for meeting in meetings:
        try:
            executive_summary = meeting.summary.executive_summary
        except Meeting.summary.RelatedObjectDoesNotExist:
            continue
        review_retro_meetings.append({
            "meeting_title": meeting.title,
            "meeting_type": meeting.meeting_type,
            "summary": executive_summary,
        })

    return {
        "feedback_insights": feedback_insights,
        "review_retro_meetings": review_retro_meetings,
    }
