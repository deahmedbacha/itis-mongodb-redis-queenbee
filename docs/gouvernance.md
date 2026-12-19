# Fiche de Gouvernance des Données — Projet QueenBee

**Références :** `J1-08` · `J2-09` · `J3-09`  
**Projet :** API & Data Pipeline QueenBee (suivi apicole connecté — Sénégal, Côte d'Ivoire, Cameroun)  
**Architecture :** Polyglotte (**PostgreSQL 16**, **MongoDB 7**, **Redis 7**) exposée via **FastAPI**  
**Équipe :** Firas AYADI, Djamel Edinne Bacha, ENBRAHIM Yaya, Mohamed Mohamedhen  

---

## 1. Finalité, périmètre et principes directeurs

Le pipeline **QueenBee** collecte, valide, stocke et restitue les données d'exploitation d'un parc apicole connecté (400 ruches réparties sur 8 sites dans 3 pays). La gouvernance des données vise quatre objectifs :

1. **Intégrité et qualité** : aucune donnée mal formée, dupliquée, injectée ou physiquement incohérente n'entre dans les collections de production.
2. **Confidentialité et sécurité** : protection des données sensibles (positions GPS exactes des ruches, comptes utilisateurs, secrets d'infrastructure) selon le principe du moindre privilège.
3. **Traçabilité complète** : chaque document d'inspection porte son auteur, son origine, sa version et ses horodatages ; chaque document refusé est journalisé avec son motif dans `rejets`.
4. **Maîtrise du cycle de vie** : séparation claire entre données durables (PostgreSQL, MongoDB) et données éphémères reconstructibles avec expiration systématique (Redis).

---

## 2. Origine et lignage des données (Data Lineage)

| Dataset source (`Data/`) | Volumétrie | Origine / Source | Finalité métier | Pipeline & stockage cible |
|---|---|---|---|---|
| `Data/hives.json` | 400 ruches · 8 sites · 3 pays | Données synthétiques générées par IA (Codex) à partir d'un jeu Kaggle (site en Turquie), adaptées aux 8 sites QueenBee (Sénégal, Côte d'Ivoire, Cameroun) | Recenser et géolocaliser le parc apicole | NDJSON → contrôles anti-`$` / Pydantic / anti-doublon → **PostgreSQL** (`sites`, `ruches`) + **MongoDB** (`hives`, index `2dsphere`) + **Redis** (`Set site:<site>:ruches`) |
| `Data/inspections.json` | 400 inspections (dont 39 critiques) | Même origine synthétique adaptée au modèle terrain QueenBee | Assurer le suivi sanitaire (couvain, varroa, notes) et déclencher des alertes critiques | NDJSON → anti-`$` / Pydantic / intégrité `ruche_id` / upsert idempotent (`$setOnInsert`) → **MongoDB** (`inspections`, index `(date, _id)` et `TEXT`) + **Redis** (`Hash`, `ZSet`, `List`, `Pub/Sub`) |
| `Data/measures.json` | 115 200 mesures IoT (~1 % d'anomalies, soit 1 154 rejets) | Même origine synthétique + injection contrôlée d'anomalies (~1 %) pour tester le contrôle qualité | Suivre température, humidité et poids des ruches dans le temps | NDJSON par lots de 2 000 → anti-`$` / Pydantic / intégrité `ruche_id` / cohérence météo pays & saison / index unique `(ruche_id, date)` → **MongoDB** (`measures` : 114 046 valides, `rejets` : 1 154) + **Redis** (`String` dernière mesure, `Hash`, `ZSet`) |

> **Note sur les limites du jeu de données :** les fichiers de `Data/` sont des données synthétiques à usage pédagogique. Ils reproduisent la volumétrie et les anomalies réalistes d'un parc IoT, mais ne proviennent pas de capteurs apicoles réels déployés en Afrique de l'Ouest.

---

## 3. Cartographie et classification par sensibilité

### Niveaux de sensibilité retenus

| Niveau | Définition | Exemples QueenBee |
|---|---|---|
| **Public / Faible** | Donnée technique ou générique sans risque d'exploitation malveillante | Espèce d'abeille (`Apis mellifera`), climat d'une région, type géométrique GeoJSON, tags généraux |
| **Interne** | Donnée d'exploitation réservée à l'équipe et aux apiculteurs de la coopérative | Codes ruches (`QB-0001`), mesures IoT (`temperature`, `humidite`, `poids_kg`), observations sanitaires, récoltes, journal des rejets |
| **Confidentiel** | Donnée sensible exposant à un risque physique (vol/dégradation) ou réglementaire (RGPD / sécurité) | **Coordonnées GPS exactes** des ruches (`latitude`, `longitude`, `position.coordinates`), **emails utilisateurs**, **identifiants de session** (`session:<sid>`), compteurs d'échecs/IP (`echecs:*`, `debit:*`), mots de passe et variables `.env` |

### Inventaire complet par base de données

#### PostgreSQL 16 (Référentiel relationnel ACID)

| Table | Champs clés | Sensibilité max | Responsable écriture |
|---|---|---|---|
| `sites` | `id`, `nom`, `pays`, `climat` | Interne | Admin |
| `ruches` | `id`, `id_site` (FK), `espece`, `actif`, `latitude`, `longitude`, `tags` | **Confidentiel** (GPS) | Admin / Ingestion |
| `users` | `id`, `nom`, `email` (unique), `role`, `id_site` (FK) | **Confidentiel** (PII) | Admin |
| `recoltes` | `id`, `id_ruche` (FK), `date_recolte`, `quantite_kg`, `notes` | Interne | Apiculteur / Coordinateur |

#### MongoDB 7 (Documents BSON & fort volume)

| Collection | Index en place | Sensibilité max | Rôle |
|---|---|---|---|
| `hives` | `position` (`2dsphere`) | **Confidentiel** (GPS GeoJSON) | Miroir géospatial des ruches pour requêtes `$near` |
| `inspections` | `(date: -1, _id: -1)` ; `observations.texte` (`text`) | Interne | Visites terrain, observations imbriquées, traçabilité & versioning |
| `measures` | `(ruche_id: 1, date: -1)` **unique** | Interne | Relevés IoT validés (114 046 documents) |
| `rejets` | Tri chronologique sur `date_rejet` | Interne | Journal d'audit des documents refusés (anomalies, doublons, tentatives `$`) |

#### Redis 7 (Temps réel, cache & sécurité — reconstructible)

| Clé / Canal | Structure | TTL | Sensibilité | Rôle |
|---|---|---|---|---|
| `synthese:<site>` | String (JSON) | `300 s` | Interne | Cache-Aside du rapport de synthèse par site (invalidé sur nouvelle inspection) |
| `mesure:derniere:<ruche_id>` | String (JSON) | `86400 s` (24 h) | Interne | Cache de la dernière mesure valide d'une ruche |
| `ruche:<ruche_id>` | Hash | Persistant (écrasé à chaque mesure/inspection) | Interne | Dernier état connu (`site`, `temperature`, `humidite`, `poids`, `etat`) |
| `site:<site>:ruches` | Set | Persistant (reconstructible) | Interne | Liste sans doublon des ruches rattachées à un site |
| `risque` / `risque:<site>` | Sorted Set | Persistant (reconstructible) | Interne | Classement des ruches par score de risque (`0..100`, `90` si inspection critique) |
| `alertes:historique` | List (bornée à 100) | `86400 s` (24 h) | Interne | Historique glissant des 100 dernières alertes publiées |
| `file:envois` | List (FIFO) | Sans TTL (dédoublonnée via `LPOS`) | Interne | File d'attente des alertes à notifier |
| `alerte:<ruche_id>:<type>` | String | `86400 s` (24 h) | Interne | Message associé à un identifiant d'alerte en file |
| `alertes:<site>` | Pub/Sub | Temps réel (non persistant) | Interne | Diffusion immédiate des alertes critiques aux abonnés connectés |
| `session:<sid>` | String | `1800 s` (30 min) | **Confidentiel** | Session authentifiée aléatoire (`token_urlsafe(24)`), révocable via `/auth/logout` |
| `echecs:<email>` | String (compteur Lua) | `60 s` | **Confidentiel** | Blocage après 5 échecs de connexion (`HTTP 429`) |
| `debit:<ip>:<YYYYMMDDHHMM>` | String (compteur Lua) | `60 s` | **Confidentiel** | Limitation de débit à 60 requêtes/minute par IP (`HTTP 429`) |

---

## 4. Règles de qualité et contrôle à l'ingestion

Toute donnée entrante passe par la passerelle FastAPI (`POST /ingestion`, `POST /inspections`, `POST /measures`) qui applique cinq barrières successives :

1. **Protection anti-injection NoSQL (`contient_operateur_mongo`)** : parcours récursif des dictionnaires et listes JSON pour rejeter toute clé commençant par `$` (ex. `{"$ne": null}`).
2. **Validation de schéma (Pydantic)** : contrôle strict des types, longueurs minimales et valeurs autorisées (`etat` contraint par regex `^(saine|a_surveiller|critique|bon|faible)$`).
3. **Intégrité référentielle inter-bases** : vérification systématique que `ruche_id` existe dans PostgreSQL (`ruches`) via un cache mémoire invalidé lors des ajouts.
4. **Cohérence physique et climatique (`app/services/coherence.py`)** :
   - Poids : `0 < poids_kg <= 150 kg`
   - Humidité physique : `0 <= humidite <= 100 %`
   - Bornes météo par pays et saison :
     - **Sénégal — saison sèche (nov. → mai)** : température `[15, 44] °C`, humidité `[15, 90] %`
     - **Sénégal — hivernage (juin → oct.)** : température `[20, 45] °C`, humidité `[35, 100] %`
     - **Côte d'Ivoire / Cameroun (tropical humide)** : température `[16, 44] °C`, humidité `[20, 100] %`
5. **Anti-doublon et idempotence** :
   - `measures` : dédoublonnage dans le lot + index unique MongoDB `{ ruche_id: 1, date: -1 }`.
   - `inspections` : identifiant client/UUID + `update_one(..., {"$setOnInsert": ...}, upsert=True)` ; gestion des modifications concurrentes par verrouillage optimiste sur `version` (`HTTP 409 Conflict` en cas de version obsolète).

### Journalisation des rejets (`db.rejets`)

Tout document refusé est conservé dans MongoDB (`rejets`) et consultable via `GET /ingestion/rejets` et `GET /ingestion/rejets/all` :

```json
{
  "collection": "measures",
  "motif": "Température incohérente pour Sénégal (mois 1) : -2.0 °C hors [15.0, 44.0] °C",
  "document": {
    "ruche_id": "QB-0001",
    "date": "2026-01-15T12:00:00Z",
    "temperature": -2.0,
    "humidite": 50.0,
    "poids_kg": 32.0
  },
  "date_rejet": "2026-12-19T21:15:00Z"
}
```

---

## 5. Traçabilité des documents

Les documents d'inspections intègrent nativement des métadonnées d'audit et de concurrence (`auteur`, `origine`, `cree_le`, `modifie_le`, `version`) :

```json
{
  "_id": "7f3c9d10-4b2a-4f1e-9d1a-0c8e2d1a9b44",
  "ruche_id": "QB-0001",
  "date": "2026-12-20T14:00:00Z",
  "etat": "critique",
  "observations": {
    "texte": "Présence de frelons asiatiques"
  },
  "version": 1,
  "auteur": "moussa@queenbee.org",
  "origine": "api",
  "cree_le": "2026-12-20T14:00:02Z",
  "modifie_le": "2026-12-20T14:00:02Z"
}
```

Les mesures IoT conservent également leur provenance via le champ `origine` (ex. `"capteur_iot"`).

---

## 6. Contrôle d'accès et sécurité

### Matrice des droits (cible métier)

| Rôle | Sites & Ruches (GPS) | Inspections | Mesures IoT | Récoltes | Utilisateurs | Rejets & Monitoring |
|---|---|---|---|---|---|---|
| **Administrateur (`admin`)** | Lecture / Écriture | Lecture / Écriture | Lecture | Lecture / Écriture | Lecture / Écriture | Lecture |
| **Coordinateur (`coordinateur`)** | Lecture (sites rattachés) | Lecture / Écriture | Lecture | Lecture / Écriture | Lecture (équipe) | Lecture |
| **Apiculteur (`apiculteur`)** | Lecture (ruches du site) | Lecture / Écriture | Lecture | Écriture (ses ruches) | Aucun | Aucun |
| **Capteur IoT (`capteur_iot`)** | Aucun | Aucun | Écriture (`POST`) uniquement | Aucun | Aucun | Aucun |
| **Lecteur / Analytique** | Lecture (GPS masqué/arrondi) | Lecture | Lecture (agrégée) | Lecture | Aucun | Lecture |

### Mesures techniques en place

- **Exposition réseau restreinte** : tous les ports Docker sont liés à `127.0.0.1` uniquement (`5433`, `27018`, `6380`, `8000`) ; aucune exposition publique par défaut.
- **Authentification Redis** : `--requirepass` obligatoire ; aucun mot de passe en dur dans Git (`.env` listé dans `.gitignore`, modèle générique dans `.env.example`).
- **Protection anti-force brute et anti-abus** :
  - Blocage après 5 échecs de connexion (`POST /auth/login` → `HTTP 429` pendant 60 s) via script Lua atomique (`INCR` + `EXPIRE`), remis à zéro en cas de succès.
  - Limitation de débit à 60 requêtes/minute par IP (`GET /auth/debit` → `HTTP 429`).
- **Sessions temporaires révocables** : jeton aléatoire stocké 1 800 s dans Redis et révocable immédiatement via `POST /auth/logout`.
- **Surface Swagger réduite** : les routes d'écriture sensibles utilisent `include_in_schema=False` afin de limiter l'exposition dans la documentation publique `/docs`.

---

## 7. Cycle de vie, rétention et sauvegarde

| Base | Persistance | Politique de rétention recommandée | Sauvegarde / Restauration |
|---|---|---|---|
| **PostgreSQL** | Volume Docker `postgres_data` | Conservation longue durée (référentiel + traçabilité des récoltes) ; anonymisation/suppression des comptes inactifs (RGPD) | `pg_dump` quotidien + restauration vérifiée sur base de test |
| **MongoDB** | Volume Docker `mongo_data` | `inspections` : conservation pluriannuelle ; `measures` : détail 12 mois puis agrégation journalière / archivage froid ; `rejets` : purge après 90 jours d'analyse | `mongodump --db queenbee` / `mongorestore` avec vérification des comptages par collection ; en production : Replica Set avec `w: "majority"` |
| **Redis** | Volatile en RAM (pas de volume requis) | Expiration systématique par TTL (`60 s`, `300 s`, `1800 s`, `24 h`) | Aucune sauvegarde critique requise : toutes les structures de cache et de classement sont **reconstructibles** depuis PostgreSQL et MongoDB |

---

## 8. Conformité RGPD et limites identifiées

### Points d'attention RGPD & confidentialité

- **Minimisation** : seuls les champs strictement nécessaires sont stockés dans `users` (`nom`, `email`, `role`, `id_site`).
- **Protection des coordonnées GPS** : les emplacements précis de ruches sont classés **Confidentiel** pour prévenir le vol de colonies ; en exposition externe, arrondir les coordonnées au niveau du site.
- **Droit à l'effacement** : la séparation PostgreSQL (`users`) / MongoDB (`inspections.auteur`) permet de supprimer un utilisateur et d'anonymiser son identifiant dans les historiques si nécessaire.

### Limites actuelles et plan de durcissement pour la production

1. **Mots de passe utilisateurs** : le mot de passe de démonstration (`"queenbee"` dans `app/routeurs/securite.py`) doit être remplacé par un hachage fort (`Argon2` ou `bcrypt`) stocké dans `users`.
2. **ACL Redis & réseau interne** : remplacer l'utilisateur `default` par un utilisateur ACL restreint aux préfixes de clés et commandes nécessaires, et supprimer l'exposition du port Redis côté hôte en production.
3. **Validation JSON Schema côté MongoDB (`collMod`)** : doubler la validation Pydantic par un schéma JSON natif sur `measures` et `inspections` pour protéger la base même en cas d'écriture directe hors API.
4. **Protection anti-avalanche de cache & durabilité des alertes** : ajouter une gigue aléatoire sur le TTL de `synthese:<site>` (ou un verrou distribué avec identifiant de propriétaire) et migrer les alertes critiques de `Pub/Sub` (non durable) vers **Redis Streams** si une garantie de livraison aux abonnés déconnectés est requise.
5. **Authentification JWT avec révocation par `jti`** : associer les sessions Redis à des jetons signés et maintenir une liste de révocation indexée par `jti` expirant au plus tard avec le jeton.
