import { Audio } from 'expo-av';
import { useRef, useCallback, useState } from 'react';
import { File, Paths } from 'expo-file-system';

export function useAudioPlayer() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const currentFileRef = useRef<File | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  /** Unload current sound and delete the temp file. */
  const cleanup = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // Already unloaded
      }
      soundRef.current = null;
    }
    if (currentFileRef.current) {
      try {
        currentFileRef.current.delete();
      } catch {
        // File may already be gone
      }
      currentFileRef.current = null;
    }
  }, []);

  const playBase64Audio = useCallback(async (base64Wav: string, messageId?: string) => {
    // Clean up previous playback and temp file
    await cleanup();

    // If tapping the same message that's playing, just stop
    if (messageId && messageId === playingId) {
      setPlayingId(null);
      return;
    }

    const file = new File(Paths.cache, `tts_${Date.now()}.wav`);
    const binaryString = atob(base64Wav);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    file.write(bytes);
    currentFileRef.current = file;

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });

    const { sound } = await Audio.Sound.createAsync({ uri: file.uri });
    soundRef.current = sound;
    setPlayingId(messageId ?? 'unknown');

    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        setPlayingId(null);
        // Clean up temp file after playback finishes
        cleanup();
      }
    });

    await sound.playAsync();
  }, [playingId, cleanup]);

  const stop = useCallback(async () => {
    await cleanup();
    setPlayingId(null);
  }, [cleanup]);

  return { playBase64Audio, stop, playingId };
}
