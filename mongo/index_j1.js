
function extraireStages(plan) {
    if (!plan) return "UNKNOWN";
    const p = plan.queryPlan ? plan.queryPlan : plan;
    if (p.inputStage) {
        return p.stage + " <- " + extraireStages(p.inputStage);
    }
    return p.stage;
}

function afficherResumeExplain(label, exp) {
    const stats = exp.executionStats;
    const stages = extraireStages(exp.queryPlanner.winningPlan);

    print("\n--- " + label + " ---");
    print("Stage                : " + stages);
    print("Documents examines   : " + stats.totalDocsExamined);
    print("Cles d'index lues    : " + stats.totalKeysExamined);
    print("Documents retournes  : " + stats.nReturned);
    print("Temps (ms)           : " + stats.executionTimeMillis);
}

const dateFiltre = new Date("2026-12-20T00:00:00Z");

try {
    db.measures.dropIndex({ ruche_id: 1, date: -1 });
} catch (e) {
}

const explainAvant = db.measures.find(
    { ruche_id: "RU-0142", date: { $gte: dateFiltre } }
).sort({ date: -1 }).explain("executionStats");

afficherResumeExplain("AVANT INDEX (COLLSCAN)", explainAvant);

print("\nCreation de l'index { ruche_id: 1, date: -1 }...");
printjson(db.measures.createIndex({ ruche_id: 1, date: -1 }));

const explainApres = db.measures.find(
    { ruche_id: "RU-0142", date: { $gte: dateFiltre } }
).sort({ date: -1 }).explain("executionStats");

afficherResumeExplain("APRES INDEX (IXSCAN)", explainApres);

print("\n=== Index 2dsphere sur hives.position et recherche $near ===");
printjson(db.hives.createIndex({ position: "2dsphere" }));

const ruchesProches = db.hives.find({
    position: {
        $near: {
            $geometry: {
                type: "Point",
                coordinates: [-14.95, 12.88]
            },
            $maxDistance: 5000
        }
    }
}).toArray();
printjson(ruchesProches);

print("\n=== Index texte sur observations.texte et recherche $text ===");
printjson(db.inspections.createIndex({ "observations.texte": "text" }));

const inspectionsFrelon = db.inspections.find(
    { $text: { $search: "frelons" } },
    { score: { $meta: "textScore" }, ruche_id: 1, etat: 1, observations: 1 }
).sort({ score: { $meta: "textScore" } }).toArray();
printjson(inspectionsFrelon);
