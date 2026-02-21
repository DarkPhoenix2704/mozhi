import { useState, useCallback, useRef, useEffect } from 'react';
import { Alert } from 'react-native';
import { SarvamSTTStream } from '@/services/sarvam/stt-stream';
import { createSarvamClient } from '@/services/sarvam/client';
import { translate } from '@/services/sarvam/translate';
import { textToSpeech } from '@/services/sarvam/tts';
import { getLanguageByCode } from '@/constants/languages';
import { useStreamingRecorder } from '@/hooks/useAudioRecorder';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { saveConversation, type SavedConversation } from '@/services/storage';
import { generateConversationTitle } from '@/services/sarvam/generate-title';
import type { ConversationMessage } from '@/services/sarvam/types';

interface ConversationOptions {
  apiKey: string;
  initialLangA: string;
  initialLangB: string;
  onLangAChange?: (code: string) => void;
  onLangBChange?: (code: string) => void;
  translateMode?: string;
  ttsGender?: string;
}

export function useConversation({
  apiKey,
  initialLangA,
  initialLangB,
  onLangAChange,
  onLangBChange,
  translateMode,
  ttsGender,
}: ConversationOptions) {
  const [conversationId, setConversationId] = useState(() => Date.now().toString());
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [personATarget, setPersonATargetState] = useState(initialLangA);
  const [personBTarget, setPersonBTargetState] = useState(initialLangB);
  const [personADetected, setPersonADetected] = useState('');
  const [personBDetected, setPersonBDetected] = useState('');
  const [isProcessingA, setIsProcessingA] = useState(false);
  const [isProcessingB, setIsProcessingB] = useState(false);
  const [partialTranscriptA, setPartialTranscriptA] = useState('');
  const [partialTranscriptB, setPartialTranscriptB] = useState('');
  const [errorA, setErrorA] = useState<string | null>(null);
  const [errorB, setErrorB] = useState<string | null>(null);

  const clientRef = useRef(createSarvamClient(apiKey));
  const personATargetRef = useRef(personATarget);
  const personBTargetRef = useRef(personBTarget);
  const streamARef = useRef<SarvamSTTStream | null>(null);
  const streamBRef = useRef<SarvamSTTStream | null>(null);

  const translateModeRef = useRef(translateMode);
  const ttsGenderRef = useRef(ttsGender);
  useEffect(() => { personATargetRef.current = personATarget; }, [personATarget]);
  useEffect(() => { personBTargetRef.current = personBTarget; }, [personBTarget]);
  useEffect(() => { translateModeRef.current = translateMode; }, [translateMode]);
  useEffect(() => { ttsGenderRef.current = ttsGender; }, [ttsGender]);

  // Keep refs for onLangChange callbacks
  const onLangAChangeRef = useRef(onLangAChange);
  const onLangBChangeRef = useRef(onLangBChange);
  useEffect(() => { onLangAChangeRef.current = onLangAChange; }, [onLangAChange]);
  useEffect(() => { onLangBChangeRef.current = onLangBChange; }, [onLangBChange]);

  if (clientRef.current.apiKey !== apiKey) {
    clientRef.current = createSarvamClient(apiKey);
  }

  // Clean up streams on unmount
  useEffect(() => {
    return () => {
      streamARef.current?.close();
      streamBRef.current?.close();
    };
  }, []);

  // Auto-save conversation when messages change
  const createdAtRef = useRef(Date.now());
  const titleRef = useRef<string | undefined>(undefined);
  const titleGeneratedRef = useRef(false);

  useEffect(() => {
    if (messages.length === 0) return;

    const saveCurrent = () => {
      const conv: SavedConversation = {
        id: conversationId,
        createdAt: createdAtRef.current,
        updatedAt: Date.now(),
        langA: personATarget,
        langB: personBTarget,
        title: titleRef.current,
        messages,
      };
      saveConversation(conv);
    };

    // Save immediately with current title (may be undefined)
    saveCurrent();

    // Generate AI title after 2nd message (enough context), only once per conversation
    if (messages.length >= 2 && !titleGeneratedRef.current) {
      titleGeneratedRef.current = true;
      generateConversationTitle(clientRef.current, messages)
        .then((title) => {
          titleRef.current = title;
          saveCurrent(); // Re-save with AI title
        })
        .catch(() => {
          // Fallback: use first message text
          if (!titleRef.current) {
            titleRef.current = messages[0].originalText.trim().slice(0, 40);
            saveCurrent();
          }
        });
    }
  }, [messages, conversationId, personATarget, personBTarget]);

  const setPersonATarget = useCallback((code: string) => {
    setPersonATargetState(code);
    onLangAChangeRef.current?.(code);
  }, []);

  const setPersonBTarget = useCallback((code: string) => {
    setPersonBTargetState(code);
    onLangBChangeRef.current?.(code);
  }, []);

  /** Process a final transcript: translate → TTS → add message. */
  const processFinalTranscript = useCallback(
    async (
      speaker: 'A' | 'B',
      transcript: string,
      detectedLang: string,
    ) => {
      const setProcessing = speaker === 'A' ? setIsProcessingA : setIsProcessingB;
      const setError = speaker === 'A' ? setErrorA : setErrorB;
      setProcessing(true);
      setError(null);

      try {
        const targetLang = speaker === 'A' ? personATargetRef.current : personBTargetRef.current;
        const client = clientRef.current;
        const sourceLang = detectedLang || 'unknown';

        // Translate (skip if same language)
        let translatedText = transcript;
        if (sourceLang !== targetLang) {
          const mode = translateModeRef.current;
          const result = await translate(client, {
            input: transcript,
            source_language_code: sourceLang,
            target_language_code: targetLang,
            ...(mode && mode !== 'formal' ? { model: 'mayura:v1', mode } : {}),
          });
          translatedText = result.translated_text;
        }

        // TTS (if supported)
        let ttsAudioBase64: string | undefined;
        const targetLangInfo = getLanguageByCode(targetLang);
        if (targetLangInfo?.ttsSupported) {
          const ttsSpeaker = ttsGenderRef.current === 'Female' ? 'ritu' : 'shubh';
          try {
            const ttsResult = await textToSpeech(client, {
              text: translatedText,
              target_language_code: targetLang,
              speaker: ttsSpeaker,
            });
            ttsAudioBase64 = ttsResult.audios?.[0];
          } catch (ttsErr) {
            // TTS failure is non-fatal — still show the translation
            if (__DEV__) console.warn('TTS failed:', ttsErr);
          }
        }

        const msg: ConversationMessage = {
          id: Date.now().toString(),
          speaker,
          originalText: transcript,
          originalLanguage: sourceLang,
          translatedText,
          translatedLanguage: targetLang,
          ttsAudioBase64,
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, msg]);
        return msg;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Translation failed';
        setError(message);
        Alert.alert('Translation Error', message);
        return undefined;
      } finally {
        setProcessing(false);
      }
    },
    [],
  );

  const audioPlayer = useAudioPlayer();

  /** Open a WebSocket STT stream for the given speaker. */
  const openStream = useCallback(
    (speaker: 'A' | 'B') => {
      const streamRef = speaker === 'A' ? streamARef : streamBRef;
      const setPartial = speaker === 'A' ? setPartialTranscriptA : setPartialTranscriptB;
      const setDetected = speaker === 'A' ? setPersonADetected : setPersonBDetected;

      // Close existing stream if any
      streamRef.current?.close();

      // Track the latest detected language for this session
      let sessionLang = '';

      const stream = new SarvamSTTStream(
        { apiKey },
        {
          onTranscript: (text, isFinal, languageCode) => {
            if (languageCode) {
              sessionLang = languageCode;
              setDetected(languageCode);
            }

            if (isFinal) {
              setPartial('');
              if (text.trim().length > 0) {
                processFinalTranscript(speaker, text, sessionLang).then((msg) => {
                  if (msg?.ttsAudioBase64) {
                    audioPlayer.playBase64Audio(msg.ttsAudioBase64);
                  }
                });
              }
            } else {
              setPartial(text);
            }
          },
          onSpeechEnd: () => {
            // VAD detected end of speech — could trigger processing
            // The server will send a final transcript automatically
          },
          onError: (err) => {
            if (__DEV__) console.error(`STT stream error (${speaker}):`, err);
            const setError = speaker === 'A' ? setErrorA : setErrorB;
            setError(err.message);
            Alert.alert('Speech Recognition Error', err.message);
          },
          onClose: () => {
            streamRef.current = null;
          },
        },
      );

      streamRef.current = stream;
      return stream;
    },
    [apiKey, processFinalTranscript, audioPlayer],
  );

  /** Close a speaker's STT stream. */
  const closeStream = useCallback((speaker: 'A' | 'B') => {
    const streamRef = speaker === 'A' ? streamARef : streamBRef;
    const setPartial = speaker === 'A' ? setPartialTranscriptA : setPartialTranscriptB;
    streamRef.current?.close();
    streamRef.current = null;
    setPartial('');
  }, []);

  // Audio data handlers — pipe PCM bytes into the WebSocket
  const handleAudioDataA = useCallback((pcm: Uint8Array) => {
    streamARef.current?.sendAudio(pcm);
  }, []);

  const handleAudioDataB = useCallback((pcm: Uint8Array) => {
    streamBRef.current?.sendAudio(pcm);
  }, []);

  // Streaming recorders for each speaker
  const recorderA = useStreamingRecorder({ onAudioData: handleAudioDataA });
  const recorderB = useStreamingRecorder({ onAudioData: handleAudioDataB });

  /** Toggle recording for a speaker: open stream + start recording, or stop both. */
  const toggleSpeaker = useCallback(
    async (speaker: 'A' | 'B') => {
      const recorder = speaker === 'A' ? recorderA : recorderB;

      if (recorder.isListening) {
        // Stop recording and gracefully close stream after final transcript
        const streamRef = speaker === 'A' ? streamARef : streamBRef;
        await recorder.stopListening();
        streamRef.current?.flushAndClose();
      } else {
        // Start: open stream first, then start recording
        openStream(speaker);
        await recorder.startListening();
      }
    },
    [recorderA, recorderB, openStream, closeStream],
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const resetConversation = useCallback(() => {
    // Close any open streams
    streamARef.current?.close();
    streamBRef.current?.close();
    streamARef.current = null;
    streamBRef.current = null;

    // Stop recorders if active
    if (recorderA.isListening) recorderA.stopListening();
    if (recorderB.isListening) recorderB.stopListening();

    // Reset all conversation state
    setMessages([]);
    setPersonADetected('');
    setPersonBDetected('');
    setPartialTranscriptA('');
    setPartialTranscriptB('');
    setIsProcessingA(false);
    setIsProcessingB(false);
    setErrorA(null);
    setErrorB(null);
    titleRef.current = undefined;
    titleGeneratedRef.current = false;
    createdAtRef.current = Date.now();
    setConversationId(Date.now().toString());
  }, [recorderA, recorderB]);

  return {
    messages,
    personATarget,
    personBTarget,
    setPersonATarget,
    setPersonBTarget,
    personADetected,
    personBDetected,
    isProcessingA,
    isProcessingB,
    partialTranscriptA,
    partialTranscriptB,
    recorderA,
    recorderB,
    toggleSpeakerA: useCallback(() => toggleSpeaker('A'), [toggleSpeaker]),
    toggleSpeakerB: useCallback(() => toggleSpeaker('B'), [toggleSpeaker]),
    clearMessages,
    resetConversation,
    errorA,
    errorB,
    meterLevelA: recorderA.meterLevel,
    meterLevelB: recorderB.meterLevel,
  };
}
