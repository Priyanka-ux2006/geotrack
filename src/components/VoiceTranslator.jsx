import { useRef, useState } from 'react';
import { ArrowLeftRight, Languages, Mic, MicOff, Volume2 } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', speech: 'en-US', label: 'English' },
  { code: 'hi', speech: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'bn', speech: 'bn-IN', label: 'Bengali (বাংলা)' },
  { code: 'ta', speech: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'te', speech: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'mr', speech: 'mr-IN', label: 'Marathi (मराठी)' },
  { code: 'es', speech: 'es-ES', label: 'Spanish' },
  { code: 'fr', speech: 'fr-FR', label: 'French' },
  { code: 'de', speech: 'de-DE', label: 'German' },
  { code: 'ja', speech: 'ja-JP', label: 'Japanese' },
  { code: 'zh', speech: 'zh-CN', label: 'Chinese' },
  { code: 'ko', speech: 'ko-KR', label: 'Korean' },
  { code: 'ar', speech: 'ar-SA', label: 'Arabic' },
  { code: 'ru', speech: 'ru-RU', label: 'Russian' },
  { code: 'pt', speech: 'pt-BR', label: 'Portuguese' },
  { code: 'it', speech: 'it-IT', label: 'Italian' },
];

export default function VoiceTranslator() {
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('hi');
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  async function translateText(text, from = sourceLang, to = targetLang) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        trimmed
      )}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Translation service unavailable.');
      const data = await res.json();
      const result = data?.responseData?.translatedText;
      if (!result) throw new Error('No translation returned.');
      setTranslatedText(result);
    } catch (err) {
      setError(err.message || 'Unable to translate right now.');
    } finally {
      setLoading(false);
    }
  }

  function toggleListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. Please use Chrome or Edge, or type below.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    setError('');
    const langObj = LANGUAGES.find((l) => l.code === sourceLang) || LANGUAGES[0];
    const recognition = new SpeechRecognition();
    recognition.lang = langObj.speech;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (e) => {
      setListening(false);
      if (e.error !== 'aborted') {
        setError(`Microphone error: ${e.error}. Please allow microphone permissions.`);
      }
    };
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        setInputText(spoken);
        translateText(spoken, sourceLang, targetLang);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  function speakTranslation() {
    if (!translatedText || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(translatedText);
    const langObj = LANGUAGES.find((l) => l.code === targetLang);
    utter.lang = langObj?.speech || targetLang;
    window.speechSynthesis.speak(utter);
  }

  function swapLanguages() {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setInputText(translatedText);
    setTranslatedText(inputText);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Languages size={26} />
            Voice Translator for Tourists
          </h1>
          <p className="page-subtitle">
            Speak or type in any supported language and translate instantly with audio playback
          </p>
        </div>
      </div>

      <div className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <select
            className="text-input"
            style={{ maxWidth: 220 }}
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            aria-label="Speak language"
          >
            {LANGUAGES.map((l) => (
              <option key={`src-${l.code}`} value={l.code}>
                From: {l.label}
              </option>
            ))}
          </select>

          <button type="button" className="icon-btn" onClick={swapLanguages} title="Swap languages">
            <ArrowLeftRight size={15} />
          </button>

          <select
            className="text-input"
            style={{ maxWidth: 220 }}
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            aria-label="Translate to language"
          >
            {LANGUAGES.map((l) => (
              <option key={`tgt-${l.code}`} value={l.code}>
                To: {l.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`icon-btn ${listening ? '' : 'icon-btn-primary'}`}
            style={listening ? { background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' } : undefined}
            onClick={toggleListening}
          >
            {listening ? <MicOff size={15} /> : <Mic size={15} />}
            {listening ? 'Stop Listening' : 'Speak'}
          </button>
        </div>

        {error && (
          <div className="banner banner-error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <div className="grid-2">
          <div className="stat-card" style={{ boxShadow: 'none' }}>
            <div className="stat-label">Spoken / Input Text</div>
            <textarea
              className="text-input"
              style={{ minHeight: 130, padding: 12, resize: 'vertical' }}
              placeholder="Tap Speak and talk into your microphone, or type a phrase here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn icon-btn-primary"
              onClick={() => translateText(inputText)}
              disabled={loading || !inputText.trim()}
              style={{ width: 'fit-content' }}
            >
              {loading ? 'Translating...' : 'Translate'}
            </button>
          </div>

          <div className="stat-card" style={{ boxShadow: 'none' }}>
            <div className="stat-label">
              <span>Translated Output</span>
              {translatedText && (
                <button type="button" className="icon-btn" onClick={speakTranslation}>
                  <Volume2 size={14} /> Listen
                </button>
              )}
            </div>
            <div
              style={{
                minHeight: 130,
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                fontSize: '1.05rem',
                color: translatedText ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {translatedText || 'Your translation will appear here...'}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
