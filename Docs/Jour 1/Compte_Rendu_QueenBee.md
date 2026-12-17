# QueenBee - Captures d'écran (MongoDB & Redis)

## Partie 1 - Environnement Docker, Importation et Accès

| 1. Docker Version | 2. Démarrage des services |
| --- | --- |
| Vérification des versions installées de Docker (`29.8.1`) et Docker Compose (`v5.5.1`). | Lancement en arrière-plan (`docker compose up -d`) de `queenbee-mongodb` et `queenbee-redis`. |
| ![Docker Version](../../Screenshots/Docker_version.png) | ![Démarrage des services](../../Screenshots/demarage_service.png) |

| 3. Vérification des conteneurs | 4. Script d'importation déjà exécuté |
| --- | --- |
| Contrôle via `docker compose ps` confirmant l'état `Up` et les ports `27017` et `6379`. | Exécution de `./scripts/import_data.sh` montrant la protection anti-doublons (20 documents déjà présents). |
| ![Vérification des conteneurs](../../Screenshots/verification_conteneur.png) | ![Script déjà exécuté](../../Screenshots/script_deja_marche.png) |

| 5. Vérification des données | 6. Exploration MongoDB |
| --- | --- |
| Exécution de `scripts/verify_data.js` validant la volumétrie (5 `hives`, 5 `inspections`, 10 `measures`) et les dates BSON. | Comptage des documents (`countDocuments`) et affichage des ruches (`db.hives.find().pretty()`). |
| ![Vérification des données](../../Screenshots/Verification_donnees.png) | ![Exploration MongoDB](../../Screenshots/1.png) |

### 7. Test Redis

Connexion à `redis-cli` et commandes de base : `PING`/`PONG`, `SET`, `GET` et `DEL`.

![Test Redis](../../Screenshots/2.png)

## Partie 2 - Opérations CRUD et Requêtes MongoDB

| 8. Création d'une inspection | 9. Lecture d'une inspection |
| --- | --- |
| Insertion d'une inspection pour `RU-0142` (`etat: "bon"`) avec `insertOne()`. | Recherche de l'inspection pour `RU-0142` via `db.inspections.find()`. |
| ![Création inspection](../../Screenshots/Creation_inspection.png) | ![Lecture inspection](../../Screenshots/Read_inspection.png) |

| 10. Mise à jour d'une inspection | 11. Suppression d'une inspection |
| --- | --- |
| Modification de l'état vers `"faible"` avec `updateOne()` et `$set`. | Suppression du document d'inspection de `RU-0142` via `deleteOne()`. |
| ![Mise à jour inspection](../../Screenshots/Update_Inspection.png) | ![Suppression inspection](../../Screenshots/Suppression_inspection.png) |

| 12. Mise à jour multi-opérateurs | 13. Comparaison (`$gte`, `$lt`) |
| --- | --- |
| Mise à jour sur `hives` combinant `$set`, `$inc`, `$push`, `$unset` et `$currentDate`. | Filtrage des mesures avec `poids_kg` entre `30` (inclus) et `60` (exclu). |
| ![Mise à jour opérateurs](../../Screenshots/Update_operateurs.png) | ![Comparaison gte lt](../../Screenshots/Comparaison_gte_lt.png) |

| 14. Appartenance (`$in`) | 15. Opérateur logique (`$or`) |
| --- | --- |
| Sélection des ruches sur les sites `"Kolda-03"` ou `"Kolda-04"` avec `$in`. | Recherche d'inspections avec `etat: "faible"` ou `observations.niveau > 3`. |
| ![Appartenance](../../Screenshots/appartenance.png) | ![Opérateur logique](../../Screenshots/logique.png) |

| 16. Présence d'un champ (`$exists`) | 17. Tri et pagination (`sort`, `skip`, `limit`) |
| --- | --- |
| Recherche des ruches sans champ `reine` via `{ reine: { $exists: false } }`. | Filtrage sur `observations.type: "varroa"` avec projection, tri décroissant par date, `skip(10)` et `limit(10)`. |
| ![Présence d'un champ](../../Screenshots/presence.png) | ![Sort et limit](../../Screenshots/Sort_limit.png) |

### 18. Valeur nulle (`null`)

Filtrage des ruches avec `{ reine: null }` (documents où le champ est nul ou absent).

![Valeur nulle](../../Screenshots/null.png)

## Partie 3 - Prise en main CRUD (`scripts/j1_crud.js`)

| 19. Script CRUD - Partie 1 | 20. Script CRUD - Partie 2 |
| --- | --- |
| Création des 3 ruches, puis création et lecture de l'inspection. | Modification de l'état (`surveillance`) et suppression (`deleteOne`). |
| ![CRUD Partie 1](../../Screenshots/crud_Part1.png) | ![CRUD Partie 2](../../Screenshots/crud_Part2.png) |

## Partie 4 - Requêtes MongoDB (`mongo/requetes_j1.js`)

| 21. Requêtes - Partie 1 | 22. Requêtes - Partie 2 |
| --- | --- |
| Comparaison (`$gte`, `$lt`) sur `poids_kg`. | Suite comparaison et appartenance (`$in`) sur `site`. |
| ![Requêtes Partie 1](../../Screenshots/requete_part1.png) | ![Requêtes Partie 2](../../Screenshots/requete_part2.png) |

| 23. Requêtes - Partie 3 | 24. Requêtes - Partie 4 |
| --- | --- |
| Suite `$in` et opérateur logique (`$or`) sur `etat`. | Tableau imbriqué (`$elemMatch`) sur `observations`. |
| ![Requêtes Partie 3](../../Screenshots/requete_part3.png) | ![Requêtes Partie 4](../../Screenshots/requete_part4.png) |

| 25. Requêtes - Partie 5 | 26. Requêtes - Partie 6 |
| --- | --- |
| Projection + `sort` + `limit` et filtre `{ reine: null }`. | Comparaison avec `$exists: false` et `$exists: true, $eq: null`. |
| ![Requêtes Partie 5](../../Screenshots/requete_part5.png) | ![Requêtes Partie 6](../../Screenshots/requete_part6.png) |

## Partie 5 - Jeu de test volumineux (`scripts/generate_measures.js`)

### 27. Génération de 115 200 mesures

Exécution de `scripts/generate_measures.js` : passage de `10` à `115 210` documents dans `db.measures`.

![Génération de 115 200 mesures](../../Screenshots/generate_measures.png)

## Partie 6 - Index mesurés (`mongo/index_j1.js`)

| 28. Comparaison avant / après index | 29. Index `2dsphere` et `text` |
| --- | --- |
| `explain("executionStats")` : passage de `COLLSCAN` (115 210 docs, 20 ms) à `IXSCAN` (192 docs, 0 ms). | Création et test de `position_2dsphere` (`$near`) et `observations.texte_text` (`$text`). |
| ![Index avant après](../../Screenshots/index_part1.png) | ![Index 2dsphere et texte](../../Screenshots/index_part2.png) |
