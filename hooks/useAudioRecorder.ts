import { Audio } from 'expo-av';
import { useState, useRef, useCallback, useEffect } from 'react';
import { File } from 'expo-file-system';

/** 16kHz mono 16-bit PCM in a WAV container — what Sarvam WebSocket needs. */
const WAV_RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: true,
  android: {
    extension: '.wav',
    outputFormat: Audio.AndroidOutputFormat.DEFAULT,
    audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {},
};

/** How long each micro-segment lasts before we harvest its PCM bytes. */
const SEGMENT_MS = 1000;

/** Standard WAV header is 44 bytes — we strip it to get raw PCM. */
const WAV_HEADER_SIZE = 44;

interface UseStreamingRecorderOptions {
  /** Called with raw PCM bytes (16-bit LE, mono, 16 kHz) after each segment. */
  onAudioData: (pcm: Uint8Array) => void;
}

/**
 * Records audio in short WAV segments and delivers raw PCM bytes via callback.
 * Designed to feed a WebSocket STT stream continuously.
 */
export function useStreamingRecorder({ onAudioData }: UseStreamingRecorderOptions) {
  const [isListening, setIsListening] = useState(false);
  const [meterLevel, setMeterLevel] = useState(0); // 0-1 normalized
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const meterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isListeningRef = useRef(false);
  const isProcessingRef = useRef(false);
  const onAudioDataRef = useRef(onAudioData);

  useEffect(() => {
    onAudioDataRef.current = onAudioData;
  }, [onAudioData]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (meterTimerRef.current) clearInterval(meterTimerRef.current);
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  /** Read a WAV file as raw bytes. */
  const readWavFromFile = useCallback(async (uri: string): Promise<Uint8Array | null> => {
    try {
      // uri is like file:///path/to/recording.wav — File accepts file:/// URIs
      const file = new File(uri);
      const bytes = await file.bytes();
      if (bytes.length <= WAV_HEADER_SIZE) return null;
      return bytes;
    } catch (err) {
      __DEV__ && console.error('Failed to read WAV from file:', err);
      return null;
    }
  }, []);

  /** Stop current segment, extract PCM, send it, start next segment. */
  const harvestAndContinue = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    try {
      const recording = recordingRef.current;
      recordingRef.current = null;

      if (recording) {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        if (uri) {
          const wav = await readWavFromFile(uri);
          if (wav && wav.length > 0) {
            onAudioDataRef.current?.(wav);
          }
        }
      }
    } catch (err) {
      __DEV__ && console.error('Failed to harvest segment:', err);
    } finally {
      isProcessingRef.current = false;
      if (isListeningRef.current) {
        startNewSegment();
      }
    }
  }, [readWavFromFile]);

  /** Start a fresh 1-second recording segment. */
  const startNewSegment = useCallback(async () => {
    if (!isListeningRef.current || isProcessingRef.current) return;

    try {
      if (recordingRef.current) {
        try { await recordingRef.current.stopAndUnloadAsync(); } catch { /* already unloaded */ }
        recordingRef.current = null;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(WAV_RECORDING_OPTIONS);
      await recording.startAsync();
      recordingRef.current = recording;

      timerRef.current = setTimeout(() => {
        if (isListeningRef.current) {
          harvestAndContinue();
        }
      }, SEGMENT_MS);
    } catch (err) {
      __DEV__ && console.error('Failed to start segment:', err);
      if (isListeningRef.current) {
        timerRef.current = setTimeout(startNewSegment, 300);
      }
    }
  }, [harvestAndContinue]);

  const startListening = useCallback(async () => {
    const { granted } = await Audio.requestPermissionsAsync();
    if (!granted) throw new Error('Microphone permission not granted');
    setIsListening(true);
    isListeningRef.current = true;
    await startNewSegment();

    // Poll metering every 100ms
    meterTimerRef.current = setInterval(async () => {
      const rec = recordingRef.current;
      if (!rec) return;
      try {
        const status = await rec.getStatusAsync();
        if (status.isRecording && status.metering != null) {
          // metering is in dB (typically -160 to 0), normalize to 0-1
          const db = Math.max(-60, Math.min(0, status.metering));
          const normalized = (db + 60) / 60;
          setMeterLevel(normalized);
        }
      } catch { /* recording may have stopped */ }
    }, 100);
  }, [startNewSegment]);

  const stopListening = useCallback(async () => {
    setIsListening(false);
    isListeningRef.current = false;
    setMeterLevel(0);

    if (meterTimerRef.current) {
      clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Harvest the final segment
    if (recordingRef.current) {
      try {
        const recording = recordingRef.current;
        recordingRef.current = null;
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        if (uri) {
          const wav = await readWavFromFile(uri);
          if (wav && wav.length > 0) {
            onAudioDataRef.current?.(wav);
          }
        }
      } catch { /* final segment may already be unloaded */ }
    }

    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
  }, [readWavFromFile]);

  const toggleListening = useCallback(async () => {
    if (isListening) {
      await stopListening();
    } else {
      await startListening();
    }
  }, [isListening, startListening, stopListening]);

  return { isListening, toggleListening, stopListening, startListening, meterLevel };
}

