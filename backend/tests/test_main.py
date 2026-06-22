from fastapi.testclient import TestClient
from main import app
import os
import wave

client = TestClient(app)

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "Hello from FastAPI"}

def test_compare_audio_endpoint():
    # Create a valid blank WAV audio file
    try:
        with wave.open("test_audio.wav", "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(16000)
            w.writeframes(b"\x00\x00" * 8000) # 0.5 seconds of silence
            
        with open("test_audio.wav", "rb") as f:
            response = client.post(
                "/api/compare",
                data={"text": "Hello world"},
                files={"audio": ("test_audio.wav", f, "audio/wav")}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
        assert "score" in data
        assert "transcript" in data
        assert "words_analysis" in data
        
        # Since it's silence, transcription is empty and score is 0%
        assert data["score"] == 0
        assert data["transcript"] == ""
        assert len(data["words_analysis"]) == 2
        assert data["words_analysis"][0]["word"] == "Hello"
        assert data["words_analysis"][0]["status"] == "missing"
    finally:
        # Clean up
        if os.path.exists("test_audio.wav"):
            os.remove("test_audio.wav")

def test_compare_audio_missing_fields():
    response = client.post("/api/compare", data={})
    assert response.status_code == 422  # Unprocessable Entity

