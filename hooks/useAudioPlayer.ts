import { Audio } from 'expo-av';
import { useRef, useCallback, useState } from 'react';
import { File, Paths } from 'expo-file-system';

export function useAudioPlayer() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const playBase64Audio = useCallback(async (base64Wav: string, messageId?: string) => {
    // Stop any current playback
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }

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
      }
    });

    await sound.playAsync();
  }, [playingId]);

  const stop = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      setPlayingId(null);
    }
  }, []);

  return { playBase64Audio, stop, playingId };
}
