
import { useState, useRef, useCallback, useEffect } from 'react';

type RecordingStatus = 'idle' | 'permission-requested' | 'recording' | 'stopped' | 'error';

const MAX_RECORDING_TIME_MS = 30000;

interface RecorderState {
  status: RecordingStatus;
  audioBlob: Blob | null;
  error: string | null;
  stream: MediaStream | null;
}

export const useRecorder = () => {
  const [recorderState, setRecorderState] = useState<RecorderState>({
    status: 'idle',
    audioBlob: null,
    error: null,
    stream: null,
  });
  const [duration, setDuration] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const stopTimeoutRef = useRef<number | null>(null);

  const cleanupTimers = useCallback(() => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }
    if (stopTimeoutRef.current) {
        clearTimeout(stopTimeoutRef.current);
        stopTimeoutRef.current = null;
    }
  }, []);

  // This effect is crucial for cleaning up the media stream and timers when the component unmounts.
  useEffect(() => {
    return () => {
      recorderState.stream?.getTracks().forEach(track => track.stop());
      cleanupTimers();
    };
  }, [recorderState.stream, cleanupTimers]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    cleanupTimers();
  }, [cleanupTimers]);

  const resetRecording = useCallback(() => {
    cleanupTimers();
    setDuration(0);
    setRecorderState(prev => {
        prev.stream?.getTracks().forEach(track => track.stop());
        return { status: 'idle', audioBlob: null, error: null, stream: null };
    });
  }, [cleanupTimers]);

  const startRecording = useCallback(async () => {
    resetRecording();
    setRecorderState(prev => ({...prev, status: 'permission-requested' }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setDuration(0);
      setRecorderState(prev => ({ ...prev, status: 'recording', stream }));

      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setRecorderState(prev => {
          prev.stream?.getTracks().forEach(track => track.stop());
          return { ...prev, status: 'stopped', audioBlob, stream: null };
        });
        cleanupTimers();
      };

      mediaRecorderRef.current.start();
      
      stopTimeoutRef.current = window.setTimeout(stopRecording, MAX_RECORDING_TIME_MS);
      timerRef.current = window.setInterval(() => {
          setDuration(d => d + 1);
      }, 1000);

    } catch (err) {
      console.error('Error accessing microphone:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      let friendlyError = `Could not start recording: ${errorMessage}`;
      if (errorMessage.includes('Permission denied') || errorMessage.includes('permission denied')) {
        friendlyError = 'Microphone permission denied. Please enable it in your browser settings.';
      }
      setRecorderState({ status: 'error', audioBlob: null, error: friendlyError, stream: null });
    }
  }, [stopRecording, resetRecording]);

  return { ...recorderState, duration, startRecording, stopRecording, resetRecording };
};
