import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { dateKey, minutes, newItem } from "./model";
import { readAudio, removeAudio, writeAudio } from "./audioStore";
import { supabase } from "../lib/supabase";

function VoiceCard({ entry, userId, preview, onArchive }) {
  const [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const localUrl = useRef("");
  useEffect(
    () => () => {
      if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    },
    [],
  );
  const open = async () => {
    setLoading(true);
    setError("");
    try {
      if (entry.data.localAudioKey && preview) {
        const saved = await readAudio(entry.data.localAudioKey);
        if (!saved?.blob)
          throw new Error(
            "This local recording is not available on this device.",
          );
        localUrl.current = URL.createObjectURL(saved.blob);
        setUrl(localUrl.current);
      } else {
        if (!entry.data.path?.startsWith(`${userId}/`))
          throw new Error("This recording is not available for this account.");
        const { data, error: linkError } = await supabase.storage
          .from("life-voice")
          .createSignedUrl(entry.data.path, 3600);
        if (linkError) throw linkError;
        setUrl(data.signedUrl);
      }
    } catch (err) {
      setError(err.message || "Could not load the recording. Try again.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <article className="voice-card life-panel">
      <div className="voice-card-top">
        <span
          className={`life-symbol ${entry.data.mode === "journal" ? "tone-peach" : "tone-lilac"}`}
        >
          <Icon name="mic" />
        </span>
        <div>
          <span className="life-overline">
            {entry.data.mode === "journal" ? "VOICE JOURNAL" : "VOICE NOTE"}
          </span>
          <h3>{entry.title}</h3>
        </div>
        <button
          className="life-icon-button"
          aria-label={`Archive ${entry.title}`}
          onClick={() => onArchive(entry)}
        >
          <Icon name="archive" size={16} />
        </button>
      </div>
      <div className="voice-card-meta">
        <time>
          {new Date(entry.created_at).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </time>
        <span>{minutes(entry.data.duration || 0)}</span>
        <span>
          {entry.data.localAudioKey
            ? "Saved on this device"
            : "Private recording"}
        </span>
      </div>
      {url ? (
        <audio
          controls
          preload="metadata"
          src={url}
          onError={() => {
            setUrl("");
            setError("This playback link expired. Open the recording again.");
          }}
        />
      ) : (
        <button className="voice-play-button" onClick={open} disabled={loading}>
          <Icon name="play" size={18} />
          {loading ? "Opening…" : "Listen to recording"}
          <Icon name="arrow" size={16} />
        </button>
      )}
      {entry.body && <p className="voice-transcript">{entry.body}</p>}
      {error && (
        <p className="life-error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

export default function Voice({
  items,
  save,
  user,
  preview = false,
  onArchive,
}) {
  const [phase, setPhase] = useState("idle"),
    [duration, setDuration] = useState(0),
    [level, setLevel] = useState(0),
    [blob, setBlob] = useState(null),
    [draftUrl, setDraftUrl] = useState("");
  const [title, setTitle] = useState(""),
    [transcript, setTranscript] = useState(""),
    [mode, setMode] = useState("journal"),
    [error, setError] = useState(""),
    [liveText, setLiveText] = useState(false);
  const recorder = useRef(null),
    stream = useRef(null),
    chunks = useRef([]),
    started = useRef(0),
    durationRef = useRef(0),
    timer = useRef(null),
    audioContext = useRef(null),
    frame = useRef(null),
    recognition = useRef(null),
    mounted = useRef(true),
    recordingTitle = useRef("");
  const draftKey = `${user.id}:voice-draft`;
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => {
    mounted.current = true;
    readAudio(draftKey)
      .then((draft) => {
        if (draft?.blob && mounted.current) {
          setBlob(draft.blob);
          setDuration(draft.duration || 0);
          setTitle(draft.title || "");
          setTranscript(draft.transcript || "");
          setMode(draft.mode || "journal");
          setPhase("ready");
        }
      })
      .catch(() => {});
    return () => {
      mounted.current = false;
      if (
        recorder.current?.state === "recording" ||
        recorder.current?.state === "paused"
      )
        recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      recognition.current?.stop();
      clearInterval(timer.current);
      cancelAnimationFrame(frame.current);
      void audioContext.current?.close();
    };
  }, [draftKey]);
  useEffect(() => {
    if (!blob || phase !== "ready") return;
    const timer = setTimeout(() => {
      void writeAudio(draftKey, {
        blob,
        duration,
        title,
        transcript,
        mode,
      }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [blob, phase, draftKey, duration, title, transcript, mode]);
  useEffect(() => {
    if (!blob) {
      setDraftUrl("");
      return;
    }
    const url = URL.createObjectURL(blob);
    setDraftUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  useEffect(() => {
    if (phase !== "recording" && phase !== "paused") return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);
  const stop = () => {
    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.stop();
      setPhase("processing");
    }
  };
  const start = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError(
        "Recording needs a browser with microphone support, such as Safari or Chrome, on a secure connection.",
      );
      return;
    }
    setPhase("requesting");
    try {
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (!mounted.current) {
        mic.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = mic;
      const mime = [
        "audio/mp4",
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const media = new MediaRecorder(
        mic,
        mime ? { mimeType: mime } : undefined,
      );
      recorder.current = media;
      chunks.current = [];
      setTranscript("");
      setDuration(0);
      durationRef.current = 0;
      started.current = Date.now();
      recordingTitle.current = title;
      media.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      media.onerror = () => {
        setError(
          "The recorder stopped unexpectedly. Any captured audio will be kept as a draft.",
        );
        if (media.state !== "inactive") media.stop();
      };
      media.onstop = async () => {
        clearInterval(timer.current);
        cancelAnimationFrame(frame.current);
        mic.getTracks().forEach((t) => t.stop());
        recognition.current?.stop();
        void audioContext.current?.close();
        const audio = new Blob(chunks.current, {
          type: media.mimeType || mime || "audio/webm",
        });
        const draft = {
          blob: audio,
          duration: durationRef.current,
          title: recordingTitle.current,
          mode,
        };
        try {
          await writeAudio(draftKey, draft);
        } catch {
          if (mounted.current)
            setError(
              "Your recording is ready, but this device could not preserve a draft. Save it before leaving.",
            );
        }
        if (mounted.current) {
          if (!audio.size) {
            setPhase("idle");
            setError(
              "No audio was captured. Check microphone permissions and try again.",
            );
            return;
          }
          setBlob(audio);
          setDuration(durationRef.current);
          setLevel(0);
          setPhase("ready");
        }
      };
      media.start(1000);
      setPhase("recording");
      timer.current = setInterval(() => {
        const seconds = Math.floor((Date.now() - started.current) / 1000);
        durationRef.current = seconds;
        setDuration(seconds);
        if (seconds >= 600 && media.state !== "inactive") media.stop();
      }, 250);
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        try {
          const context = new Audio();
          audioContext.current = context;
          const source = context.createMediaStreamSource(mic),
            analyser = context.createAnalyser();
          analyser.fftSize = 128;
          source.connect(analyser);
          const bytes = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(bytes);
            setLevel(bytes.reduce((sum, x) => sum + x, 0) / bytes.length / 255);
            frame.current = requestAnimationFrame(tick);
          };
          tick();
        } catch {
          /* Recording continues without the visual meter. */
        }
      }
      if (liveText && Speech) {
        const speech = new Speech();
        speech.continuous = true;
        speech.interimResults = false;
        speech.lang = navigator.language || "en-US";
        speech.onresult = (e) => {
          let words = "";
          for (let i = e.resultIndex; i < e.results.length; i++)
            if (e.results[i].isFinal) words += `${e.results[i][0].transcript} `;
          setTranscript((t) => (t + " " + words).trim());
        };
        speech.onerror = () => {
          setError(
            "Live transcription is unavailable right now. Your audio is still recording.",
          );
        };
        recognition.current = speech;
        try {
          speech.start();
        } catch {
          /* audio remains available */
        }
      }
    } catch (err) {
      setPhase("idle");
      stream.current?.getTracks().forEach((t) => t.stop());
      setError(
        err.name === "NotAllowedError"
          ? "Microphone access was declined. Allow microphone access in your browser, then try again."
          : "The microphone could not be opened. Check whether another app is using it.",
      );
    }
  };
  const persist = async () => {
    if (!blob) return;
    setPhase("saving");
    setError("");
    const entry = newItem("voice", {
      title:
        title.trim() ||
        `${mode === "journal" ? "Voice journal" : "Voice note"} · ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
      body: transcript.trim(),
      data: {
        mode,
        date: dateKey(),
        duration,
        mime: blob.type,
        size: blob.size,
      },
    });
    try {
      if (blob.size > 20 * 1024 * 1024)
        throw new Error(
          "This recording is too large. Please use a shorter recording under 20 MB.",
        );
      if (preview) {
        const key = `${user.id}:${entry.id}`;
        await writeAudio(key, { blob });
        entry.data.localAudioKey = key;
      } else {
        const extension = blob.type.includes("mp4")
          ? "m4a"
          : blob.type.includes("ogg")
            ? "ogg"
            : "webm";
        const path = `${user.id}/${entry.id}/recording.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("life-voice")
          .upload(path, blob, {
            contentType: blob.type.split(";")[0],
            upsert: false,
          });
        if (uploadError) throw uploadError;
        entry.data.path = path;
      }
      save(entry);
      await removeAudio(draftKey);
      setBlob(null);
      setTitle("");
      setTranscript("");
      setDuration(0);
      setPhase("idle");
    } catch (err) {
      setPhase("ready");
      setError(
        err.message ||
          "The recording could not sync. Your draft is kept on this device.",
      );
    }
  };
  const discard = async () => {
    try {
      await removeAudio(draftKey);
    } catch {
      /* keep UI usable */
    }
    setBlob(null);
    setDuration(0);
    setPhase("idle");
    setTranscript("");
    setError("");
  };
  const voices = items.filter((i) => i.kind === "voice");
  const recording = phase === "recording" || phase === "paused";
  return (
    <>
      <div className="life-page-heading">
        <div>
          <span className="life-eyebrow">SOME THOUGHTS NEED A VOICE</span>
          <h1>
            Talk it out.
            <br />
            <em>Let it land.</em>
          </h1>
          <p>
            A thought on a walk. A moment worth remembering. Your voice, kept
            close.
          </p>
        </div>
        <span className="voice-header-symbol">
          <Icon name="mic" size={48} />
        </span>
      </div>
      <section
        className={`voice-studio life-panel ${recording ? "is-recording" : ""}`}
      >
        <div className="voice-studio-header">
          <div className="life-tabs">
            <button
              aria-pressed={mode === "journal"}
              disabled={phase !== "idle"}
              onClick={() => setMode("journal")}
            >
              Voice journal
            </button>
            <button
              aria-pressed={mode === "note"}
              disabled={phase !== "idle"}
              onClick={() => setMode("note")}
            >
              Voice note
            </button>
          </div>
          <span className="life-micro-label">
            <Icon name="lock" size={12} />
            {preview
              ? "Design preview · local audio"
              : "Private to your account"}
          </span>
        </div>
        <div className="voice-wave" aria-hidden="true">
          {Array.from({ length: 41 }, (_, i) => (
            <i
              key={i}
              style={{
                height: `${recording ? 8 + level * 110 * (0.35 + Math.sin(i * 0.8) ** 2) : 6 + Math.sin(i * 0.6) ** 2 * 18}px`,
                opacity: recording
                  ? 0.6 + level * 0.4
                  : 0.18 + Math.sin(i * 0.5) ** 2 * 0.25,
              }}
            />
          ))}
        </div>
        <div className="voice-timer" aria-live="off">
          {minutes(duration)}
        </div>
        <p className="voice-prompt">
          {phase === "recording"
            ? "There’s no perfect way to say it. Just begin."
            : phase === "ready"
              ? "A moment, captured. Give it a name."
              : phase === "saving"
                ? "Keeping your recording safe…"
                : phase === "requesting"
                  ? "Waiting for microphone permission…"
                  : phase === "processing"
                    ? "Preparing your recording…"
                    : "How are you, really?"}
        </p>
        {(phase === "idle" || phase === "requesting") && (
          <button
            className="record-button"
            disabled={phase === "requesting"}
            onClick={start}
            aria-label="Start voice recording"
          >
            <Icon name="mic" size={28} />
          </button>
        )}
        {recording && (
          <button
            className="record-button stop"
            onClick={stop}
            aria-label="Stop voice recording"
          >
            <Icon name="stop" size={28} />
          </button>
        )}
        {phase === "idle" && (
          <>
            <span className="record-caption">
              Tap to record · up to 10 minutes
            </span>
            {Speech && (
              <label className="live-transcript">
                <input
                  type="checkbox"
                  checked={liveText}
                  onChange={(e) => setLiveText(e.target.checked)}
                />
                Add live transcription{" "}
                <span>Uses your browser’s speech service</span>
              </label>
            )}
          </>
        )}
        {blob && (
          <div className="voice-draft">
            <audio controls src={draftUrl} />
            <label>
              <span>Title</span>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  recordingTitle.current = e.target.value;
                }}
                placeholder="Give this moment a name"
                maxLength={180}
              />
            </label>
            <label>
              <span>
                Transcript or reflection <small>Optional · editable</small>
              </span>
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Keep a few words alongside the recording…"
              />
            </label>
            <footer>
              <button
                className="life-button secondary"
                disabled={phase === "saving"}
                onClick={discard}
              >
                Discard draft
              </button>
              <button
                className="life-button"
                disabled={phase === "saving"}
                onClick={persist}
              >
                {phase === "saving" ? "Saving…" : "Save recording"}
                <Icon name="arrow" size={17} />
              </button>
            </footer>
          </div>
        )}
        {error && (
          <p className="life-error" role="alert">
            {error}
          </p>
        )}
      </section>
      <div className="life-section-heading">
        <h2>Your voice, over time.</h2>
        <span>
          {voices.length} recording{voices.length === 1 ? "" : "s"}
        </span>
      </div>
      {voices.length ? (
        <div className="voice-grid">
          {voices.map((v) => (
            <VoiceCard
              key={v.id}
              entry={v}
              userId={user.id}
              preview={preview}
              onArchive={onArchive}
            />
          ))}
        </div>
      ) : (
        <div className="voice-empty">
          <p>Your first recording starts a collection only you can make.</p>
          <span>Keep the voice. Keep the moment.</span>
        </div>
      )}
    </>
  );
}
