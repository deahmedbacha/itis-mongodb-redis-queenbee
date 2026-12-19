## 1. Inspection avec observations imbriquées

On imbrique les `observations` directement dans le document `inspection` parce qu'elles appartiennent uniquement à cette visite et qu'on les lit quasiment toujours ensemble.

```json
{
  "_id": "ObjectId('...')",
  "ruche_id": "RU-0142",
  "date": "2026-12-16T09:00:00Z",
  "etat": "surveillance",
  "observations": [
    { "type": "couvain", "etat": "irregulier" },
    { "type": "varroa", "niveau": 5, "photos": ["varroa_0142_01.jpg"] },
    { "type": "note", "texte": "Presence de frelons a surveiller" }
  ]
}
```

## 2. Mesures : 1 doc par mesure vs horaire vs journalier

On a trois options :
- **1 document par mesure** : simple à écrire, mais ça fait vite énormément de documents et d'index qui grossissent trop vite.
- **Regroupement horaire** : limite bien la taille mais crée encore 24 documents par jour et par ruche.
- **Regroupement journalier (choix retenu)** : 1 document par ruche et par jour (bucket pattern). Si le capteur envoie une mesure toutes les 15 minutes, ça fait **96 mesures max par jour**, donc la taille du document reste bornée (quelques Ko, très loin de la limite de 16 Mo de MongoDB). En plus ça permet de pré-calculer des stats du jour (`moy_temp`, `poids_fin`, etc.) pour afficher les courbes rapidement.

Exemple de document `measures_daily` :

```json
{
  "_id": "ObjectId('...')",
  "ruche_id": "RU-0142",
  "jour": "2026-12-16",
  "nb_mesures": 3,
  "resume": {
    "temp_min": 34.5,
    "temp_max": 36.2,
    "poids_moy_kg": 28.6
  },
  "releves": [
    { "heure": "08:00", "temperature": 34.5, "humidite": 65, "poids_kg": 28.4 },
    { "heure": "09:00", "temperature": 35.1, "humidite": 63, "poids_kg": 28.6 },
    { "heure": "10:00", "temperature": 36.2, "humidite": 61, "poids_kg": 28.8 }
  ]
}
```

## 3. Lien ruche <-> site : imbriquer ou référencer

On choisit de **référencer** le site depuis la ruche (`site_id`), avec éventuellement le `site_nom` recopié si on veut l'afficher sans refaire une requête.
Si on imbriquait tout l'objet site dans chaque ruche, il faudrait mettre à jour toutes les ruches du site dès qu'on change une info du site (responsable, adresse, coopérative). Avec une référence on évite la duplication inutile.

Exemple de document `hives` :

```json
{
  "_id": "ObjectId('...')",
  "code": "RU-0142",
  "site_id": "SITE-KOLDA-03",
  "site_nom": "Kolda-03",
  "espece": "Apis mellifera",
  "actif": true,
  "tags": ["colline", "ombre"],
  "position": { "type": "Point", "coordinates": [-14.95, 12.88] }
}
```

## 4. Schéma et comparaison avec le relationnel

| Côté MongoDB (documentaire) | Equivalent relationnel (SQL) |
| --- | --- |
| ![Schéma MongoDB](../../Screenshots/schema_mongodb.png) | ![Schéma relationnel](../../Screenshots/schema_relationnel.png) |

## Justification

En relationnel, une simple inspection avec ses observations, ses photos et les tags de la ruche oblige à découper les données sur 4 ou 5 tables et à faire plusieurs jointures (`JOIN`) à chaque lecture. En plus la table `observations` aurait plein de colonnes vides (`NULL`) vu qu'une note n'a pas de `niveau` et qu'un relevé varroa n'a pas le même format qu'un couvain. Avec MongoDB on garde les données liées ensemble dans le même document pour les inspections et les mesures journalières, ce qui simplifie les lectures, tout en gardant des références classiques entre `hives` et `sites` pour ne pas dupliquer les infos qui changent peu.
