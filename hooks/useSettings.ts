import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY_STORAGE = 'mozhi_api_key';
const LANG_A_STORAGE = 'mozhi_lang_a';
const LANG_B_STORAGE = 'mozhi_lang_b';
const TRANSLATE_MODE_STORAGE = 'mozhi_translate_mode';
const TTS_GENDER_STORAGE = 'mozhi_tts_gender';
const TRANSLATE_MODEL_STORAGE = 'mozhi_translate_model';

export type TranslateMode = 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
export type TTSGender = 'Male' | 'Female';
export type TranslateModel = 'sarvam-translate:v1' | 'mayura:v1';

interface SettingsContextValue {
  apiKey: string;
  setApiKey: (key: string) => Promise<void>;
  personALang: string;
  personBLang: string;
  setPersonALang: (code: string) => void;
  setPersonBLang: (code: string) => void;
  translateMode: TranslateMode;
  setTranslateMode: (mode: TranslateMode) => void;
  ttsGender: TTSGender;
  setTTSGender: (gender: TTSGender) => void;
  loaded: boolean;
}

const SettingsContext = createContext<SettingsContextValue>({
  apiKey: '',
  setApiKey: async () => {},
  personALang: 'ta-IN',
  personBLang: 'hi-IN',
  setPersonALang: () => {},
  setPersonBLang: () => {},
  translateMode: 'formal',
  setTranslateMode: () => {},
  ttsGender: 'Male',
  setTTSGender: () => {},
  loaded: false,
});

export function useSettingsProvider() {
  const [apiKey, setApiKeyState] = useState('');
  const [personALang, setPersonALangState] = useState('ta-IN');
  const [personBLang, setPersonBLangState] = useState('hi-IN');
  const [translateMode, setTranslateModeState] = useState<TranslateMode>('formal');
  const [ttsGender, setTTSGenderState] = useState<TTSGender>('Male');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(API_KEY_STORAGE),
      AsyncStorage.getItem(LANG_A_STORAGE),
      AsyncStorage.getItem(LANG_B_STORAGE),
      AsyncStorage.getItem(TRANSLATE_MODE_STORAGE),
      AsyncStorage.getItem(TTS_GENDER_STORAGE),
    ]).then(([key, langA, langB, mode, gender]) => {
      if (key) setApiKeyState(key);
      if (langA) setPersonALangState(langA);
      if (langB) setPersonBLangState(langB);
      if (mode) setTranslateModeState(mode as TranslateMode);
      if (gender) setTTSGenderState(gender as TTSGender);
      setLoaded(true);
    });
  }, []);

  const setApiKey = useCallback(async (key: string) => {
    setApiKeyState(key);
    await AsyncStorage.setItem(API_KEY_STORAGE, key);
  }, []);

  const setPersonALang = useCallback((code: string) => {
    setPersonALangState(code);
    AsyncStorage.setItem(LANG_A_STORAGE, code);
  }, []);

  const setPersonBLang = useCallback((code: string) => {
    setPersonBLangState(code);
    AsyncStorage.setItem(LANG_B_STORAGE, code);
  }, []);

  const setTranslateMode = useCallback((mode: TranslateMode) => {
    setTranslateModeState(mode);
    AsyncStorage.setItem(TRANSLATE_MODE_STORAGE, mode);
  }, []);

  const setTTSGender = useCallback((gender: TTSGender) => {
    setTTSGenderState(gender);
    AsyncStorage.setItem(TTS_GENDER_STORAGE, gender);
  }, []);

  return {
    apiKey, setApiKey,
    personALang, personBLang, setPersonALang, setPersonBLang,
    translateMode, setTranslateMode,
    ttsGender, setTTSGender,
    loaded,
  };
}

export const SettingsProvider = SettingsContext.Provider;

export function useSettings() {
  return useContext(SettingsContext);
}
