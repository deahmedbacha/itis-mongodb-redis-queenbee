# J1-04 - Choix d'architecture de données (QueenBee)

## Tableau de décision

| Concept métier | Volume | Fréquence de lecture | Structure | Relations | Choix BDD | Justification |
|---|---|---|---|---|---|---|
| Utilisateurs | Faible | Elevée (connexion, droits) | Fixe (nom, email, mot de passe, rôle) | Lié aux rôles, sites et coopératives | **PostgreSQL** | Schéma strict, besoin de sécurité et de cohérence sur les comptes et permissions. |
| Sites | Très faible | Moyenne | Fixe (nom, région, coordonnées, coopérative) | 1 site contient plusieurs ruches | **PostgreSQL** | Peu de lignes, données stables et structurées qui bougent rarement. |
| Ruches | Moyen | Elevée | Semi-structurée (tags, capteurs, position GeoJSON, infos qui peuvent évoluer) | Liée à un site et à des capteurs | **MongoDB** | Le format document est pratique pour les tags, la géolocalisation et ajouter de nouveaux champs sans changer toute la table. |
| Mesures (IoT) | Très élevé (en continu) | Moyenne à élevée (graphiques, suivi) | Simple mais peut varier selon les capteurs | Liée à une ruche (`ruche_id`) | **MongoDB** | Gère bien le gros volume d'écritures en continu et les requêtes par plage de dates. |
| Inspections | Moyen | Moyenne | Variable (observations différentes : couvain, varroa, notes, photos) | Liée à une ruche et un apiculteur | **MongoDB** | Chaque inspection n'a pas les mêmes observations, donc un document avec un tableau imbriqué évite plein de jointures. |
| Récoltes | Faible | Faible (bilans, historiques) | Fixe (date, poids en kg, lot, qualité) | Liée aux ruches, sites et coopérative | **PostgreSQL** | Données de suivi / traçabilité avec calculs fiables et relations propres. |
| Alertes | Faible à moyen | Très élevée (temps réel) | Simple (ruche, type d'alerte, niveau, date) | Liée à une ruche | **Redis** | Besoin de réactivité immédiate pour prévenir l'apiculteur et gérer des alertes actives avec expiration (TTL). |

## Résumé rapide pour la défense orale

L'idée c'est de ne pas tout mettre dans la même base juste par habitude. On garde **PostgreSQL** pour tout ce qui est structuré, relationnel et critique sur la cohérence (utilisateurs, sites, récoltes). On met **MongoDB** là où il y a soit beaucoup de volume (mesures IoT), soit des documents qui n'ont pas toujours exactement les mêmes champs (inspections avec leurs observations, ruches avec tags et capteurs). Enfin **Redis** sert surtout pour ce qui demande du temps réel et de la vitesse, comme les alertes actives ou le cache des sessions.
