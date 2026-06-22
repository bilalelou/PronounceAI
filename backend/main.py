from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Allow frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Hello from FastAPI"}

@app.post("/api/compare")
async def compare_audio(
    text: str = Form(...),
    audio: UploadFile = File(...)
):
    return {
        "status": "success",
        "message": "Data received",
        "text_received": text,
        "audio_filename": audio.filename,
        "audio_content_type": audio.content_type
    }
