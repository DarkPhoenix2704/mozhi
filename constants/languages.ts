export interface Language {
  code: string;
  name: string;
  nativeName: string;
  ttsSupported: boolean;
}

export const LANGUAGES: Language[] = [
  { code: 'en-IN', name: 'English', nativeName: 'English', ttsSupported: true },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', ttsSupported: true },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', ttsSupported: true },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', ttsSupported: true },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', ttsSupported: true },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', ttsSupported: true },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', ttsSupported: true },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', ttsSupported: true },
  { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', ttsSupported: true },
  { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', ttsSupported: true },
  { code: 'od-IN', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', ttsSupported: true },
  { code: 'as-IN', name: 'Assamese', nativeName: 'অসমীয়া', ttsSupported: false },
  { code: 'brx-IN', name: 'Bodo', nativeName: 'बड़ो', ttsSupported: false },
  { code: 'doi-IN', name: 'Dogri', nativeName: 'डोगरी', ttsSupported: false },
  { code: 'kok-IN', name: 'Konkani', nativeName: 'कोंकणी', ttsSupported: false },
  { code: 'ks-IN', name: 'Kashmiri', nativeName: 'कॉशुर', ttsSupported: false },
  { code: 'mai-IN', name: 'Maithili', nativeName: 'मैथिली', ttsSupported: false },
  { code: 'mni-IN', name: 'Manipuri', nativeName: 'মৈতৈলোন্', ttsSupported: false },
  { code: 'ne-IN', name: 'Nepali', nativeName: 'नेपाली', ttsSupported: false },
  { code: 'sa-IN', name: 'Sanskrit', nativeName: 'संस्कृतम्', ttsSupported: false },
  { code: 'sat-IN', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', ttsSupported: false },
  { code: 'sd-IN', name: 'Sindhi', nativeName: 'سنڌي', ttsSupported: false },
  { code: 'ur-IN', name: 'Urdu', nativeName: 'اردو', ttsSupported: false },
];

export function getLanguageByCode(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}
