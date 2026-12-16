






print("\n=== 1. Comparaison ($gte, $lt) : mesures avec 28 <= poids_kg < 32 ===");
printjson(
    db.measures.find({
        poids_kg: { $gte: 28, $lt: 32 }
    }).toArray()
);

print("\n=== 2a. Appartenance ($in) : ruches sur Kolda-03 ou Dakar-01 ===");
printjson(
    db.hives.find({
        site: { $in: ["Kolda-03", "Dakar-01"] }
    }).toArray()
);

print("\n=== 2b. Operateur logique ($or) : inspections critique ou surveillance ===");
printjson(
    db.inspections.find({
        $or: [
            { etat: "critique" },
            { etat: "surveillance" }
        ]
    }).toArray()
);

print("\n=== 3. Tableau imbrique ($elemMatch) : observations varroa avec niveau >= 5 ===");
printjson(
    db.inspections.find({
        observations: {
            $elemMatch: {
                type: "varroa",
                niveau: { $gte: 5 }
            }
        }
    }).toArray()
);



// ============================================================
// 4. PROJECTION AVEC TRI ET LIMITE (find + projection + sort + limit)
// Sélectionne les 3 mesures les plus chaudes (temperature >= 35),
// triées par température décroissante, en n'affichant que les champs utiles
// (et en masquant _id).
// ============================================================
print("\n=== 4. Projection + sort + limit : top 3 des temperatures >= 35 ===");
printjson(
    db.measures.find(
        { temperature: { $gte: 35 } },
        { ruche_id: 1, date: 1, temperature: 1, poids_kg: 1, _id: 0 }
    )
    .sort({ temperature: -1 })
    .limit(3)
    .toArray()
);




print("\n=== 5a. { reine: null } (champ null OU absent) ===");
printjson(
    db.hives.find(
        { reine: null },
        { code: 1, reine: 1, _id: 0 }
    ).toArray()
);

print("\n=== 5b. { reine: { $exists: false } } (champ strictement absent) ===");
printjson(
    db.hives.find(
        { reine: { $exists: false } },
        { code: 1, _id: 0 }
    ).toArray()
);

print("\n=== 5c. { reine: { $exists: true, $eq: null } } (champ present ET egal a null) ===");
printjson(
    db.hives.find(
        { reine: { $exists: true, $eq: null } },
        { code: 1, reine: 1, _id: 0 }
    ).toArray()
);
