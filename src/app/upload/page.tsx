// src/app/upload/page.tsx
"use client";

import { useRef, useState, useEffect } from "react";
import { processPdfFile } from "@/actions/upload";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  XCircle,
  ScanText,
  Scissors,
  Sparkles,
  Database,
  AlertCircle,
} from "lucide-react";

type StepStatus = "idle" | "active" | "done" | "error";

interface Step {
  id: string;
  icon: React.ReactNode;
  label: string;
  detail: string;
  status: StepStatus;
}

const STEP_DEFS = [
  { id: "extract", icon: <ScanText className="w-4 h-4" />, label: "Extracting text", detail: "Reading PDF contents…" },
  { id: "chunk",   icon: <Scissors className="w-4 h-4" />, label: "Splitting into chunks", detail: "Dividing document into passages…" },
  { id: "embed",   icon: <Sparkles className="w-4 h-4" />, label: "Generating embeddings", detail: "Creating vector representations…" },
  { id: "store",   icon: <Database className="w-4 h-4" />, label: "Storing in database", detail: "Indexing for semantic search…" },
];

// Roughly how many ms to spend on each step before auto-advancing
const STEP_DURATIONS = [2500, 2000, 5000, 2000];

export default function PDFUpload() {
  const [isLoading, setIsLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [steps, setSteps] = useState<Step[]>(
    STEP_DEFS.map((s) => ({ ...s, status: "idle" as StepStatus }))
  );
  const [currentStep, setCurrentStep] = useState(-1);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Advance steps automatically while loading
  useEffect(() => {
    if (!isLoading || currentStep < 0) return;

    const markActive = (idx: number) => {
      setSteps((prev) =>
        prev.map((s, i) => ({
          ...s,
          status: i < idx ? "done" : i === idx ? "active" : "idle",
        }))
      );
    };

    markActive(currentStep);

    const duration = STEP_DURATIONS[currentStep];
    const next = currentStep + 1;
    if (next < STEP_DEFS.length) {
      timerRef.current = setTimeout(() => setCurrentStep(next), duration);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [isLoading, currentStep]);

  const resetSteps = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSteps(STEP_DEFS.map((s) => ({ ...s, status: "idle" as StepStatus })));
    setCurrentStep(-1);
  };

  const processFile = async (file: File) => {
    if (!file || file.type !== "application/pdf") {
      setMessage({ type: "error", text: "Please select a valid PDF file." });
      return;
    }
    setSelectedFile(file);
    setIsLoading(true);
    setMessage(null);
    resetSteps();
    setCurrentStep(0);

    try {
      const formData = new FormData();
      formData.append("pdf", file);
      const result = await processPdfFile(formData);

      if (timerRef.current) clearTimeout(timerRef.current);

      if (result.success) {
        setSteps(STEP_DEFS.map((s) => ({ ...s, status: "done" as StepStatus })));
        setMessage({ type: "success", text: result.message || "PDF processed successfully" });
        if (inputRef.current) inputRef.current.value = "";
      } else {
        // Mark current active step as error, leave rest idle
        setSteps((prev) =>
          prev.map((s) => ({
            ...s,
            status: s.status === "active" ? "error" : s.status === "idle" ? "idle" : s.status,
          }))
        );
        setMessage({ type: "error", text: result.error || "Failed to process PDF" });
      }
    } catch {
      if (timerRef.current) clearTimeout(timerRef.current);
      setSteps((prev) =>
        prev.map((s) => ({
          ...s,
          status: s.status === "active" ? "error" : s.status === "idle" ? "idle" : s.status,
        }))
      );
      setMessage({ type: "error", text: "An unexpected error occurred while processing the PDF." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div
      className="flex flex-col flex-1 items-center justify-center px-4 py-8 sm:py-16"
      style={{
        background: "linear-gradient(135deg, #0a0118 0%, #0f0527 50%, #0a0118 100%)",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      {/* Glow blob */}
      <div
        style={{
          position: "fixed",
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 400,
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(139,92,246,0.18) 0%, transparent 70%)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      <div className="relative z-10 w-full max-w-xl flex flex-col gap-6">
        {/* Header */}
        <div className="text-center">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: "rgba(139,92,246,0.18)", border: "1px solid rgba(139,92,246,0.3)" }}
          >
            <Upload className="w-7 h-7 text-violet-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2 sm:text-3xl">Upload a PDF</h1>
          <p className="text-white/50 text-sm">
            Drop your document below — it will be chunked, embedded, and indexed for AI chat.
          </p>
        </div>

        {/* Drop zone */}
        <div
          onClick={() => !isLoading && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          style={{
            border: `2px dashed ${dragOver ? "rgba(139,92,246,0.8)" : isLoading ? "rgba(139,92,246,0.35)" : "rgba(255,255,255,0.12)"}`,
            borderRadius: 16,
            background: dragOver ? "rgba(139,92,246,0.08)" : isLoading ? "rgba(139,92,246,0.04)" : "rgba(255,255,255,0.03)",
            transition: "all 0.2s ease",
            cursor: isLoading ? "not-allowed" : "pointer",
            padding: "24px 20px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleFileInput}
            disabled={isLoading}
          />

          {isLoading ? (
            <>
              <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
              <p className="text-white/70 font-medium text-sm">Processing your PDF…</p>
              {selectedFile && (
                <p className="text-white/35 text-xs">{selectedFile.name}</p>
              )}
            </>
          ) : (
            <>
              <div
                className="flex items-center justify-center w-12 h-12 rounded-xl"
                style={{ background: "rgba(139,92,246,0.12)" }}
              >
                <FileText className="w-6 h-6 text-violet-300" />
              </div>
              <div className="text-center">
                <p className="text-white/80 font-medium">Drag &amp; drop your PDF here</p>
                <p className="text-white/40 text-sm mt-1">
                  or <span className="text-violet-400 underline underline-offset-2">click to browse</span>
                </p>
              </div>
              <p className="text-white/25 text-xs">Supports PDF files up to 10 MB</p>
            </>
          )}
        </div>

        {/* Progress steps — shown while loading or just after */}
        {(isLoading || steps.some((s) => s.status !== "idle")) && (
          <div
            style={{
              borderRadius: 14,
              padding: "20px",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-4">
              Processing steps
            </p>
            <div className="flex flex-col gap-0">
              {steps.map((step, idx) => {
                const isActive = step.status === "active";
                const isDone = step.status === "done";
                const isError = step.status === "error";
                const isLast = idx === steps.length - 1;

                return (
                  <div key={step.id} className="flex gap-3">
                    {/* Timeline column */}
                    <div className="flex flex-col items-center" style={{ width: 28 }}>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          transition: "all 0.3s ease",
                          background: isDone
                            ? "rgba(34,197,94,0.15)"
                            : isActive
                            ? "rgba(139,92,246,0.25)"
                            : isError
                            ? "rgba(239,68,68,0.15)"
                            : "rgba(255,255,255,0.05)",
                          border: isDone
                            ? "1px solid rgba(34,197,94,0.4)"
                            : isActive
                            ? "1px solid rgba(139,92,246,0.6)"
                            : isError
                            ? "1px solid rgba(239,68,68,0.4)"
                            : "1px solid rgba(255,255,255,0.1)",
                          color: isDone ? "#4ade80" : isActive ? "#a78bfa" : isError ? "#f87171" : "rgba(255,255,255,0.2)",
                        }}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : isActive ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isError ? (
                          <AlertCircle className="w-3.5 h-3.5" />
                        ) : (
                          step.icon
                        )}
                      </div>
                      {!isLast && (
                        <div
                          style={{
                            width: 2,
                            flex: 1,
                            minHeight: 20,
                            margin: "3px 0",
                            borderRadius: 2,
                            background: isDone
                              ? "rgba(34,197,94,0.3)"
                              : isError
                              ? "rgba(239,68,68,0.2)"
                              : "rgba(255,255,255,0.07)",
                            transition: "background 0.4s ease",
                          }}
                        />
                      )}
                    </div>

                    {/* Text */}
                    <div className="pb-4 pt-0.5 flex-1">
                      <p
                        style={{
                          fontWeight: 500,
                          fontSize: 14,
                          transition: "color 0.3s",
                          color: isDone
                            ? "rgba(74,222,128,0.9)"
                            : isActive
                            ? "rgba(255,255,255,0.9)"
                            : isError
                            ? "rgba(248,113,113,0.9)"
                            : "rgba(255,255,255,0.25)",
                        }}
                      >
                        {step.label}
                      </p>
                      {isActive && (
                        <p className="text-violet-300/60 text-xs mt-0.5">{step.detail}</p>
                      )}
                      {isDone && (
                        <p className="text-green-400/50 text-xs mt-0.5">Complete</p>
                      )}
                      {isError && (
                        <p className="text-red-400/60 text-xs mt-0.5">Failed at this step</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Status message */}
        {message && (
          <div
            style={{
              borderRadius: 12,
              padding: "14px 16px",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              background: message.type === "success" ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
              border: `1px solid ${message.type === "success" ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
            }}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className={`font-semibold text-sm ${message.type === "success" ? "text-green-400" : "text-red-400"}`}>
                {message.type === "success" ? "Success!" : "Error"}
              </p>
              <p className="text-white/60 text-sm mt-0.5">{message.text}</p>
            </div>
          </div>
        )}

        {/* Tips — hidden while loading */}
        {!isLoading && !steps.some((s) => s.status !== "idle") && (
          <div
            style={{
              borderRadius: 12,
              padding: "16px",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-3">Tips</p>
            <ul className="space-y-2 text-white/50 text-sm">
              <li className="flex items-center gap-2"><span className="text-violet-400">•</span> Use text-based PDFs for best results</li>
              <li className="flex items-center gap-2"><span className="text-violet-400">•</span> Scanned images may not extract correctly</li>
              <li className="flex items-center gap-2"><span className="text-violet-400">•</span> After upload, head to Chat to ask questions</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
