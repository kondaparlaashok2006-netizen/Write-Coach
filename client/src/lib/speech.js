/** BCP-47 speech locale for each of the 19 translator languages. */
const SPEECH_LANGS = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  or: 'or-IN',
  ur: 'ur-IN',
  as: 'as-IN',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ar: 'ar-SA',
  zh: 'zh-CN',
  ja: 'ja-JP',
};

/** Locales the speech recognisers expect; Chrome lists Punjabi as pa-Guru-IN. */
const RECOGNITION_LANGS = { ...SPEECH_LANGS, pa: 'pa-Guru-IN' };

/** Turns a short language code (e.g. "hi") into the locale speech APIs expect (e.g. "hi-IN"). */
export function speechLang(code) {
  const key = String(code || '').toLowerCase().split('-')[0];
  return SPEECH_LANGS[key] || (key ? `${key}-${key.toUpperCase()}` : 'en-IN');
}

/** Locale to give SpeechRecognition for a short language code. */
export function listenLang(code) {
  const key = String(code || '').toLowerCase().split('-')[0];
  return RECOGNITION_LANGS[key] || (key ? `${key}-${key.toUpperCase()}` : 'en-IN');
}

/** Picks the best installed voice for a locale: exact match first, then the same language. */
export function pickVoice(voices, lang) {
  const want = String(lang || 'en-IN').toLowerCase().replace('_', '-');
  const base = want.split('-')[0];
  const normalized = (v) => String(v?.lang || '').toLowerCase().replace('_', '-');
  return (
    voices.find((v) => normalized(v) === want) ||
    voices.find((v) => normalized(v).startsWith(`${base}-`)) ||
    voices.find((v) => normalized(v) === base) ||
    null
  );
}

export function speak(text, { lang = 'en-IN', onEnd, onError } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    throw new Error('Read aloud is not supported in this browser.');
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.97;
  utterance.pitch = 1;
  try {
    const voices = synth.getVoices ? synth.getVoices() : [];
    const voice = pickVoice(voices, lang);
    if (voice) utterance.voice = voice;
  } catch {
    /* voices may not be ready yet; the default voice is fine */
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };
  utterance.onend = finish;
  utterance.onerror = (event) => {
    const code = event?.error;
    if (code && code !== 'interrupted' && code !== 'canceled') {
      onError?.(new Error('Could not read the text aloud. Your browser may block speech voices.'));
    }
    finish();
  };
  synth.speak(utterance);
}

export function stopSpeaking() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

export function canListen() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

const FALLBACK_LANG = 'en-IN';
const MAX_SILENT_ROUNDS = 3;

/**
 * Starts a listening session and returns a function that stops it.
 *
 * Browsers end recognition after a short pause even with continuous = true, and
 * some phones ignore continuous mode. To keep detecting speech properly this:
 *  - commits final phrases as they arrive and shows the live interim words;
 *  - restarts recognition quietly after a pause until the caller stops it;
 *  - retries in English if the browser does not support the chosen language
 *    (onNotice tells the UI so it can explain);
 *  - stops with a clear message after a few silent rounds, a blocked microphone
 *    or a network problem.
 */
export function listen({ lang = 'en-IN', onTranscript, onError, onEnd, onNotice } = {}) {
  const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  let stopped = false;
  let fatal = false;
  let ended = false;
  let committed = '';
  let interim = '';
  let currentLang = lang || FALLBACK_LANG;
  let current = null;
  let retryTimer = null;
  let silentRounds = 0;

  const finish = () => {
    if (ended) return;
    ended = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    onEnd?.();
  };

  if (!Recognition) {
    onError?.(new Error('Voice input is not supported in this browser. Try Chrome or Edge, or type your text.'));
    finish();
    return () => {};
  }

  const emit = () => {
    const head = committed.trim();
    const tail = interim.trim();
    onTranscript?.(head && tail ? `${head} ${tail}` : head || tail);
  };

  const commit = (piece) => {
    const clean = piece.trim();
    if (!clean) return;
    committed = committed ? `${committed} ${clean}` : clean;
  };

  const scheduleRestart = (delay) => {
    if (stopped || fatal || ended) return;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      retryTimer = null;
      startOne();
    }, delay);
  };

  function startOne() {
    if (stopped || fatal || ended) return;
    let recognition;
    try {
      recognition = new Recognition();
    } catch {
      fatal = true;
      onError?.(new Error('Voice input could not start. Please try again.'));
      finish();
      return;
    }
    current = recognition;
    let finalSeen = 0;
    let gotText = false;
    recognition.lang = currentLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      if (current !== recognition) return;
      const results = event?.results || [];
      let freshFinal = '';
      let interimText = '';
      let finals = 0;
      for (let i = 0; i < results.length; i += 1) {
        const result = results[i];
        const piece = result?.[0]?.transcript || '';
        if (result?.isFinal) {
          if (finals >= finalSeen) freshFinal += piece;
          finals += 1;
        } else {
          interimText += piece;
        }
      }
      finalSeen = finals;
      if (freshFinal.trim() || interimText.trim()) {
        gotText = true;
        silentRounds = 0;
      }
      if (freshFinal) commit(freshFinal);
      interim = interimText;
      emit();
    };

    recognition.onerror = (event) => {
      if (current !== recognition) return;
      const code = event?.error || '';
      if (code === 'no-speech') {
        silentRounds += 1;
        if (silentRounds >= MAX_SILENT_ROUNDS && !committed.trim() && !gotText) {
          fatal = true;
          onError?.(new Error('I did not hear anything. Check that the right microphone is selected and speak a little louder.'));
          finish();
        }
        return; // otherwise onend restarts quietly while the user pauses
      }
      if (code === 'aborted' && stopped) return;
      if (code === 'language-not-supported' && currentLang !== FALLBACK_LANG) {
        // The browser cannot recognise this language: restart in English and
        // let the page tell the user.
        const from = currentLang;
        currentLang = FALLBACK_LANG;
        current = null;
        try {
          recognition.abort();
        } catch {
          /* ignore */
        }
        onNotice?.({ type: 'lang-fallback', from, to: FALLBACK_LANG });
        scheduleRestart(350);
        return;
      }
      const message =
        code === 'not-allowed' || code === 'service-not-allowed'
          ? 'Microphone access was blocked. Allow the microphone for this site in your browser and try again.'
          : code === 'audio-capture'
            ? 'No microphone was found on this device.'
            : code === 'network'
              ? 'Voice input needs an internet connection in this browser.'
              : code === 'language-not-supported'
                ? 'Voice input does not support this language in your browser. Type the text or choose another language.'
                : 'Voice input stopped unexpectedly. Please try again.';
      fatal = true;
      onError?.(new Error(message));
      finish();
    };

    recognition.onend = () => {
      if (current !== recognition) return;
      current = null;
      if (stopped || fatal || ended) {
        finish();
        return;
      }
      // Browser stopped after a pause: keep listening until the user presses Stop.
      scheduleRestart(300);
    };

    try {
      recognition.start();
    } catch {
      fatal = true;
      onError?.(new Error('Voice input could not start. Please try again.'));
      finish();
    }
  }

  startOne();

  return () => {
    if (stopped) return;
    stopped = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (interim.trim()) {
      commit(interim);
      interim = '';
      emit();
    }
    try {
      current?.stop();
    } catch {
      /* ignore */
    }
    // Some browsers never fire onend after stop(); make sure the UI resets.
    setTimeout(finish, 500);
  };
}
