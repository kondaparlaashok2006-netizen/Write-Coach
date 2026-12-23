import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHead, DemoBanner, ErrorBanner, Spinner } from '../components/Ui.jsx';
import { api, friendlyError } from '../lib/api.js';
import { useStore, LANGUAGES, MODES, MODE_HINTS } from '../lib/store.jsx';
import { buildSegments, buildFlaggedSegments, segmentsText, countWords, typeSlug } from '../lib/textTools.js';
import { speak, stopSpeaking, canListen, listen } from '../lib/speech.js';
import { extractTextFromFile } from '../lib/extract.js';
import { downloadReport } from '../lib/report.js';
import { uid, writingScore } from '../lib/utils.js';

const MAX_CHARS = 6000;

/** Show the original sentence with the flagged words marked, so each change is seen in context. */
function sentencePreview(sentence, original) {
  const at = original ? sentence.indexOf(original) : -1;
  if (at === -1) return sentence;
  return (
    <>
      {sentence.slice(0, at)}
      <mark className="hl-flag">{original}</mark>
      {sentence.slice(at + original.length)}
    </>
  );
}

const SAMPLE = [
  'I am agree with you that online classes are more better than offline classes.',
  'We should discuss about this in the next staff meeting.',
  'He go to college by bus every day and the information are shared on the notice board.',
].join(' ');

function DictionaryCard({ dictionary, addDictionary, removeDictionary }) {
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState('');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function submit(e) {
    e.preventDefault();
    const word = value.trim();
    if (!word) return;
    const ok = addDictionary(word);
    setMsg(ok ? `Added “${word}” — WriteCoach will leave it alone.` : 'That word is already in your dictionary.');
    if (ok) setValue('');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 3000);
  }

  return (
    <section className="card dict-card">
      <h2 className="card-title">Personal dictionary</h2>
      <p className="muted small">Names, technical terms or spellings you use on purpose. WriteCoach will not flag them.</p>
      <form className="dict-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="dict-input">
          Add a word or phrase
        </label>
        <input
          id="dict-input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. Streamlit, my college’s name"
          maxLength={60}
        />
        <button type="submit" className="btn btn-outline btn-sm" disabled={!value.trim()}>
          <Icon name="plus" size={14} /> Add
        </button>
      </form>
      {msg ? (
        <p className="field-note" role="status">
          {msg}
        </p>
      ) : null}
      {dictionary.length > 0 ? (
        <ul className="dict-list">
          {dictionary.map((w) => (
            <li key={w}>
              <span>{w}</span>
              <button type="button" onClick={() => removeDictionary(w)} aria-label={`Remove ${w} from personal dictionary`}>
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function Editor() {
  const { settings, saveSettings, dictionary, addDictionary, removeDictionary, addHistory } = useStore();

  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem('wc.draft') || '';
    } catch {
      return '';
    }
  });
  const [result, setResult] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [view, setView] = useState('corrected');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const fileRef = useRef(null);
  const stopListenRef = useRef(null);

  useEffect(() => {
    try {
      if (text) localStorage.setItem('wc.draft', text);
      else localStorage.removeItem('wc.draft');
    } catch {
      /* ignore */
    }
  }, [text]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (stopListenRef.current) stopListenRef.current();
    };
  }, []);

  const words = countWords(text);
  const overLimit = text.length > MAX_CHARS;

  const errors = result?.errors || [];
  const acceptedErrors = useMemo(() => errors.filter((e) => decisions[e.id] !== 'rejected'), [errors, decisions]);
  const afterSegments = useMemo(() => (result ? buildSegments(result.source, errors, decisions) : []), [result, errors, decisions]);
  const beforeSegments = useMemo(() => (result ? buildFlaggedSegments(result.source, errors) : []), [result, errors]);
  const finalText = useMemo(() => segmentsText(afterSegments), [afterSegments]);
  const overall = writingScore(result?.scores);

  function handleTextChange(e) {
    setText(e.target.value);
    if (result) {
      setResult(null);
      setDecisions({});
    }
    if (error) setError('');
  }

  function handleSettingChange(patch) {
    saveSettings(patch);
    if (result) {
      setResult(null);
      setDecisions({});
    }
  }

  async function handleCheck() {
    const value = text;
    if (!value.trim()) {
      setError('Paste or type some text first.');
      return;
    }
    if (value.length > MAX_CHARS) {
      setError(`That text is ${value.length} characters. Please check it in parts of up to ${MAX_CHARS} characters.`);
      return;
    }
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.analyze({ text: value, mode: settings.mode, language: settings.language, dictionary });
      const list = data.errors || [];
      setResult({ ...data, source: value });
      setDecisions(Object.fromEntries(list.map((e) => [e.id, 'accepted'])));
      setView('corrected');
      addHistory({
        id: uid('c'),
        createdAt: new Date().toISOString(),
        mode: settings.mode,
        language: settings.language,
        text: value.slice(0, 1500),
        corrected: (data.corrected || value).slice(0, 1500),
        errors: list.map((e) => ({
          id: e.id,
          index: e.index,
          original: e.original,
          fix: e.fix,
          type: e.type,
          sentence: e.sentence,
          explanation: e.explanation,
        })),
        scores: { ...(data.scores || {}), overall: writingScore(data.scores) },
        tone: data.tone,
        readability: data.readability,
        mock: Boolean(data.mock),
      });
    } catch (err) {
      setResult(null);
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSpeak() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const value = finalText || text;
    if (!value.trim()) return;
    try {
      setSpeaking(true);
      speak(value, {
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

  function toggleListen() {
    if (listening) {
      stopListenRef.current?.();
      stopListenRef.current = null;
      setListening(false);
      return;
    }
    if (!canListen()) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type your text.');
      return;
    }
    setError('');
    stopSpeaking();
    setSpeaking(false);
    const base = text.trim() ? `${text.replace(/\s+$/, '')} ` : '';
    setListening(true);
    stopListenRef.current = listen({
      onTranscript: (transcript) => {
        setText(base + transcript);
        if (result) {
          setResult(null);
          setDecisions({});
        }
      },
      onError: (err) => setError(err.message),
      onEnd: () => {
        setListening(false);
        stopListenRef.current = null;
      },
    });
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const extracted = await extractTextFromFile(file);
      const clean = extracted.replace(/\r\n/g, '\n');
      setText(clean);
      setResult(null);
      setDecisions({});
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setUploading(false);
    }
  }

  function useSample() {
    setText(SAMPLE);
    setResult(null);
    setDecisions({});
    setError('');
  }

  function clearAll() {
    if (listening) {
      stopListenRef.current?.();
      stopListenRef.current = null;
      setListening(false);
    }
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    }
    setText('');
    setResult(null);
    setDecisions({});
    setError('');
  }

  function acceptAll() {
    setDecisions(Object.fromEntries(errors.map((e) => [e.id, 'accepted'])));
  }

  function rejectAll() {
    setDecisions(Object.fromEntries(errors.map((e) => [e.id, 'rejected'])));
  }

  function handleDownload() {
    if (!result) return;
    downloadReport({
      original: result.source,
      finalText,
      errors,
      decisions,
      scores: result.scores || {},
      tone: result.tone || {},
      readability: result.readability || {},
      vocabularySuggestions: result.vocabularySuggestions || [],
      indianEnglish: result.indianEnglish || [],
      mode: settings.mode,
      language: LANGUAGES[settings.language] || 'English',
      // Demo-mode explanations are always English, so they can stay in the PDF.
      explanationsIncluded: settings.language === 'en' || Boolean(result.mock),
      date: new Date(),
    }).catch((err) => setError(err?.message || 'Could not create the PDF report. Please try again.'));
  }

  const renderAfter = () =>
    afterSegments.map((s) =>
      s.kind === 'changed' ? (
        <mark key={s.key} className="hl-add">
          {s.text}
        </mark>
      ) : (
        <span key={s.key}>{s.text}</span>
      )
    );

  return (
    <div className="page-editor">
      <PageHead
        kicker="Editor"
        title="Check your writing. Understand every change."
        lede="Paste a paragraph, an email or an exam answer. WriteCoach corrects it, explains why, and keeps every suggestion yours to accept or reject."
      />

      <div className="editor-layout">
        <div className="editor-main">
          <section className="card input-card">
            <div className="card-head">
              <h2 className="card-title">Your text</h2>
              <span className="muted small">
                {words} {words === 1 ? 'word' : 'words'} · {text.length}/{MAX_CHARS}
              </span>
            </div>

            <label className="sr-only" htmlFor="editor-text">
              Text to check
            </label>
            <textarea
              id="editor-text"
              className="editor-textarea"
              value={text}
              onChange={handleTextChange}
              placeholder="Paste an essay, an email or an answer here — or type directly. Then press “Check my writing”."
              rows={9}
              spellCheck="false"
            />
            {overLimit ? (
              <p className="field-note warn" role="alert">
                {text.length - MAX_CHARS} characters over the {MAX_CHARS} limit. Check the text in two parts.
              </p>
            ) : null}

            <div className="editor-controls">
              <div className="control-group">
                <label htmlFor="mode-select">Writing mode</label>
                <select id="mode-select" value={settings.mode} onChange={(e) => handleSettingChange({ mode: e.target.value })} disabled={loading}>
                  {Object.entries(MODES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <span className="field-hint">{MODE_HINTS[settings.mode]}</span>
              </div>
              <div className="control-group">
                <label htmlFor="lang-select">Explain mistakes in</label>
                <select
                  id="lang-select"
                  value={settings.language}
                  onChange={(e) => handleSettingChange({ language: e.target.value })}
                  disabled={loading}
                >
                  {Object.entries(LANGUAGES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <span className="field-hint">Explanations switch language; the corrected text stays in English.</span>
              </div>
            </div>

            <div className="editor-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={handleCheck} disabled={loading || uploading || overLimit}>
                {loading ? (
                  <>
                    <Spinner /> Checking…
                  </>
                ) : (
                  <>
                    <Icon name="sparkle" size={17} /> Check my writing
                  </>
                )}
              </button>
              <button type="button" className="btn btn-outline" onClick={toggleListen} disabled={loading}>
                <Icon name="mic" size={16} /> {listening ? 'Stop listening' : 'Voice input'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()} disabled={uploading || loading}>
                {uploading ? (
                  <>
                    <Spinner /> Reading file…
                  </>
                ) : (
                  <>
                    <Icon name="upload" size={16} /> PDF / Word upload
                  </>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="sr-only"
                onChange={handleFile}
                aria-label="Upload a PDF, Word or text file"
                tabIndex={-1}
              />
              <button type="button" className="btn btn-ghost" onClick={useSample} disabled={loading || uploading}>
                Try a sample
              </button>
              {text ? (
                <button type="button" className="btn btn-ghost" onClick={clearAll} disabled={loading}>
                  Clear
                </button>
              ) : null}
            </div>

            {listening ? (
              <p className="field-note listening" role="status">
                <span className="pulse-dot" aria-hidden="true" /> Listening… speak now, then press “Stop listening”.
              </p>
            ) : null}

            <p className="field-note privacy-inline">
              <Icon name="lock" size={12} /> PDF and Word (.docx) files are read on the server with pypdf and python-docx; .txt files stay in
              your browser (up to 5 MB). Only the extracted text is checked.
            </p>
          </section>

          <ErrorBanner message={error} />

          {loading && !result ? (
            <section className="card loading-card" role="status" aria-live="polite">
              <Spinner />
              <div>
                <strong>Reading your text…</strong>
                <p className="muted small">Finding mistakes, writing explanations and scoring the original text. This usually takes a few seconds.</p>
              </div>
            </section>
          ) : null}

          {result ? (
            <div className="result-area">
              {result.mock ? <DemoBanner /> : null}

              <section className="card result-head">
                <div className="result-head-top">
                  <div>
                    <p className="kicker">Result</p>
                    <h2 className="card-title-lg">
                      {errors.length
                        ? `${errors.length} suggestion${errors.length === 1 ? '' : 's'} · ${acceptedErrors.length} accepted`
                        : 'No mistakes found'}
                    </h2>
                  </div>
                  <div className="result-actions">
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleSpeak}>
                      <Icon name={speaking ? 'close' : 'speaker'} size={15} /> {speaking ? 'Stop' : 'Read aloud'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={handleDownload}
                      title={
                        settings.language === 'en'
                          ? undefined
                          : 'PDF reports use English letters — non-English explanations stay in the app.'
                      }
                    >
                      <Icon name="download" size={15} /> Download PDF report
                    </button>
                  </div>
                </div>
              </section>

              <section className="card text-card">
                <div className="card-head">
                  <h2 className="card-title">{view === 'corrected' ? 'Corrected text' : 'Before & after'}</h2>
                  <div className="segmented" role="group" aria-label="Text view">
                    <button type="button" aria-pressed={view === 'corrected'} className={view === 'corrected' ? 'active' : ''} onClick={() => setView('corrected')}>
                      Corrected
                    </button>
                    <button type="button" aria-pressed={view === 'compare'} className={view === 'compare' ? 'active' : ''} onClick={() => setView('compare')}>
                      Before &amp; after
                    </button>
                  </div>
                </div>

                {view === 'corrected' ? (
                  <>
                    <p className="doc-text">{renderAfter()}</p>
                    <p className="legend">
                      <span className="legend-swatch" aria-hidden="true" /> Highlighted words are accepted changes. Reject a change below to put
                      the original words back.
                    </p>
                  </>
                ) : (
                  <div className="compare-grid">
                    <div>
                      <h3 className="mini-title">Before</h3>
                      <p className="doc-text">
                        {beforeSegments.map((s) =>
                          s.kind === 'flagged' ? (
                            <mark key={s.key} className="hl-flag">
                              {s.text}
                            </mark>
                          ) : (
                            <span key={s.key}>{s.text}</span>
                          )
                        )}
                      </p>
                    </div>
                    <div>
                      <h3 className="mini-title">After</h3>
                      <p className="doc-text">{renderAfter()}</p>
                    </div>
                  </div>
                )}
              </section>

              <section className="card changes-card">
                <div className="card-head">
                  <h2 className="card-title">Changes, one by one</h2>
                  {errors.length > 0 ? (
                    <div className="bulk-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={acceptAll}>
                        <Icon name="check" size={14} /> Accept all
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={rejectAll}>
                        <Icon name="close" size={14} /> Reject all
                      </button>
                    </div>
                  ) : null}
                </div>

                {errors.length === 0 ? (
                  <div className="empty-note">
                    <Icon name="check" size={18} />
                    <p>
                      <strong>Nicely done.</strong> WriteCoach did not find mistakes in this text. The scores beside show where you stand.
                    </p>
                  </div>
                ) : (
                  <ol className="change-list">
                    {errors.map((e, i) => {
                      const state = decisions[e.id] === 'rejected' ? 'rejected' : 'accepted';
                      return (
                        <li key={e.id} className={`change-card ${state}`}>
                          <div className="change-top">
                            <span className={`badge type-${typeSlug(e.type)}`}>{e.type}</span>
                            <span className="change-num">
                              Change {i + 1} of {errors.length}
                            </span>
                          </div>
                          <p className="change-diff">
                            <span className="diff-old">{e.original}</span>
                            <span className="diff-arrow" aria-hidden="true">
                              →
                            </span>
                            <span className="diff-new">{e.fix || <em>(remove this word)</em>}</span>
                          </p>
                          <p className="change-why">{e.explanation}</p>
                          {e.sentence ? (
                            <p className="change-sentence">
                              <span className="mini-label">In your sentence</span> “{sentencePreview(e.sentence, e.original)}”
                            </p>
                          ) : null}
                          <div className="change-actions">
                            <button
                              type="button"
                              className={`btn btn-sm ${state === 'accepted' ? 'btn-accept-on' : 'btn-outline'}`}
                              aria-pressed={state === 'accepted'}
                              onClick={() => setDecisions((prev) => ({ ...prev, [e.id]: 'accepted' }))}
                            >
                              <Icon name="check" size={14} /> Accept
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${state === 'rejected' ? 'btn-reject-on' : 'btn-outline'}`}
                              aria-pressed={state === 'rejected'}
                              onClick={() => setDecisions((prev) => ({ ...prev, [e.id]: 'rejected' }))}
                            >
                              <Icon name="close" size={14} /> Reject
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </div>
          ) : null}
        </div>

        <aside className="editor-aside">
          {result ? (
            <>
              <section className="card scores-card">
                <h2 className="card-title">Writing scores</h2>
                <p className="muted small">Out of 100, judging your original text.</p>
                {overall !== null ? (
                  <div className="overall-score">
                    <div
                      className="overall-ring"
                      style={{ '--p': Math.max(0, Math.min(100, overall)) }}
                      role="img"
                      aria-label={`Writing score ${overall} out of 100`}
                    >
                      <span>
                        <strong>{overall}</strong>
                        <em>/100</em>
                      </span>
                    </div>
                    <div className="overall-copy">
                      <span className="mini-label">Writing score</span>
                      <p>Your grammar, clarity and vocabulary added up into one number to watch as your drafts improve.</p>
                    </div>
                  </div>
                ) : null}
                <div className="score-list">
                  {[
                    ['Grammar', result.scores?.grammar ?? 0, 'grammar'],
                    ['Clarity', result.scores?.clarity ?? 0, 'clarity'],
                    ['Vocabulary', result.scores?.vocabulary ?? 0, 'vocab'],
                  ].map(([label, value, tone]) => (
                    <div className="score-row" key={label}>
                      <div className="score-row-top">
                        <span>{label}</span>
                        <strong>{value}</strong>
                      </div>
                      <div className="score-bar" aria-hidden="true">
                        <span className={`score-fill ${tone}`} style={{ width: `${Math.max(0, Math.min(100, Number(value) || 0))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card duo-card">
                <div className="duo-item">
                  <span className="mini-label">Tone detector</span>
                  <strong>{result.tone?.label || 'Neutral'}</strong>
                  {result.tone?.note ? <p>{result.tone.note}</p> : null}
                </div>
                <div className="duo-item">
                  <span className="mini-label">Readability</span>
                  <strong>{result.readability?.level || '—'}</strong>
                  {result.readability?.note ? <p>{result.readability.note}</p> : null}
                </div>
              </section>

              {result.vocabularySuggestions?.length > 0 ? (
                <section className="card note-card">
                  <h2 className="card-title">Vocabulary boost</h2>
                  <ul className="suggest-list">
                    {result.vocabularySuggestions.map((v, i) => (
                      <li key={`${v.from}-${i}`}>
                        <p>
                          <span className="diff-old">{v.from}</span> <span aria-hidden="true">→</span> <span className="diff-new">{v.to}</span>
                        </p>
                        {v.why ? <p className="muted small">{v.why}</p> : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {result.indianEnglish?.length > 0 ? (
                <section className="card note-card">
                  <h2 className="card-title">Indian English fixes</h2>
                  <ul className="suggest-list">
                    {result.indianEnglish.map((v, i) => (
                      <li key={`${v.original}-${i}`}>
                        <p>
                          <span className="diff-old">{v.original}</span> <span aria-hidden="true">→</span> <span className="diff-new">{v.fix}</span>
                        </p>
                        {v.note ? <p className="muted small">{v.note}</p> : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          ) : (
            <section className="card aside-intro">
              <h2 className="card-title">What you get</h2>
              <ul className="check-list">
                <li>
                  <Icon name="check" size={15} /> Every change explained — in English, Telugu, Hindi or Tamil
                </li>
                <li>
                  <Icon name="check" size={15} /> Accept or reject each suggestion — you stay in control
                </li>
                <li>
                  <Icon name="check" size={15} /> Scores for grammar, clarity and vocabulary, plus tone and readability
                </li>
                <li>
                  <Icon name="check" size={15} /> Mistakes saved to your history, ready to practise in Learn
                </li>
              </ul>
              <p className="aside-tip">
                <Icon name="info" size={14} />
                <span>
                  New here? Press <strong>Try a sample</strong> to see how the feedback looks.
                </span>
              </p>
            </section>
          )}

          <DictionaryCard dictionary={dictionary} addDictionary={addDictionary} removeDictionary={removeDictionary} />
        </aside>
      </div>
    </div>
  );
}
