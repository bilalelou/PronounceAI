"use client";

import { useState, useRef, useEffect } from "react";
import {
  Upload, Mic, FileText, CheckCircle, AlertCircle,
  Volume2, Square, Play, RefreshCw, Sparkles,
  BookOpen, Award, BarChart2
} from "lucide-react";
import { textLibrary } from "./data/textLibrary";
import { encodeWAV } from "./utils/wavEncoder";

interface WordAnalysis {
  word: string;
  status: "correct" | "missing" | "replaced";
  spoken?: string;
}

interface CompareResponse {
  status: string;
  score: number;
  transcript: string;
  words_analysis: WordAnalysis[];
}

export default function Home() {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [response, setResponse] = useState<CompareResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedWavURL, setRecordedWavURL] = useState<string | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);

  // Category states
  const [selectedCategory, setSelectedCategory] = useState("Beginner");
  const [selectedTextId, setSelectedTextId] = useState("");

  // Refs for audio processing
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const recordedChunksRef = useRef<Float32Array[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioPlaybackRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialise default text
    const beginnerCat = textLibrary.find((c) => c.name === "Beginner");
    if (beginnerCat && beginnerCat.items.length > 0) {
      setText(beginnerCat.items[0].text);
      setSelectedTextId(beginnerCat.items[0].id);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (processorRef.current) processorRef.current.disconnect();
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCategoryChange = (catName: string) => {
    setSelectedCategory(catName);
    const cat = textLibrary.find((c) => c.name === catName);
    if (cat && cat.items.length > 0) {
      setSelectedTextId(cat.items[0].id);
      setText(cat.items[0].text);
    } else {
      setSelectedTextId("");
      setText("");
    }
    setResponse(null);
    setStatus("idle");
  };

  const handleTextChange = (textId: string) => {
    setSelectedTextId(textId);
    const cat = textLibrary.find((c) => c.name === selectedCategory);
    const item = cat?.items.find((i) => i.id === textId);
    if (item) {
      setText(item.text);
    }
    setResponse(null);
    setStatus("idle");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      // Revoke any previous recorded URL
      if (recordedWavURL) {
        URL.revokeObjectURL(recordedWavURL);
        setRecordedWavURL(null);
      }
      setResponse(null);
      setStatus("idle");
    }
  };

  const startRecording = async () => {
    try {
      // Clear previous recording details
      if (recordedWavURL) {
        URL.revokeObjectURL(recordedWavURL);
      }
      setRecordedWavURL(null);
      setFile(null);
      setResponse(null);
      setStatus("idle");
      setErrorMsg("");
      recordedChunksRef.current = [];

      // Request browser microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 16000 });
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        recordedChunksRef.current.push(new Float32Array(inputData));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      setIsRecording(true);
      setRecordingTime(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

    } catch (err) {
      const error = err as Error;
      console.error("Microphone access denied or error:", error);
      setErrorMsg("Microphone access denied. Please grant permission in your browser settings to record.");
      setStatus("error");
    }
  };

  const stopRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setIsRecording(false);

    // Merge chunks and encode to standard WAV
    const chunks = recordedChunksRef.current;
    if (chunks.length > 0) {
      let totalLength = 0;
      for (const chunk of chunks) {
        totalLength += chunk.length;
      }

      const merged = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }

      const wav = encodeWAV(merged, 16000);
      const url = URL.createObjectURL(wav);
      setRecordedWavURL(url);

      const simulatedFile = new File([wav], "recording.wav", { type: "audio/wav" });
      setFile(simulatedFile);
    }
  };

  const togglePlayRecording = () => {
    if (!recordedWavURL) return;

    if (isPlayingRecording) {
      if (audioPlaybackRef.current) {
        audioPlaybackRef.current.pause();
      }
      setIsPlayingRecording(false);
    } else {
      const audio = new Audio(recordedWavURL);
      audioPlaybackRef.current = audio;
      audio.play();
      setIsPlayingRecording(true);
      audio.onended = () => {
        setIsPlayingRecording(false);
      };
    }
  };

  const playTTS = () => {
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";

    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find((v) => v.lang.startsWith("en-US")) || voices.find((v) => v.lang.startsWith("en"));
    if (enVoice) {
      utterance.voice = enVoice;
    }

    utterance.onstart = () => setIsPlayingTTS(true);
    utterance.onend = () => setIsPlayingTTS(false);
    utterance.onerror = () => setIsPlayingTTS(false);

    window.speechSynthesis.speak(utterance);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text || !file) {
      alert("Please provide both text and voice recording.");
      return;
    }

    setStatus("uploading");
    setErrorMsg("");
    setResponse(null);

    const formData = new FormData();
    formData.append("text", text);
    formData.append("audio", file);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/compare", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Transcription analysis failed.");
      }

      const data = await res.json();
      setResponse(data);
      setStatus("success");
    } catch (err) {
      const error = err as Error;
      console.error(error);
      setErrorMsg(error.message || "Something went wrong while connecting to the server. Make sure the backend is running.");
      setStatus("error");
    }
  };

  const getScoreRating = (score: number) => {
    if (score >= 90) return { title: "Native Level 🌟", color: "text-emerald-400" };
    if (score >= 75) return { title: "Excellent 👍", color: "text-cyan-400" };
    if (score >= 50) return { title: "Good Try 👏", color: "text-amber-400" };
    return { title: "Need Practice 📚", color: "text-rose-400" };
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start py-12 px-4 selection:bg-teal-500/30 selection:text-teal-200">
      <div className="max-w-3xl w-full bg-slate-900/60 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-slate-800/80">
        
        {/* Title */}
        <div className="flex flex-col items-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-teal-500/10 to-indigo-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold rounded-full mb-4 animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            AI Pronunciation Evaluator
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-center bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-500 text-transparent bg-clip-text">
            PronounceAI
          </h1>
          <p className="text-slate-400 text-center mt-2 max-w-md">
            Compare your spoken English pronunciation against target text templates and receive detailed native-level feedback.
          </p>
        </div>

        {/* Text Category Selection tabs */}
        <div className="mb-6">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
            <BookOpen className="w-4 h-4 text-teal-400" />
            Choose a Practice Text
          </label>
          <div className="flex flex-wrap gap-2 mb-4 bg-slate-950/40 p-1.5 rounded-xl border border-slate-800/50">
            {textLibrary.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => handleCategoryChange(cat.name)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-300 ${
                  selectedCategory === cat.name
                    ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow-lg shadow-teal-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Individual texts inside category */}
          {selectedCategory && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {textLibrary
                .find((c) => c.name === selectedCategory)
                ?.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTextChange(item.id)}
                    className={`p-3 text-left text-xs rounded-xl border transition-all duration-300 flex flex-col gap-1 ${
                      selectedTextId === item.id
                        ? "bg-slate-800/60 border-teal-500/40 text-teal-300 shadow-md shadow-teal-500/5"
                        : "bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700/80 hover:text-slate-300"
                    }`}
                  >
                    <span className="font-semibold block truncate text-[13px]">{item.title}</span>
                    <span className="text-[11px] text-slate-500 line-clamp-1">{item.text}</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Text Area */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
                <FileText className="w-4 h-4 text-teal-400" />
                English Text
              </label>
              
              <button
                type="button"
                onClick={playTTS}
                disabled={!text}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-300 ${
                  isPlayingTTS
                    ? "bg-teal-500/15 border-teal-500/30 text-teal-400 animate-pulse"
                    : "bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-700/50"
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                {isPlayingTTS ? "Playing voice..." : "Listen model"}
              </button>
            </div>

            <textarea
              className="w-full h-32 bg-slate-950/40 border border-slate-800 rounded-2xl p-4 text-slate-200 focus:ring-2 focus:ring-teal-500/50 focus:border-transparent outline-none resize-none transition-all duration-300 leading-relaxed shadow-inner"
              placeholder="Select from templates above or type/paste your own text here..."
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSelectedTextId("");
                setResponse(null);
                setStatus("idle");
              }}
            />
          </div>

          {/* Voice Input Section */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Mic className="w-4 h-4 text-teal-400" />
              Your Recording
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Recorder Box */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center min-h-[140px] relative overflow-hidden">
                {isRecording ? (
                  <div className="flex flex-col items-center justify-center space-y-3 animate-in fade-in">
                    {/* Pulsing visual indicator */}
                    <div className="relative flex items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-12 w-12 rounded-full bg-rose-500 opacity-25"></span>
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="relative h-12 w-12 bg-rose-600 rounded-full flex items-center justify-center hover:bg-rose-700 transition-all duration-300 shadow-lg shadow-rose-600/30"
                      >
                        <Square className="w-4 h-4 text-white fill-white" />
                      </button>
                    </div>
                    <span className="text-rose-400 font-mono text-lg font-bold tracking-widest">
                      {formatTime(recordingTime)}
                    </span>
                    <span className="text-xs text-rose-500/70 font-semibold uppercase tracking-wider animate-pulse">
                      Recording your voice...
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <button
                      type="button"
                      onClick={startRecording}
                      className="h-12 w-12 bg-teal-500 rounded-full flex items-center justify-center hover:bg-teal-400 hover:scale-105 transition-all duration-300 shadow-lg shadow-teal-500/20 text-slate-950"
                    >
                      <Mic className="w-5 h-5 fill-slate-950" />
                    </button>
                    <span className="text-xs text-slate-400 font-medium">
                      Click to start recording voice
                    </span>
                  </div>
                )}
              </div>

              {/* Upload & Replay Box */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center min-h-[140px] relative">
                {recordedWavURL ? (
                  <div className="flex flex-col items-center space-y-3 w-full animate-in fade-in">
                    <span className="text-xs text-teal-400 font-semibold bg-teal-950/30 border border-teal-500/20 px-3 py-1 rounded-full flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Recording Captured
                    </span>
                    
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={togglePlayRecording}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700/80 transition-all duration-300 flex items-center gap-2 shadow-md"
                      >
                        <Play className={`w-3.5 h-3.5 ${isPlayingRecording ? 'fill-teal-400 text-teal-400' : ''}`} />
                        {isPlayingRecording ? "Playing..." : "Play voice"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRecordedWavURL(null);
                          setFile(null);
                          setResponse(null);
                        }}
                        className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 font-semibold text-xs rounded-xl border border-slate-800 transition-all duration-300 flex items-center gap-2"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative group w-full h-full flex flex-col items-center justify-center">
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="flex flex-col items-center space-y-2 text-slate-500 group-hover:text-slate-300 transition-colors duration-300">
                      <div className="h-10 w-10 border border-dashed border-slate-700 rounded-xl flex items-center justify-center group-hover:border-slate-500 transition-colors">
                        <Upload className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold">
                        {file ? file.name : "Or upload local audio file"}
                      </span>
                      {!file && (
                        <span className="text-[10px] text-slate-600">
                          Supports WAV, MP3, M4A
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={status === "uploading" || !text || !file || isRecording}
            className="w-full py-4 px-6 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold rounded-2xl shadow-lg shadow-teal-500/10 hover:shadow-teal-500/20 active:scale-[0.99] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none flex items-center justify-center gap-2 text-sm"
          >
            {status === "uploading" ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                AI is analyzing your pronunciation...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950" />
                Compare and Analyze Pronunciation
              </>
            )}
          </button>
        </form>

        {/* Feedback Section */}
        {status === "success" && response && (
          <div className="mt-8 p-6 bg-slate-900/40 rounded-2xl border border-slate-800/80 animate-in fade-in duration-500 space-y-6">
            
            {/* Score & Verdict Header */}
            <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-800/50">
              
              {/* Circular Gauge */}
              <div className="relative h-28 w-28 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className="stroke-slate-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    className="stroke-teal-500"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 - (response.score / 100) * 2 * Math.PI * 48}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-extrabold tracking-tight text-white">{response.score}%</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Score</span>
                </div>
              </div>

              {/* Verdict Text */}
              <div className="flex-1 text-center sm:text-left space-y-1.5">
                <h3 className="text-lg font-bold text-slate-200 flex items-center justify-center sm:justify-start gap-2">
                  <Award className="w-5 h-5 text-teal-400" />
                  Pronunciation Results
                </h3>
                <p className="text-sm text-slate-400">
                  Your performance rating is:{" "}
                  <span className={`font-bold ${getScoreRating(response.score).color}`}>
                    {getScoreRating(response.score).title}
                  </span>
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Hover over the <span className="text-rose-300 font-semibold underline decoration-dotted">underlined words</span> below to see how they were detected. Words crossed out were missed.
                </p>
              </div>
            </div>

            {/* Colored Words Visual Diff */}
            <div className="space-y-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <BarChart2 className="w-3.5 h-3.5 text-teal-400" />
                Detailed Alignment:
              </span>
              
              <div className="flex flex-wrap gap-x-2 gap-y-3.5 text-[17px] leading-loose font-medium p-5 bg-slate-950/60 rounded-2xl border border-slate-800/50 shadow-inner">
                {response.words_analysis.map((item: WordAnalysis, idx: number) => {
                  let colorClass = "";
                  let tooltip = "";

                  if (item.status === "correct") {
                    colorClass = "text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2 py-0.5 rounded-lg transition-all hover:bg-emerald-950/40";
                    tooltip = "Correct Pronunciation";
                  } else if (item.status === "missing") {
                    colorClass = "text-amber-500/90 bg-amber-950/20 border border-amber-500/10 px-2 py-0.5 rounded-lg line-through decoration-amber-500/40 transition-all hover:bg-amber-950/40";
                    tooltip = "Word Skipped / Not Detected";
                  } else if (item.status === "replaced") {
                    colorClass = "text-rose-400 bg-rose-950/20 border border-rose-500/20 px-2 py-0.5 rounded-lg underline decoration-dotted decoration-rose-400/80 transition-all hover:bg-rose-950/40 cursor-help relative group";
                    tooltip = `Pronounced as: "${item.spoken}"`;
                  }

                  return (
                    <span
                      key={idx}
                      className={`${colorClass} inline-flex items-center gap-1 group relative`}
                      title={tooltip}
                    >
                      {item.word}
                      {item.status === "replaced" && (
                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] bg-slate-900 border border-slate-800 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50 leading-normal">
                          Detected as: <span className="font-semibold text-rose-300">&ldquo;{item.spoken}&rdquo;</span>
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Raw Transcription */}
            {response.transcript && (
              <div className="bg-slate-950/30 p-4 rounded-xl border border-slate-800/40 text-xs text-slate-400 leading-relaxed">
                <span className="font-bold text-slate-300 block mb-1">Raw Detected Transcription:</span>
                &ldquo;{response.transcript}&rdquo;
              </div>
            )}
          </div>
        )}

        {status === "error" && (
          <div className="mt-8 p-4 bg-rose-950/25 border border-rose-900/50 rounded-2xl text-rose-400 flex items-start gap-3 animate-in fade-in duration-300">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 text-sm space-y-1">
              <span className="font-bold">Analysis Error</span>
              <p className="text-rose-300/80 text-xs leading-relaxed">{errorMsg || "An error occurred while uploading. Check backend connectivity."}</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

