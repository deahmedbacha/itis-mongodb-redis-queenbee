from tests.outils import client


def test_api_vivante():
    reponse = client.get("/")

    assert reponse.status_code == 200
    assert reponse.json() == {"statut": "API Marche bien"}
