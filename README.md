# Read & Compare - English Pronunciation Evaluator

An interactive web application designed to help language learners improve their English pronunciation. Users can paste any English text, record or upload their voice reading it, and receive feedback comparing their spoken audio to the original text.

---

## 🏗️ Project Architecture

The project is structured as a fullstack application:

*   **Frontend (`/frontend`)**: Built with **Next.js (App Router)**, **React**, **TypeScript**, and **Tailwind CSS**. It provides a clean, modern user interface for text input, audio uploading, and visualizing analysis results.
*   **Backend (`/backend`)**: Built with **FastAPI (Python)**. It handles API requests, processes uploaded audio files, and compares them with the target English text.

---

## 📂 Directory Structure

```text
read_english_compare_with_humain/
├── backend/                   # FastAPI Backend
│   ├── tests/                 # Unit tests (pytest)
│   ├── venv/                  # Python virtual environment
│   ├── main.py                # Main application code & CORS config
│   └── ...
└── frontend/                  # Next.js Frontend
    ├── app/                   # App Router files (page.tsx, layout.tsx, etc.)
    ├── public/                # Static assets
    ├── package.json           # Node packages & scripts
    └── ...
```

---

## 🚀 How to Run the Project

### 1. Running the Backend (FastAPI)

1.  Navigate to the `backend` directory.
2.  Activate the virtual environment:
    *   **Windows (PowerShell)**:
        ```powershell
        .\venv\Scripts\Activate.ps1
        ```
    *   **Mac/Linux**:
        ```bash
        source venv/bin/activate
        ```
3.  Install dependencies (if any are listed or needed, e.g., `fastapi`, `uvicorn`, `python-multipart`):
    ```bash
    pip install fastapi uvicorn python-multipart
    ```
4.  Start the FastAPI development server:
    ```bash
    uvicorn main:app --reload
    ```
    The API will be available at `http://127.0.0.1:8000`.

### 2. Running the Frontend (Next.js)

1.  Navigate to the `frontend` directory.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the Next.js development server:
    ```bash
    npm run dev
    ```
    The application will be accessible at `http://localhost:3000`.

---

## 🎯 Next Steps & Suggested Improvements

To turn this prototype into a powerful language learning application, here are the recommended features to implement:

### 1. Speech-to-Text Comparison
*   **Feature**: Integrate a speech recognition model (e.g., **OpenAI Whisper** or **Google Speech-to-Text**) in the backend to transcribe the user's audio.
*   **How it works**: Compare the transcribed text with the original text using difference algorithms (e.g., Levenshtein distance).
*   **UI Feedback**: Highlight the words on the screen:
    *   🟢 **Green** for correct pronunciation.
    *   🔴 **Red** for mispronounced words.
    *   🟡 **Yellow/Orange** for skipped words.

### 2. Built-in Audio Recorder
*   **Feature**: Enable the user to record their voice directly from the browser instead of only uploading a file.
*   **How it works**: Use the browser's native **MediaRecorder API** in React to record audio, capture it as a Blob, and submit it directly to the API.

### 3. Text-to-Speech (TTS) Guide
*   **Feature**: Let the user listen to how the original text *should* sound.
*   **How it works**: Integrate browser TTS (using the Web Speech API `window.speechSynthesis`) or a high-quality cloud API (e.g., Google Cloud TTS, ElevenLabs) to speak the target text.

### 4. Reading Library & Level Categories
*   **Feature**: Add pre-defined sentences and short stories categorised by level (Beginner, Intermediate, Advanced) and genre (Tongue Twisters, Daily Dialogue, Business English).

### 5. Detailed Pronunciation Score & Analytics
*   **Feature**: Return a percentage score representing fluency, completeness, and accuracy, and keep a history of user attempts so they can track their progress over time.
