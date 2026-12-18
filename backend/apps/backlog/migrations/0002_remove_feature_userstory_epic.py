"""
Supprime le niveau Feature (Epic -> Feature -> UserStory), remplace par
Epic -> UserStory directement. Aucun agent IA ne differenciait jamais
les Features (une seule "General" par Epic, jamais generee par le
pipeline) -- ce niveau ne portait aucune information reelle.

Migration en 3 temps pour ne perdre aucune donnee existante :
1. Ajoute UserStory.epic (nullable), la remplit depuis
   UserStory.feature.epic pour chaque ligne deja en base.
2. Rend UserStory.epic obligatoire, retire l'index et le champ
   UserStory.feature.
3. Supprime le modele Feature.
"""

from django.db import migrations, models
import django.db.models.deletion


def migrate_feature_to_epic(apps, schema_editor):
    UserStory = apps.get_model("backlog", "UserStory")
    for story in UserStory.objects.select_related("feature").all():
        if story.feature_id:
            story.epic_id = story.feature.epic_id
            story.save(update_fields=["epic"])


class Migration(migrations.Migration):

    dependencies = [
        ("backlog", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="userstory",
            name="epic",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="user_stories",
                to="backlog.epic",
            ),
        ),
        migrations.RunPython(migrate_feature_to_epic, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="userstory",
            name="epic",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="user_stories",
                to="backlog.epic",
            ),
        ),
        migrations.RemoveIndex(
            model_name="userstory",
            name="backlog_use_feature_d1b897_idx",
        ),
        migrations.RemoveField(
            model_name="userstory",
            name="feature",
        ),
        migrations.AddIndex(
            model_name="userstory",
            index=models.Index(fields=["epic"], name="backlog_us_epic_id_idx"),
        ),
        migrations.DeleteModel(
            name="Feature",
        ),
    ]
