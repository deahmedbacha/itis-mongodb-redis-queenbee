# QueenBee - Data Pipeline & API (PostgreSQL, MongoDB, Redis)

Projet réalisé dans le cadre du module **MongoDB et Redis - Cas pratique QueenBee** (Mastère 1 Développement - ITIS Évry).

---

## Origine du code et dépôts GitHub

Le code présent dans ce dépôt est une copie complète du projet final du groupe :

- **Dépôt personnel du projet final :** https://github.com/deahmedbacha/MongoDB_Project
- **Forké depuis le dépôt d'organisation du groupe :** https://github.com/Project-Master-1-queenbee/MongoDB_Project (construit à partir de la base FastAPI https://github.com/INGETISDEV/api-ruches)
- **Dépôt actuel :** https://github.com/deahmedbacha/itis-mongodb-redis-queenbee (forké depuis le dépôt d'environnement initial du cours https://github.com/Santoudllo/itis-mongodb-redis-queenbee)

---

## Membres du groupe

- **Djamel Eddine AHMED BACHA** (https://github.com/deahmedbacha)
- **Firas AYADI** (https://github.com/firasayadi444)
- **Yaya ENBRAHIM** (https://github.com/Eddykams)
- **Mohamed MOHAMEDHEN**

---

## Architecture du projet

Le projet met en place une architecture polyglotte exposée par une API **FastAPI** :

| Composant | Technologie | Port local | Rôle principal |
|---|---|---|---|
| API Backend | FastAPI (Python / `uv`) | `127.0.0.1:8000` | Passerelle d'ingestion, validation Pydantic, anti-injection NoSQL (`$`), cohérence météo, cache et sécurité |
| Base relationnelle | PostgreSQL 16 | `127.0.0.1:5433` | Référentiel structuré ACID (`sites`, `ruches`, `users`, `recoltes`) |
| Base documentaire | MongoDB 7 | `127.0.0.1:27018` | Fort volume IoT et schémas flexibles (`hives` GeoJSON `2dsphere`, `inspections`, `measures`, `rejets`) |
| Stockage en mémoire | Redis 7 | `127.0.0.1:6380` | Cache-Aside (`synthese:<site>`), état temps réel, classement de risque, sessions, rate-limiting et Pub/Sub |

---

## Structure du dépôt

- `app/` : code source de l'API FastAPI (modèles, routeurs, services de cohérence, sécurité et connexions BDD).
- `Data/` : jeux de données (`hives.json` - 400 ruches, `inspections.json` - 400 inspections, `measures.json` - 115 200 mesures).
- `mongo/` : scripts MongoDB du Jour 1 (`requetes_j1.js`, `index_j1.js`).
- `scripts/` : scripts d'ingestion, de benchmark Redis et de génération/CRUD (`ingest_data.py`, `benchmark_cache.py`, `j1_crud.js`, `generate_measures.js`).
- `docs/` :
  - `docs/Jour 1/` : livrables du Jour 1 (`Compte_Rendu_QueenBee.md`, `J1-04_Architecture_Donnees.md`, `J1-05_Modele_Documents.md`, `rapport_index.md`, `dictionnaire.md`).
  - `docs/gouvernance.md` : fiche complète de gouvernance des données, sécurité et conformité RGPD.
  - `docs/commandes_test.md` & `docs/commandes_test_mac.md` : scénarios et commandes de test de l'API.
- `Screenshots/` : captures d'écran et schémas des livrables.
- `presentation/` : support de soutenance (`DATA PIPELINE - QUEENBEE (1).pptx`).
- `tests/` : tests automatisés Pytest.

---

## Démarrage rapide

1. Lancer l'ensemble des conteneurs (PostgreSQL, MongoDB, Redis et l'API FastAPI avec ingestion automatique au démarrage) :

```bash
docker compose up --build -d
```

2. Vérifier l'état des services et suivre l'ingestion initiale :

```bash
docker compose ps
docker logs -f queenbee-api
```

3. Accéder à la documentation interactive Swagger :

- `http://127.0.0.1:8000/docs`

Pour les commandes détaillées de test (cache MISS/HIT, anti-injection NoSQL, cohérence météo, rate-limiting, Pub/Sub), consulter `docs/commandes_test_mac.md` (macOS/Linux) ou `docs/commandes_test.md` (Windows/PowerShell).
