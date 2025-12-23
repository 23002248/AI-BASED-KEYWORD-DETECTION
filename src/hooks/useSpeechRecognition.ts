import { useState, useEffect, useRef, useCallback } from "react";

interface UseSpeechRecognitionProps {
  keywords: string[];
  onKeywordDetected: (keyword: string, transcript: string) => void;
  continuous?: boolean;
}

interface UseSpeechRecognitionReturn {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
  error: string | null;
}

// Extend Window interface for SpeechRecognition
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

export const useSpeechRecognition = ({
  keywords,
  onKeywordDetected,
  continuous = true,
}: UseSpeechRecognitionProps): UseSpeechRecognitionReturn => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const shouldRestartRef = useRef(false);
  const restartTimeoutRef = useRef<number | null>(null);
  const restartDelayMsRef = useRef(200);
  const lastDetectedRef = useRef<{ keyword: string; at: number } | null>(null);

  // Enhanced browser detection for speech recognition support
  const isSupported = typeof window !== "undefined" && 
    !!(window.SpeechRecognition || 
       window.webkitSpeechRecognition || 
       (navigator as any).webkitSpeechRecognition);

  const checkForKeywords = useCallback((text: string) => {
    const lowerText = text.toLowerCase();
    for (const keyword of keywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        return keyword;
      }
    }
    return null;
  }, [keywords]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setError("Speech recognition is not supported in this browser");
      return;
    }

    // Stop any existing instance to avoid multiple recognizers running (can feel like "page reload")
    if (restartTimeoutRef.current) {
      window.clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    setError(null);
    shouldRestartRef.current = true;
    restartDelayMsRef.current = 200;

    // Cross-browser compatibility for speech recognition
    const SpeechRecognitionAPI = window.SpeechRecognition ||
      window.webkitSpeechRecognition ||
      (navigator as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError("Speech recognition is not supported in this browser");
      shouldRestartRef.current = false;
      return;
    }

    const recognition = new SpeechRecognitionAPI();

    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      console.log("Speech recognition started");
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      const currentTranscript = (finalTranscript || interimTranscript).trim();
      if (!currentTranscript) return;

      setTranscript(currentTranscript);
      console.log("Transcript:", currentTranscript);

      // Only trigger on FINAL results to avoid firing multiple times while the user is still speaking
      if (finalTranscript) {
        const detectedKeyword = checkForKeywords(finalTranscript);
        if (detectedKeyword) {
          const now = Date.now();
          const last = lastDetectedRef.current;

          // De-dupe rapid repeats (can happen across browsers)
          if (last && last.keyword === detectedKeyword && now - last.at < 5000) {
            return;
          }

          lastDetectedRef.current = { keyword: detectedKeyword, at: now };
          console.log("KEYWORD DETECTED:", detectedKeyword);
          onKeywordDetected(detectedKeyword, currentTranscript);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // "no-speech" is very common (especially Safari/iOS) and should not be treated as a real error.
      if (event.error === "no-speech") {
        console.log("No speech detected, continuing...");
        return;
      }

      if (event.error === "aborted") {
        return;
      }

      console.error("Speech recognition error:", event.error);

      if (event.error === "not-allowed") {
        setError("Microphone access denied. Please allow microphone access.");
        shouldRestartRef.current = false;
      } else {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      console.log("Speech recognition ended");
      setIsListening(false);
      recognitionRef.current = null;

      // Auto-restart with backoff (prevents rapid restart loops that feel like "reloading")
      if (shouldRestartRef.current && continuous) {
        const delay = Math.min(restartDelayMsRef.current, 2000);
        restartDelayMsRef.current = Math.min(Math.round(restartDelayMsRef.current * 1.5), 2000);

        console.log(`Restarting speech recognition in ${delay}ms...`);
        restartTimeoutRef.current = window.setTimeout(() => {
          if (shouldRestartRef.current) {
            startListening();
          }
        }, delay);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition:", e);
      setError("Failed to start speech recognition");
    }
  }, [isSupported, continuous, checkForKeywords, onKeywordDetected]);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;

    if (restartTimeoutRef.current) {
      window.clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }

    restartDelayMsRef.current = 200;
    lastDetectedRef.current = null;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    setIsListening(false);
    setTranscript("");
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false;

      if (restartTimeoutRef.current) {
        window.clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    startListening,
    stopListening,
    error,
  };
};
