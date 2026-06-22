from fastapi.testclient import TestClient
from main import app
import os

client = TestClient(app)

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "Hello from FastAPI"}

def test_compare_audio_endpoint():
    # Create a dummy audio file
    with open("test_audio.wav", "wb") as f:
        f.write(b"dummy audio content")

    try:
        with open("test_audio.wav", "rb") as f:
            response = client.post(
                "/api/compare",
                data={"text": "Hello world"},
                files={"audio": ("test_audio.wav", f, "audio/wav")}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
        assert data["text_received"] == "Hello world"
        assert data["audio_filename"] == "test_audio.wav"
    finally:
        # Clean up
        if os.path.exists("test_audio.wav"):
            os.remove("test_audio.wav")

def test_compare_audio_missing_fields():
    response = client.post("/api/compare", data={})
    assert response.status_code == 422  # Unprocessable Entity
