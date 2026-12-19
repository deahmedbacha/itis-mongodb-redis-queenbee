from tests.outils import client
from app.donnees import RUCHES


def test_lister_ruches():
    reponse = client.get("/ruches")

    assert reponse.status_code == 200
    assert len(reponse.json()) == len(RUCHES)


def test_filtrer_par_site():
    reponse = client.get("/ruches", params={"id_site": "SN-CASA"})
    assert reponse.status_code == 200
    assert len(reponse.json()) == len([r for r in RUCHES if r.id_site == "SN-CASA"])


def test_filtrer_par_id():
    reponse = client.get("/ruches/SN-CASA-014")
    assert reponse.status_code == 200
    assert reponse.json()["cooperative"] == "Coop. Kassoumay"


def test_ruche_inconnue():
    reponse = client.get("/ruches/SN-CASA-058")
    assert reponse.status_code == 404
    assert reponse.json()["erreur"] == "ruche_introuvable"


def test_creer_ruche_sans_role():
    fiche = {
        "id": "SN-CASA-021",
        "id_site": "SN-CASA",
        "cooperative": "Coop. Kassoumay",
        "latitude_ref": 12.5870,
        "longitude_ref": -16.2810,
        "statut": "active",
        "poids_kg": 12.5,
    }
    reponse = client.post("/ruches", json=fiche)
    assert reponse.status_code == 403


def test_creer_ruche_role_admin_refuse():
    fiche = {
        "id": "SN-CASA-021",
        "id_site": "SN-CASA",
        "cooperative": "Coop. Kassoumay",
        "latitude_ref": 12.5870,
        "longitude_ref": -16.2810,
        "statut": "active",
        "poids_kg": 12.5,
    }
    reponse = client.post("/ruches", json=fiche, headers={"X-Role": "admin"})
    assert reponse.status_code == 403


def test_creer_ruche_role_apiculteur():
    fiche = {
        "id": "SN-CASA-021",
        "id_site": "SN-CASA",
        "cooperative": "Coop. Kassoumay",
        "latitude_ref": 12.5870,
        "longitude_ref": -16.2810,
        "statut": "active",
        "poids_kg": 12.5,
    }
    reponse = client.post("/ruches", json=fiche, headers={"X-Role": "apiculteur"})
    assert reponse.status_code == 201
    assert reponse.json()["statut"] == "active"
    assert client.get("/ruches/SN-CASA-021").status_code == 200


def test_creer_ruche_poids_negatif():
    fiche = {
        "id": "SN-CASA-021",
        "id_site": "SN-CASA",
        "cooperative": "Coop. Kassoumay",
        "latitude_ref": 12.5870,
        "longitude_ref": -16.2810,
        "statut": "active",
        "poids_kg": -12.5,
    }
    reponse = client.post("/ruches", json=fiche, headers={"X-Role": "apiculteur"})
    assert reponse.status_code == 422


def test_suppression_sans_role():
    reponse = client.delete("/ruches/CI-MAN-001")
    assert reponse.status_code == 403


def test_suppression_role_apiculteur():
    reponse = client.delete("/ruches/CI-MAN-001", headers={"X-Role": "apiculteur"})
    assert reponse.status_code == 403


def test_suppression_role_admin_inexistant():
    reponse = client.delete("/ruches/CI-MAN-010", headers={"X-Role": "admin"})
    assert reponse.status_code == 404


def test_suppression_role_admin_existant():
    reponse = client.delete("/ruches/CI-MAN-001", headers={"X-Role": "admin"})
    assert reponse.status_code == 204
