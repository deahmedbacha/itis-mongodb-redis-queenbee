from tests.outils import client
from app.donnees import SITES


def test_lister_sites():
    reponse = client.get("/sites")
    assert reponse.status_code == 200
    assert len(reponse.json()) == len(SITES)


def test_site_inconnu():
    reponse = client.get("/sites/INCONNU")
    assert reponse.status_code == 404
    assert reponse.json()["erreur"] == "site_inconnu"


def test_creer_site_sans_role():
    fiche = {"id": "SN-DAK", "nom": "Dakar", "pays": "Sénégal", "climat": "soudano-sahélien"}
    reponse = client.post("/sites", json=fiche)
    assert reponse.status_code == 403


def test_creer_site_role_apiculteur_refuse():
    fiche = {"id": "SN-DAK", "nom": "Dakar", "pays": "Sénégal", "climat": "soudano-sahélien"}
    reponse = client.post("/sites", json=fiche, headers={"X-Role": "apiculteur"})
    assert reponse.status_code == 403


def test_creer_site_role_admin():
    fiche = {"id": "SN-DAK", "nom": "Dakar", "pays": "Sénégal", "climat": "soudano-sahélien"}
    reponse = client.post("/sites", json=fiche, headers={"X-Role": "admin"})
    assert reponse.status_code == 201
    assert reponse.json()["nom"] == "Dakar"


def test_supprimer_site_role_apiculteur_refuse():
    reponse = client.delete("/sites/SN-CASA", headers={"X-Role": "apiculteur"})
    assert reponse.status_code == 403


def test_supprimer_site_inexistant_admin():
    reponse = client.delete("/sites/INCONNU", headers={"X-Role": "admin"})
    assert reponse.status_code == 404
    assert reponse.json()["erreur"] == "site_inconnu"


def test_supprimer_site_existant_admin():
    reponse = client.delete("/sites/SN-CASA", headers={"X-Role": "admin"})
    assert reponse.status_code == 204
