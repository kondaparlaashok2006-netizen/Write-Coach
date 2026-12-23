import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { shiftKey, todayKey } from './utils.js';

export const LANGUAGES = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
};

export const MODES = {
  formal: 'Formal',
  casual: 'Casual',
  academic: 'Academic',
  email: 'Email',
};

export const MODE_HINTS = {
  formal: 'Professional writing: clear and polished.',
  casual: 'Everyday writing: friendly and natural.',
  academic: 'Exam and academic writing: precise and structured.',
  email: 'Email writing: polite, clear and direct.',
};

const DEFAULT_SETTINGS = { mode: 'formal', language: 'en' };
const DEFAULT_PROGRESS = { points: 0, streak: 0, lastDaily: null, dailyDone: {} };
const DEFAULT_CLASS = { joined: false, name: '' };

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage can be full or blocked (private mode). The app still works for this visit. */
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...(read('wc.settings', {}) || {}) }));
  const [dictionary, setDictionary] = useState(() => {
    const list = read('wc.dictionary', []);
    return Array.isArray(list) ? list : [];
  });
  const [history, setHistory] = useState(() => {
    const list = read('wc.history', []);
    return Array.isArray(list) ? list : [];
  });
  const [progress, setProgress] = useState(() => ({ ...DEFAULT_PROGRESS, ...(read('wc.progress', {}) || {}) }));
  const [classInfo, setClassInfo] = useState(() => ({ ...DEFAULT_CLASS, ...(read('wc.class', {}) || {}) }));
  const [chat, setChatState] = useState(() => {
    const list = read('wc.chat', []);
    return Array.isArray(list) ? list : [];
  });

  const saveSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      write('wc.settings', next);
      return next;
    });
  }, []);

  const addHistory = useCallback((record) => {
    setHistory((prev) => {
      const next = [record, ...prev].slice(0, 60);
      write('wc.history', next);
      return next;
    });
  }, []);

  const addDictionary = useCallback(
    (raw) => {
      const word = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!word) return false;
      if (dictionary.some((w) => w.toLowerCase() === word.toLowerCase())) return false;
      setDictionary((prev) => {
        if (prev.some((w) => w.toLowerCase() === word.toLowerCase())) return prev;
        const next = [...prev, word].slice(0, 80);
        write('wc.dictionary', next);
        return next;
      });
      return true;
    },
    [dictionary]
  );

  const removeDictionary = useCallback((word) => {
    setDictionary((prev) => {
      const next = prev.filter((w) => w !== word);
      write('wc.dictionary', next);
      return next;
    });
  }, []);

  const completeDaily = useCallback(
    (correct, total) => {
      const today = todayKey();
      if (progress.dailyDone && progress.dailyDone[today]) {
        return { awarded: 0, already: true, points: progress.points || 0, streak: progress.streak || 0 };
      }
      const safeTotal = Math.max(1, Number(total) || 1);
      const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correct) || 0));
      const awarded = 10 + safeCorrect * 2;
      const streak = progress.lastDaily === shiftKey(today, -1) ? (progress.streak || 0) + 1 : 1;
      const next = {
        ...progress,
        points: (progress.points || 0) + awarded,
        streak,
        lastDaily: today,
        dailyDone: { ...(progress.dailyDone || {}), [today]: { correct: safeCorrect, total: safeTotal, points: awarded } },
      };
      setProgress(next);
      write('wc.progress', next);
      return { awarded, already: false, points: next.points, streak };
    },
    [progress]
  );

  const joinClass = useCallback((rawName) => {
    const name = String(rawName || '').trim().slice(0, 28) || 'Student';
    const next = { joined: true, name };
    setClassInfo(next);
    write('wc.class', next);
    return next;
  }, []);

  const leaveClass = useCallback(() => {
    const next = { joined: false, name: '' };
    setClassInfo(next);
    write('wc.class', next);
  }, []);

  const setChat = useCallback((messages) => {
    setChatState(messages);
    write('wc.chat', messages);
  }, []);

  const deleteAllData = useCallback(() => {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('wc.')) keys.push(k);
      }
      keys.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    setSettings(DEFAULT_SETTINGS);
    setDictionary([]);
    setHistory([]);
    setProgress(DEFAULT_PROGRESS);
    setClassInfo(DEFAULT_CLASS);
    setChatState([]);
    window.location.assign('/');
  }, []);

  const value = useMemo(
    () => ({
      settings,
      saveSettings,
      dictionary,
      addDictionary,
      removeDictionary,
      history,
      addHistory,
      progress,
      completeDaily,
      classInfo,
      joinClass,
      leaveClass,
      chat,
      setChat,
      deleteAllData,
    }),
    [
      settings,
      saveSettings,
      dictionary,
      addDictionary,
      removeDictionary,
      history,
      addHistory,
      progress,
      completeDaily,
      classInfo,
      joinClass,
      leaveClass,
      chat,
      setChat,
      deleteAllData,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
