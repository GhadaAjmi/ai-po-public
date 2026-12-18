# AI Product Owner — Frontend

Interface web (Angular 17) de l'assistant **AI Product Owner** : gestion des projets, des documents, des réunions, du backlog (epics, user stories, scénarios UAT), du pipeline d'agents IA et des tableaux de bord de suivi.

Ce frontend consomme l'API REST du backend Django (dépôt `backend`).

## Prérequis

- Node.js 18 ou plus récent, et npm
- Angular CLI 17 (facultatif, `npx ng` fonctionne aussi)
- Le backend lancé et accessible (par défaut sur `http://localhost:8000`)

## Installation

```bash
npm install
```

## Configuration de l'URL du backend

L'adresse de l'API est définie dans `src/environments/` :

| Fichier | Utilisé par | Valeur par défaut |
| --- | --- | --- |
| `environment.ts` | `ng serve`, `ng build --configuration development` | `http://localhost:8000` |
| `environment.prod.ts` | `ng build` (production) | `''` (même domaine que le frontend) |

Modifiez `apiUrl` (sans slash final) pour pointer vers votre backend. Tous les services Angular construisent leurs URL à partir de cette valeur.

## Lancer en développement

```bash
npm start          # équivaut à ng serve
```

Puis ouvrir `http://localhost:4200/`. Le rechargement est automatique à chaque modification.

## Build de production

```bash
npm run build
```

Les fichiers générés sont placés dans `dist/`. Pensez à renseigner `apiUrl` dans `environment.prod.ts` avant le build si le backend n'est pas servi sur le même domaine.

## Tests unitaires

```bash
npm test
```

## Structure

```
src/app/
├── auth/          # vérification d'email, mot de passe, ajout de membres, console admin
├── dashboard/     # tableau de bord des projets
├── guards/        # garde d'authentification
├── interceptors/  # ajout du token JWT aux requêtes
├── layout/        # landing, login, navbar, sidebar
├── models/        # interfaces TypeScript
├── project/       # pages d'un projet (documents, réunions, backlog, pipeline, labs…)
├── services/      # appels HTTP vers le backend
└── shared/        # composants partagés (notifications)
```

## Authentification

Après connexion, les tokens JWT (`access`, `refresh`) sont stockés dans le `localStorage` et ajoutés aux requêtes par `auth.interceptor.ts`.
