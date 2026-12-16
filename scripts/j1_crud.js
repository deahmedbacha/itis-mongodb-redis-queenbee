
// 1. Creer 3 ruches 
const resRuches = db.hives.insertMany([
    {
        code: "RU-0401",
        site: "Evry-01",
        espece: "Apis mellifera buckfast",
        actif: true,
        tags: ["urbain", "toit", "soleil"],
        position: { type: "Point", coordinates: [2.444, 48.629] }
    },
    {
        code: "RU-0402",
        site: "Ziguinchor-01",
        espece: "Apis mellifera adansonii",
        actif: true,
        tags: ["verger", "proche-eau", "ombre"],
        position: { type: "Point", coordinates: [-16.271, 12.568] }
    },
    {
        code: "RU-0403",
        site: "Lyon-02",
        espece: "Apis mellifera carnica",
        actif: false,
        tags: ["montagne", "maintenance", "hivernage"],
        position: { type: "Point", coordinates: [4.835, 45.764] }
    }
]);
print("1) 3 ruches creees :");
printjson(resRuches);


// 2a. creer une inspection
const resCreate = db.inspections.insertOne({
    ruche_id: "RU-0401",
    date: new Date(),
    etat: "bon",
    observations: [
        { type: "couvain", etat: "compact" },
        { type: "varroa", niveau: 1 },
        { type: "note", texte: "premiere inspection de la ruche RU-0401" }
    ]
});
const inspectionId = resCreate.insertedId;
print("inspection creee :");
printjson(resCreate);

// 2b. Consulter l'inspection
print("consultation de l'inspection :");
printjson(db.inspections.findOne({ _id: inspectionId }));

// 2c. Modifier l'état de l'inspection
const resUpdate = db.inspections.updateOne(
    { _id: inspectionId },
    { $set: { etat: "surveillance" } }
);
print("etat modifie :");
printjson(resUpdate);
printjson(db.inspections.findOne({ _id: inspectionId }));

// 2d. Supprimer l'inspection 
const resDelete = db.inspections.deleteOne({ _id: inspectionId });
print("inspection supprimee :");
printjson(resDelete);
printjson(db.inspections.findOne({ _id: inspectionId }));
