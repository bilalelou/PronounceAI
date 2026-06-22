"use client";

import { useState } from "react";
import { Upload, Mic, FileText, CheckCircle, AlertCircle } from "lucide-react";

export default function Home() {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [response, setResponse] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text || !file) {
      alert("Please provide both text and audio.");
      return;
    }

    setStatus("uploading");
    const formData = new FormData();
    formData.append("text", text);
    formData.append("audio", file);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/compare", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      setResponse(data);
      setStatus("success");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800">
        <h1 className="text-3xl font-bold mb-2 text-center bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
          Read & Compare
        </h1>
        <p className="text-slate-400 text-center mb-8">
          Improve your English pronunciation with AI feedback.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Text Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <FileText className="w-4 h-4" />
              English Text
            </label>
            <textarea
              className="w-full h-32 bg-slate-800 border border-slate-700 rounded-lg p-4 text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none transition-all"
              placeholder="Paste the text you want to read here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          {/* Audio Upload */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Mic className="w-4 h-4" />
              Your Recording
            </label>
            <div className="relative group">
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="flex items-center justify-center w-full h-16 bg-slate-800 border border-dashed border-slate-600 rounded-lg group-hover:border-blue-500 group-hover:bg-slate-800/50 transition-all">
                {file ? (
                  <span className="text-blue-400 font-medium flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    {file.name}
                  </span>
                ) : (
                  <span className="text-slate-500 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Click to upload audio
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={status === "uploading"}
            className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === "uploading" ? "Analyzing..." : "Compare Now"}
          </button>
        </form>

        {/* Feedback Section */}
        {status === "success" && response && (
          <div className="mt-8 p-6 bg-slate-800/50 rounded-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4">
            <h3 className="text-lg font-semibold text-green-400 mb-2 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Analysis Complete
            </h3>
            <div className="space-y-2 text-sm text-slate-300">
              <p><span className="text-slate-500">Status:</span> {response.status}</p>
              <p><span className="text-slate-500">Text Length:</span> {response.text_received.length} chars</p>
              <p><span className="text-slate-500">Audio File:</span> {response.audio_filename}</p>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="mt-8 p-4 bg-red-900/20 border border-red-800 rounded-lg text-red-400 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            Something went wrong. Please try again.
          </div>
        )}
      </div>
    </main>
  );
}
