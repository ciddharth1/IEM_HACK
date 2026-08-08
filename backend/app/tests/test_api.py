import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.database import engine, init_db
from app.seed import seed_demo_data

@pytest_asyncio.fixture(scope="session", autouse=True)
async def cleanup_database():
    # Explicitly initialize and seed database for testing
    await init_db()
    await seed_demo_data()
    yield
    await engine.dispose()

@pytest.mark.asyncio
async def test_root():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"

@pytest.mark.asyncio
async def test_full_asha_workflow():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Login
        login_res = await ac.post("/api/auth/login", json={
            "email": "asha@swasthyasetu.in",
            "password": "demo123"
        })
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Register Patient
        patient_data = {
            "name": "Gita Devi Test",
            "age": 45,
            "sex": "FEMALE",
            "village": "Rural Village A",
            "district": "Test District",
            "phone": "9876543210",
            "consent_given": True,
            "family_history": {"diabetes": True},
            "lifestyle": {"smoking": False}
        }
        res_patient = await ac.post("/api/patients", json=patient_data, headers=headers)
        assert res_patient.status_code == 201
        patient = res_patient.json()
        assert patient["name"] == "Gita Devi Test"
        patient_id = patient["id"]

        # 3. Create Screening
        screening_data = {
            "patient_id": patient_id,
            "vitals": {
                "systolic_bp": 145.0,
                "diastolic_bp": 92.0,
                "blood_glucose": 150.0,
                "spo2": 97.0,
                "temperature": 98.6,
                "weight": 60.0,
                "height": 155.0
            },
            "symptoms": ["headache", "blurry_vision"],
            "lifestyle": {"smoking": False},
            "family_history": {"diabetes": True},
            "lab_values": {},
            "screening_mode": "manual",
            "is_offline": False
        }
        res_screening = await ac.post("/api/screenings", json=screening_data, headers=headers)
        assert res_screening.status_code == 201
        screening = res_screening.json()
        assert screening["patient_id"] == patient_id
        screening_id = screening["id"]

        # 4. Trigger Risk Assessment
        res_assessment = await ac.post("/api/risk-assessment", json={
            "screening_id": screening_id
        }, headers=headers)
        assert res_assessment.status_code == 201
        assessments = res_assessment.json()
        assert len(assessments) > 0
        
        # 5. List patients
        res_list = await ac.get("/api/patients", headers=headers)
        assert res_list.status_code == 200
        patients = res_list.json()
        assert any(p["id"] == patient_id for p in patients)
