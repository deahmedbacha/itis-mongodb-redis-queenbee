
const NB_RUCHES = 400;         
const MESURES_PAR_JOUR = 96;   
const NB_JOURS = 3;           
const BATCH_SIZE = 5000;

let seed = 42;
function randomSeeded() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
}

function arrondir1Decimale(val) {
    return Math.round(val * 10) / 10;
}

const countAvant = db.measures.countDocuments();
print("Nombre de mesures avant generation : " + countAvant);

if (countAvant >= 100000) {
    print("La collection contient deja au moins 100 000 mesures. Generation annulee pour eviter les doublons.");
    quit(0);
}

const dateDepart = new Date("2026-12-19T00:00:00Z").getTime();
const PAS_15_MIN = 15 * 60 * 1000;

let batch = [];
let totalInsere = 0;

for (let r = 1; r <= NB_RUCHES; r++) {
    const codeRuche = "RU-" + String(r).padStart(4, "0");
    const poidsBase = 20 + randomSeeded() * 18; 

    for (let j = 0; j < NB_JOURS; j++) {
        for (let m = 0; m < MESURES_PAR_JOUR; m++) {
            const indexMesure = j * MESURES_PAR_JOUR + m;
            const dateMesure = new Date(dateDepart + indexMesure * PAS_15_MIN);

            const temperature = arrondir1Decimale(32 + randomSeeded() * 6);
            const humidite = Math.round(50 + randomSeeded() * 25);
            const poids_kg = arrondir1Decimale(poidsBase + (randomSeeded() - 0.45) * 0.4);

            batch.push({
                ruche_id: codeRuche,
                date: dateMesure,
                temperature: temperature,
                humidite: humidite,
                poids_kg: poids_kg
            });

            if (batch.length >= BATCH_SIZE) {
                db.measures.insertMany(batch, { ordered: false });
                totalInsere += batch.length;
                batch = [];
            }
        }
    }
}

if (batch.length > 0) {
    db.measures.insertMany(batch, { ordered: false });
    totalInsere += batch.length;
}

print("Mesures generees : " + totalInsere);
print("Nombre total dans db.measures apres generation : " + db.measures.countDocuments());
