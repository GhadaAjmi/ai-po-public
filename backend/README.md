# AI Product Owner Assistant — Backend

API Django REST du projet AI Product Owner Assistant : gestion des projets, du backlog, des réunions (transcription Whisper), des documents, et une plateforme d'agents IA (LangChain / LangGraph + Ollama) avec une mémoire vectorielle ChromaDB.

## Prérequis

- Python 3.11+
- PostgreSQL
- Redis (broker Celery)
- [Ollama](https://ollama.com) avec le modèle `llama3` (`ollama pull llama3`)
- ChromaDB en mode serveur (port 8001 par défaut)
- ffmpeg dans le PATH (transcription audio)

## Installation

```bash
python -m venv venv
# Windows : venv\Scripts\activate    |    Linux/macOS : source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env      # puis renseigner les valeurs (SECRET_KEY, DB_PASSWORD, TAVILY_API_KEY...)
python manage.py migrate
python manage.py createsuperuser
```

Pour générer une `SECRET_KEY` :

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

## Lancement

Dans des terminaux séparés :

```bash
chroma run --path ./chroma-data --port 8001   # mémoire vectorielle
celery -A config worker -l info               # tâches asynchrones (Windows : ajouter --pool=solo)
python manage.py runserver                    # API sur http://localhost:8000
```

Le frontend Angular est attendu sur `http://localhost:4200` (voir `CORS_ALLOWED_ORIGINS` et `FRONTEND_URL`).

## Structure

| Dossier | Rôle |
|---|---|
| `config/` | Settings Django, URLs, configuration Celery |
| `apps/` | Apps Django : accounts, organizations, projects, backlog, meetings, documents, memory, pipeline, skills, subscriptions |
| `ai_platform/` | Agents IA par domaine (discovery, requirements, backlog, delivery, monitoring) et capacités partagées (mémoire, assistant vocal) |
| `documentation_backend/` | Documentation technique détaillée |

## Configuration

Toutes les variables sont listées dans `.env.example`. Le fichier `.env` ne doit jamais être commité (il est exclu par `.gitignore`), tout comme les dossiers de données locales `documents/`, `meetings/` et `chroma-data/`.
