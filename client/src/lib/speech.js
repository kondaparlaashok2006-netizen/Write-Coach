export function speak(text, { onEnd, onError } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    throw new Error('Read aloud is not supported in this browser.');
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-IN';
  utterance.rate = 0.97;
  utterance.pitch = 1;
  try {
    const voices = synth.getVoices ? synth.getVoices() : [];
    const voice = voices.find((v) => /en[-_]IN/i.test(v.lang)) || voices.find((v) => /^en[-_]/i.test(v.lang));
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

/** Starts one continuous listening session and returns a function that stops it. */
export function listen({ onTranscript, onError, onEnd } = {}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new Recognition();
  recognition.lang = 'en-IN';
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let text = '';
    for (let i = 0; i < event.results.length; i += 1) {
      text += event.results[i][0].transcript;
    }
    onTranscript?.(text);
  };
  recognition.onerror = (event) => {
    const map = {
      'not-allowed': 'Microphone access was blocked. Allow the microphone for this site in your browser and try again.',
      'service-not-allowed': 'Microphone access was blocked. Allow the microphone for this site in your browser and try again.',
      'no-speech': 'I did not hear anything. Try again and speak a little louder.',
      'audio-capture': 'No microphone was found on this device.',
      network: 'Voice input needs an internet connection in this browser.',
      aborted: '',
    };
    const message = map[event.error] ?? 'Voice input stopped unexpectedly. Please try again.';
    if (message) onError?.(new Error(message));
  };
  recognition.onend = () => onEnd?.();

  try {
    recognition.start();
  } catch {
    onError?.(new Error('Voice input could not start. Please try again.'));
    onEnd?.();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      /* ignore */
    }
  };
}
