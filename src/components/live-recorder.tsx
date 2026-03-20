"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDuration } from "@/lib/note-utils";

interface LiveRecorderProps {
  disabled?: boolean;
  onRecorded: (blob: Blob, recordingSeconds: number) => Promise<void>;
}

export function LiveRecorder({ disabled, onRecorded }: LiveRecorderProps) {
  const chunksRef = useRef<Blob[]>([]);
  const durationRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    if (!isRecording) {
      return;
    }

    const timer = window.setInterval(() => {
      durationRef.current += 1;
      setDuration(durationRef.current);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    setError("");

    if (typeof window === "undefined" || !("MediaRecorder" in window)) {
      setError("This browser does not support live audio capture.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const supportedMimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, supportedMimeType ? { mimeType: supportedMimeType } : undefined);

      chunksRef.current = [];
      durationRef.current = 0;
      setDuration(0);
      streamRef.current = stream;
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        stopTracks();
        setIsProcessing(true);

        try {
          await onRecorded(finalBlob, durationRef.current);
        } catch (caughtError) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "We could not process that recording.",
          );
        } finally {
          chunksRef.current = [];
          durationRef.current = 0;
          setDuration(0);
          setIsProcessing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Microphone permission was not granted.",
      );
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      return;
    }

    setIsRecording(false);
    recorder.stop();
  }

  return (
    <div className="space-y-4 rounded-[30px] border border-white/80 bg-white/75 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
            Live capture
          </p>
          <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">
            Record an event or conversation, then let the app upload and transcribe it
            after you stop.
          </p>
        </div>
        <div className="rounded-full bg-[var(--surface)] px-3 py-1 font-mono text-sm text-[var(--ink)]">
          {formatDuration(duration)}
        </div>
      </div>

      <button
        className={isRecording ? "button-secondary w-full justify-center" : "button-primary w-full justify-center"}
        disabled={disabled || isProcessing}
        onClick={isRecording ? stopRecording : startRecording}
        type="button"
      >
        {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        {isProcessing
          ? "Processing recording..."
          : isRecording
            ? "Stop recording"
            : "Start recording"}
      </button>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
