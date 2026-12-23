import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { api, friendlyError } from '../lib/api.js';
import { canListen, listen, listenLang, speak, speechLang, stopSpeaking } from '../lib/speech.js';

export const TRANSLATE_LANGUAGES = [
  ['en', 'English'],
  ['hi', 'Hindi'],
  ['te', 'Telugu'],
  ['ta', 'Tamil'],
  ['kn', 'Kannada'],
  ['ml', 'Malayalam'],
  ['mr', 'Marathi'],
  ['bn', 'Bengali'],
  ['gu', 'Gujarati'],
  ['pa', 'Punjabi'],
  ['or', 'Odia'],
  ['ur', 'Urdu'],
  ['as', 'Assamese'],
  ['fr', 'French'],
  ['de', 'German'],
  ['es', 'Spanish'],
  ['ar', 'Arabic'],
  ['zh', 'Chinese'],
  ['ja', 'Japanese'],
];

const MAX_CHARS = 4000;
const SAMPLE = 'Good morning! I am studying computer science at college. Could you please explain this topic once more?';

function languageName(code) {
  return TRANSLATE_LANGUAGES.find(([c]) => c === code)?.[1] || code;
}

function detectedName(result) {
  return result?.detected_language || result?.source_language || languageName(result?.source || '');
}

export default function Translator() {
  const [source, setSource] = useState('auto');
  const [target, setTarget] = useState('hi');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState('en');
  const [listeningLang, setListeningLang] = useState('en');
  const [voiceNote, setVoiceNote] = useState('');
  const outputRef = useRef(null);
  const stopListenRef = useRef(null);

  const overLimit = text.length > MAX_CHARS;
  const sameLanguage = source !== 'auto' && source === target;
  const spokenCode = source === 'auto' ? voiceLang : source;

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (stopListenRef.current) stopListenRef.current();
    };
  }, []);

  function stopListening() {
    if (stopListenRef.current) {
      stopListenRef.current();
      stopListenRef.current = null;
    }
    setListening(false);
  }

  function toggleListen() {
    if (listening) {
      stopListening();
      return;
    }
    if (!canListen()) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type your text.');
      return;
    }
    setError('');
    setVoiceNote('');
    stopSpeaking();
    setSpeaking(false);
    const base = text.trim() ? `${text.replace(/\s+$/, '')} ` : '';
    setListeningLang(spokenCode);
    setListening(true);
    stopListenRef.current = listen({
      lang: listenLang(spokenCode),
      onTranscript: (transcript) => {
        setText(base + transcript);
        setResult(null);
      },
      onError: (err) => setError(err.message),
      onNotice: (notice) => {
        if (notice?.type === 'lang-fallback') {
          const fromCode = String(notice.from || '').split('-')[0];
          setListeningLang(String(notice.to || 'en-IN').split('-')[0]);
          setVoiceNote(
            `Voice input for ${languageName(fromCode)} is not available in this browser, so it is listening in English instead. Pick another “From” language or type the text.`
          );
        }
      },
      onEnd: () => {
        setListening(false);
        stopListenRef.current = null;
      },
    });
  }

  function changeVoiceLang(value) {
    stopListening();
    setVoiceLang(value);
    setVoiceNote('');
  }

  function changeSource(value) {
    stopListening();
    setSource(value);
    setVoiceNote('');
    setResult(null);
  }

  function changeTarget(value) {
    setTarget(value);
    setResult(null);
  }

  async function handleTranslate() {
    if (loading) return;
    stopListening();
    if (!text.trim()) {
      setError('Type or paste some text to translate.');
      return;
    }
    if (overLimit) {
      setError(`That text is ${text.length} characters. Please translate it in parts of up to ${MAX_CHARS} characters.`);
      return;
    }
    if (sameLanguage) {
      setError('Pick two different languages to translate between.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.translate({ text, source, target });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSwap() {
    if (loading) return;
    stopListening();
    const nextTarget = source === 'auto' ? result?.source || 'en' : source;
    const nextSource = target;
    stopSpeaking();
    setSpeaking(false);
    setSource(nextSource);
    setTarget(nextTarget === nextSource ? (nextSource === 'en' ? 'hi' : 'en') : nextTarget);
    if (result?.translation) {
      setText(result.translation);
      setResult(null);
    }
    setError('');
  }

  function handleClear() {
    stopListening();
    stopSpeaking();
    setSpeaking(false);
    setText('');
    setResult(null);
    setError('');
    setVoiceNote('');
    setCopied(false);
  }

  function useSample() {
    stopListening();
    stopSpeaking();
    setSpeaking(false);
    setText(SAMPLE);
    setResult(null);
    setError('');
    setVoiceNote('');
  }

  async function handleCopy() {
    if (!result?.translation) return;
    try {
      await navigator.clipboard.writeText(result.translation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Could not copy automatically. Select the text and copy it instead.');
    }
  }

  function handleSpeak() {
    if (!result?.translation) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    try {
      setSpeaking(true);
      speak(result.translation, {
        lang: speechLang(result.target),
        onEnd: () => setSpeaking(false),
        onError: (err) => {
          setSpeaking(false);
          setError(err.message);
        },
      });
    } catch (err) {
      setSpeaking(false);
      setError(err.message);
    }
  }

  return (
    <div className="page-translator">
      <PageHead
        kicker="Translator"
        title="Translate directly between 19 languages"
        lede="Type or paste text, pick the languages, and get a direct translation — auto-detect can work out the source language for you."
      />

      <div className="translator-grid">
        <section className="card translator-card">
          <div className="translator-langs">
            <label className="translator-lang">
              <span className="field-label">From</span>
              <select value={source} onChange={(e) => changeSource(e.target.value)} aria-label="Source language">
                <option value="auto">Auto-detect</option>
                {TRANSLATE_LANGUAGES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="icon-btn translator-swap"
              onClick={handleSwap}
              aria-label="Swap languages"
              title="Swap languages"
            >
              <Icon name="refresh" size={18} />
            </button>
            <label className="translator-lang">
              <span className="field-label">To</span>
              <select value={target} onChange={(e) => changeTarget(e.target.value)} aria-label="Target language">
                {TRANSLATE_LANGUAGES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="translator-input-head">
            <label htmlFor="translator-text" className="field-label">
              Text to translate
            </label>
            <span className={`counter${overLimit ? ' over' : ''}`}>
              {text.length} / {MAX_CHARS}
            </span>
          </div>
          <textarea
            id="translator-text"
            className="translator-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste text here, then press Translate."
            rows={7}
            maxLength={MAX_CHARS + 200}
            aria-describedby="translator-note"
          />

          {error ? (
            <p className="notice-warn" role="alert">
              {error}
            </p>
          ) : null}

          {voiceNote ? (
            <p className="notice-warn" role="status">
              {voiceNote}
            </p>
          ) : null}

          <div className="translator-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={handleTranslate} disabled={loading || overLimit || !text.trim()}>
              {loading ? <span className="spinner" aria-hidden="true" /> : <Icon name="languages" size={16} />}
              {loading ? 'Translating…' : 'Translate'}
            </button>
            <button type="button" className="btn btn-outline" onClick={toggleListen} disabled={loading}>
              <Icon name="mic" size={16} /> {listening ? 'Stop listening' : 'Voice input'}
            </button>
            {source === 'auto' ? (
              <label className="translator-voice-lang">
                <span className="field-label">Speak in</span>
                <select
                  value={voiceLang}
                  onChange={(e) => changeVoiceLang(e.target.value)}
                  aria-label="Voice input language"
                  disabled={loading}
                >
                  {TRANSLATE_LANGUAGES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button type="button" className="btn btn-ghost" onClick={useSample} disabled={loading}>
              Try a sample
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleClear} disabled={loading || (!text && !result)}>
              Clear
            </button>
          </div>

          {listening ? (
            <p className="field-note listening" role="status">
              <span className="pulse-dot" aria-hidden="true" /> Listening in {languageName(listeningLang)}… speak now, then press “Stop listening”.
            </p>
          ) : null}

          <p className="field-note" id="translator-note">
            <Icon name="info" size={12} /> Translations may contain errors, especially with idioms or technical terms — review the result before you
            use it.
          </p>
        </section>

        <section className="card translator-result-card" aria-live="polite">
          <div className="card-head">
            <h2 className="card-title">Translation</h2>
            {result ? (
              <span className="translator-pair">
                {detectedName(result)} <span aria-hidden="true">→</span> {result.target_language}
              </span>
            ) : null}
          </div>

          {result?.mock ? (
            <p className="notice-warn" role="note">
              Demo mode: the server is returning sample answers (LLM_MOCK) — this is not a real translation. Add an API key in server/.env to switch
              it on.
            </p>
          ) : null}

          {result ? (
            <>
              {source === 'auto' ? (
                <p className="translator-detected">
                  <Icon name="sparkle" size={13} /> Detected language: <strong>{detectedName(result)}</strong>
                </p>
              ) : null}
              <div className="translator-output" ref={outputRef} lang={result.target} tabIndex={0}>
                {result.translation}
              </div>
              {result.note ? (
                <p className="translator-note">
                  <Icon name="info" size={13} /> {result.note}
                </p>
              ) : null}
              <div className="translator-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={handleCopy}>
                  <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'Copied' : 'Copy translation'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleSpeak}
                  title={`Read the translation aloud in ${result.target_language}`}
                >
                  <Icon name="speaker" size={14} /> {speaking ? 'Stop' : 'Read aloud'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleSwap} title="Put the translation in the box and swap the languages">
                  <Icon name="refresh" size={14} /> Use as input
                </button>
              </div>
              <p className="field-note">
                <Icon name="info" size={12} /> Voice input uses your microphone; read aloud uses your browser’s {result.target_language} voice when
                one is installed, so some languages may be unavailable.
              </p>
            </>
          ) : (
            <div className="translator-empty">
              <span className="empty-icon" aria-hidden="true">
                <Icon name="languages" size={22} />
              </span>
              <p className="muted">
                {loading
                  ? 'Translating your text…'
                  : `Choose the languages and press Translate. For example: ${languageName('en')} → ${languageName('hi')}, or auto-detect → ${languageName(target)}.`}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
