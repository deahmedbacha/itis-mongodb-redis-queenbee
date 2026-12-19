
## 1. Protocole de test

Après génération du jeu volumineux avec `scripts/generate_measures.js` (400 ruches x 96 mesures/jour x 3 jours = **115 200 mesures** ajoutées aux 10 mesures initiales, soit **115 210 documents** au total), on mesure la requête suivante avec `.explain("executionStats")` :

```javascript
db.measures.find(
  { ruche_id: "RU-0142", date: { $gte: ISODate("2026-12-20T00:00:00Z") } }
).sort({ date: -1 }).explain("executionStats")
```

Puis on crée l'index composé :

```javascript
db.measures.createIndex({ ruche_id: 1, date: -1 })
```

Et on relance exactement la même requête. Le script complet se trouve dans `mongo/index_j1.js`.

## 2. Comparaison avant / après index

| Mesure | Stage (`winningPlan`) | Clés d'index lues | Documents examinés | Documents retournés | Temps (`executionTimeMillis`) |
|---|---|---|---|---|---|
| **Avant index** | `SORT` <- `COLLSCAN` | 0 | 115 210 | 192 | 20 ms |
| **Après index** `{ ruche_id: 1, date: -1 }` | `FETCH` <- `IXSCAN` | 192 | 192 | 192 | 0 ms (< 1 ms) |

## 3. Interprétation

Sans index, MongoDB est obligé de faire un `COLLSCAN` : il lit les **115 210 documents** un par un pour n'en garder que 192, puis il doit faire un tri en mémoire (`SORT`) sur la date.
Avec l'index composé `{ ruche_id: 1, date: -1 }`, il passe en `IXSCAN` : il va directement sur `RU-0142` à partir du 20 décembre et n'examine que les **192 documents utiles** (ratio 1:1 entre examinés et retournés). En plus, comme l'index est déjà trié par `date: -1`, MongoDB n'a même plus besoin de faire l'étape de tri en mémoire.

## 4. Index géospatial `2dsphere` sur `hives.position`

Comme le champ `position` des ruches est déjà au format GeoJSON (`type: "Point"`, `coordinates: [lon, lat]`), on peut poser un index `2dsphere` pour chercher les ruches autour d'un point GPS :

```javascript
db.hives.createIndex({ position: "2dsphere" })

db.hives.find({
  position: {
    $near: {
      $geometry: { type: "Point", coordinates: [-14.95, 12.88] },
      $maxDistance: 5000
    }
  }
})
```

La requête renvoie les ruches `RU-0142` et `RU-0143` triées de la plus proche à la plus éloignée.

## 5. Index texte sur `observations.texte`

Pour chercher un mot-clé dans les notes d'inspection sans utiliser une regex lente sur toute la collection, on crée un index `text` :

```javascript
db.inspections.createIndex({ "observations.texte": "text" })

db.inspections.find(
  { $text: { $search: "frelons" } },
  { score: { $meta: "textScore" }, ruche_id: 1, etat: 1, observations: 1 }
).sort({ score: { $meta: "textScore" } })
```

Cette recherche retrouve directement l'inspection de `RU-0142` qui mentionne la présence de frelons à surveiller.
