## Niveaux de sensibilité utilisés

- **Public / Faible** : donnée technique ou générale sans risque particulier.
- **Interne** : donnée d'exploitation réservée à l'équipe / aux apiculteurs de la coopérative.
- **Confidentiel** : donnée sensible (par exemple la position GPS exacte d'une ruche, pour éviter le vol ou la dégradation sur le terrain).

---

## 1. Collection `hives` (Ruches)

| Champ | Type BSON | Description | Exemple | Niveau de sensibilité |
|---|---|---|---|---|
| `_id` | `ObjectId` | Identifiant technique généré par MongoDB | `ObjectId("6b22536db56714761a964db0")` | Interne |
| `code` | `String` | Code métier unique de la ruche | `"RU-0142"` | Interne |
| `site` | `String` | Code / nom du site où est posée la ruche | `"Kolda-03"` | Interne |
| `espece` | `String` | Espèce ou sous-espèce d'abeilles de la colonie | `"Apis mellifera"` | Public / Faible |
| `actif` | `Boolean` | Indique si la ruche est actuellement en service | `true` | Interne |
| `tags` | `Array<String>` | Mots-clés décrivant l'environnement ou le statut | `["colline", "ombre"]` | Public / Faible |
| `position` | `Object` (GeoJSON) | Localisation géographique au format GeoJSON Point | `{ "type": "Point", "coordinates": [-14.95, 12.88] }` | Confidentiel |
| `position.type` | `String` | Type géométrique GeoJSON | `"Point"` | Public / Faible |
| `position.coordinates` | `Array<Double>` | Coordonnées GPS `[longitude, latitude]` | `[-14.95, 12.88]` | Confidentiel |

---

## 2. Collection `inspections` (Inspections terrain)

| Champ | Type BSON | Description | Exemple | Niveau de sensibilité |
|---|---|---|---|---|
| `_id` | `ObjectId` | Identifiant unique de l'inspection | `ObjectId("6b22536dd1e11d6d56c0496e")` | Interne |
| `ruche_id` | `String` | Code de la ruche inspectée (référence vers `hives.code`) | `"RU-0143"` | Interne |
| `date` | `Date` | Date et heure de la visite (convertie en BSON Date) | `ISODate("2026-12-16T10:30:00Z")` | Interne |
| `etat` | `String` | Etat global constaté (`bon`, `surveillance`, `critique`, `faible`) | `"surveillance"` | Interne |
| `observations` | `Array<Object>` | Liste des observations relevées pendant la visite | `[ { "type": "couvain", "etat": "compact" } ]` | Interne |
| `observations[].type` | `String` | Catégorie d'observation (`couvain`, `varroa`, `note`) | `"varroa"` | Public / Faible |
| `observations[].etat` | `String` | Etat du couvain (présent si `type = "couvain"`) | `"irregulier"` | Interne |
| `observations[].niveau` | `Int` / `Double` | Niveau d'infestation mesuré (présent si `type = "varroa"`) | `5` | Interne |
| `observations[].photos` | `Array<String>` | Noms des photos prises lors du contrôle (optionnel) | `["varroa_0143_01.jpg"]` | Interne |
| `observations[].texte` | `String` | Commentaire libre de l'apiculteur (présent si `type = "note"`) | `"Intervention necessaire"` | Interne |

---

## 3. Collection `measures` (Mesures des capteurs IoT)

| Champ | Type BSON | Description | Exemple | Niveau de sensibilité |
|---|---|---|---|---|
| `_id` | `ObjectId` | Identifiant technique du relevé capteur | `ObjectId("6b22536d989ca089317773d8")` | Interne |
| `ruche_id` | `String` | Code de la ruche associée à la mesure | `"RU-0201"` | Interne |
| `date` | `Date` | Horodatage de la mesure en BSON Date | `ISODate("2026-12-17T08:00:00Z")` | Interne |
| `temperature` | `Double` | Température interne de la ruche en degrés Celsius | `35.4` | Interne |
| `humidite` | `Int` / `Double` | Taux d'humidité interne en pourcentage (%) | `62` | Interne |
| `poids_kg` | `Double` | Poids total mesuré de la ruche en kilogrammes | `31.7` | Interne |
