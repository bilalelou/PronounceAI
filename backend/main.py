import os
import string
import tempfile
import difflib
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import speech_recognition as sr

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Allow frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def compare_texts(original_text: str, transcribed_text: str):
    def tokenize(text):
        raw_words = text.split()
        normalized_words = []
        for w in raw_words:
            # Remove punctuation and lowercase for comparison
            clean = w.lower().strip(string.punctuation)
            normalized_words.append(clean)
        return raw_words, normalized_words

    orig_raw, orig_norm = tokenize(original_text)
    trans_raw, trans_norm = tokenize(transcribed_text)

    matcher = difflib.SequenceMatcher(None, orig_norm, trans_norm)
    opcodes = matcher.get_opcodes()

    words_analysis = []

    for tag, i1, i2, j1, j2 in opcodes:
        if tag == 'equal':
            for idx in range(i1, i2):
                words_analysis.append({
                    "word": orig_raw[idx],
                    "status": "correct"
                })
        elif tag == 'delete':
            for idx in range(i1, i2):
                words_analysis.append({
                    "word": orig_raw[idx],
                    "status": "missing"
                })
        elif tag == 'replace':
            orig_len = i2 - i1
            trans_len = j2 - j1
            max_len = max(orig_len, trans_len)

            for k in range(max_len):
                if k < orig_len and k < trans_len:
                    words_analysis.append({
                        "word": orig_raw[i1 + k],
                        "status": "replaced",
                        "spoken": trans_raw[j1 + k]
                    })
                elif k < orig_len:
                    words_analysis.append({
                        "word": orig_raw[i1 + k],
                        "status": "missing"
                    })
        elif tag == 'insert':
            pass

    total_words = len(orig_norm)
    if total_words == 0:
        score = 0
    else:
        correct_count = sum(1 for item in words_analysis if item["status"] == "correct")
        score = int((correct_count / total_words) * 100)

    return score, words_analysis

@app.get("/")
def read_root():
    return {"message": "Hello from FastAPI"}

@app.post("/api/compare")
async def compare_audio(
    text: str = Form(...),
    audio: UploadFile = File(...)
):
    # Create a temporary file safely on Windows
    temp_fd, temp_path = tempfile.mkstemp(suffix=".wav")
    try:
        # Write uploaded file contents to the temp file
        with os.fdopen(temp_fd, 'wb') as tmp:
            tmp.write(await audio.read())

        r = sr.Recognizer()
        
        # Verify if the audio is readable by SpeechRecognition
        try:
            with sr.AudioFile(temp_path) as source:
                audio_data = r.record(source)
        except Exception as e:
            raise HTTPException(
                status_code=400, 
                detail=f"Could not read audio file. Make sure it is a valid WAV file. Error: {str(e)}"
            )

        # Transcribe using Google Speech Recognition (free)
        try:
            transcription = r.recognize_google(audio_data, language="en-US")
        except sr.UnknownValueError:
            transcription = ""
        except sr.RequestError as e:
            # If Google API fails or times out, return a helpful error
            raise HTTPException(
                status_code=503,
                detail=f"Speech recognition service request error: {str(e)}"
            )

        # Compare original text with the transcription
        score, words_analysis = compare_texts(text, transcription)

        return {
            "status": "success",
            "score": score,
            "transcript": transcription,
            "words_analysis": words_analysis
        }
    finally:
        # Make sure the temp file is deleted
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass

