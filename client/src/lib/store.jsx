import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, readAuth } from './api.js';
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

function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function uniqueKey(record) {
  return `${record?.createdAt || ''}|${String(record?.text || '').slice(0, 80)}`;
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
  const [chat, setChatState] = useState(() => {
    const list = read('wc.chat', []);
    return Array.isArray(list) ? list : [];
  });
  const [auth, setAuth] = useState(() => read('wc.auth', null));
  const [guest, setGuest] = useState(() => read('wc.guest', false) === true);

  const token = auth?.token || null;
  const user = auth?.user || null;
  const isLoggedIn = Boolean(token && user);

  const applyHistory = useCallback((items) => {
    const list = Array.isArray(items) ? items : [];
    setHistory(list);
    write('wc.history', list);
    return list;
  }, []);

  const applyProgress = useCallback((value) => {
    const next = { ...DEFAULT_PROGRESS, ...(value || {}) };
    setProgress(next);
    write('wc.progress', next);
    return next;
  }, []);

  const syncFromServer = useCallback(async () => {
    try {
      const [h, p] = await Promise.all([api.history(), api.getProgress()]);
      applyHistory(h?.items || []);
      applyProgress(p?.progress || DEFAULT_PROGRESS);
    } catch {
      /* Offline or server down: the browser copy stays usable. */
    }
  }, [applyHistory, applyProgress]);

  // Refresh the saved history and progress when the app opens with a saved login.
  useEffect(() => {
    if (readAuth()?.token) syncFromServer();
  }, [syncFromServer]);

  // When someone checks writing as a guest and then logs in, keep those checks on the account.
  const carryGuestDataToServer = useCallback(async (localHistory, localProgress) => {
    try {
      const server = await api.history();
      const existing = new Set((server?.items || []).map(uniqueKey));
      const pending = (localHistory || []).filter((r) => r && r.text && !existing.has(uniqueKey(r))).slice(0, 25);
      for (const record of pending) {
        try {
          await api.saveHistory(record);
        } catch {
          /* skip a record the server cannot use */
        }
      }
    } catch {
      /* ignore */
    }
    try {
      const p = await api.getProgress();
      const serverPoints = p?.progress?.points || 0;
      if (serverPoints === 0 && (localProgress?.points || 0) > 0) {
        await api.putProgress(localProgress);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const startSession = useCallback(
    async (data, { carryGuest }) => {
      write('wc.auth', data);
      setAuth(data);
      setGuest(false);
      write('wc.guest', false);
      if (carryGuest) {
        await carryGuestDataToServer(history, progress);
      }
      await syncFromServer();
      return data.user;
    },
    [carryGuestDataToServer, history, progress, syncFromServer]
  );

  const login = useCallback(
    async (email, password) => {
      const data = await api.login(email, password);
      return startSession(data, { carryGuest: !isLoggedIn });
    },
    [isLoggedIn, startSession]
  );

  const register = useCallback(
    async (name, email, password) => {
      const data = await api.register(name, email, password);
      return startSession(data, { carryGuest: true });
    },
    [startSession]
  );

  const continueAsGuest = useCallback(() => {
    write('wc.guest', true);
    setGuest(true);
  }, []);

  const logout = useCallback(() => {
    remove('wc.auth');
    remove('wc.guest');
    remove('wc.history');
    remove('wc.progress');
    remove('wc.chat');
    setAuth(null);
    setGuest(false);
    setHistory([]);
    setProgress(DEFAULT_PROGRESS);
    setChatState([]);
  }, []);

  const saveSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      write('wc.settings', next);
      return next;
    });
  }, []);

  const addHistory = useCallback(
    (record) => {
      setHistory((prev) => {
        const next = [record, ...prev].slice(0, 60);
        write('wc.history', next);
        return next;
      });
      if (token) {
        api
          .saveHistory(record)
          .then((res) => {
            const serverId = res?.item?.serverId;
            if (!serverId) return;
            setHistory((prev) => {
              const next = prev.map((r) => (r.id === record.id ? { ...r, serverId } : r));
              write('wc.history', next);
              return next;
            });
          })
          .catch(() => {
            /* the check is still saved in this browser */
          });
      }
    },
    [token]
  );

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
      if (token) {
        api.putProgress(next).catch(() => {
          /* saved in this browser; the server copy updates next time */
        });
      }
      return { awarded, already: false, points: next.points, streak };
    },
    [progress, token]
  );

  const setChat = useCallback((messages) => {
    setChatState(messages);
    write('wc.chat', messages);
  }, []);

  const deleteAllData = useCallback(async () => {
    if (isLoggedIn) {
      try {
        await api.deleteServerData();
      } catch {
        /* still clear this device */
      }
    }
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('wc.') && k !== 'wc.auth' && k !== 'wc.guest') keys.push(k);
      }
      keys.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    setSettings(DEFAULT_SETTINGS);
    setDictionary([]);
    setHistory([]);
    setProgress(DEFAULT_PROGRESS);
    setChatState([]);
    window.location.assign(isLoggedIn ? '/dashboard' : '/');
  }, [isLoggedIn]);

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
      chat,
      setChat,
      deleteAllData,
      user,
      token,
      isLoggedIn,
      guest,
      login,
      register,
      continueAsGuest,
      logout,
      syncFromServer,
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
      chat,
      setChat,
      deleteAllData,
      user,
      token,
      isLoggedIn,
      guest,
      login,
      register,
      continueAsGuest,
      logout,
      syncFromServer,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
