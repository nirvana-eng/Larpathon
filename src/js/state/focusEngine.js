/* ==========================================================================
   Eclipse Oath: Focus Siege — Timestamped Focus Timer & Anti-Cheat Engine
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { DEMO_DURATION_SECONDS, getRewardForFocus } = ns.config;

  const HEARTBEAT_MS = 200;
  const MAX_UNLOAD_GAP_MS = 15000;

  let storeRef = null;
  let intervalId = 0;
  let isPageUnloading = false;
  let initialized = false;
  const tickListeners = new Set();
  const stateListeners = new Set();

  function generateSessionId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') {
      return `focus_${root.crypto.randomUUID()}`;
    }
    return `focus_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function getSession() {
    return storeRef ? storeRef.getState().activeFocusSession : null;
  }

  function computeRemainingMs(session, now = Date.now()) {
    if (!session) return 0;
    if (session.status === 'running' && typeof session.endAt === 'number') {
      return Math.max(0, session.endAt - now);
    }
    if (session.status === 'paused') {
      return Math.max(0, session.remainingMs);
    }
    return 0;
  }

  function notifyTick() {
    const session = getSession();
    const remainingMs = computeRemainingMs(session);
    tickListeners.forEach((fn) => fn({ session, remainingMs }));
  }

  function notifyStateChange() {
    const session = getSession();
    stateListeners.forEach((fn) => fn(session));
    notifyTick();
  }

  function stopHeartbeat() {
    if (intervalId) {
      root.clearInterval(intervalId);
      intervalId = 0;
    }
  }

  function startHeartbeat() {
    stopHeartbeat();
    intervalId = root.setInterval(evaluateRunningSession, HEARTBEAT_MS);
  }

  function completeSession(session) {
    stopHeartbeat();
    if (!session || session.rewardClaimed) {
      return false;
    }
    const claimed = storeRef.claimFocusReward({
      ...session,
      completedAt: Date.now()
    });
    if (claimed) {
      notifyStateChange();
    }
    return claimed;
  }

  function failSession(reason) {
    const session = getSession();
    if (!session || (session.status !== 'running' && session.status !== 'paused')) {
      return false;
    }
    stopHeartbeat();
    storeRef.setActiveFocusSession({
      ...session,
      status: 'failed',
      remainingMs: computeRemainingMs(session),
      pausedAt: null,
      failReason: reason || 'Focus broken — you left or minimized the sanctum tab.',
      rewardClaimed: false
    });
    notifyStateChange();
    return true;
  }

  function evaluateRunningSession() {
    const session = getSession();
    if (!session || session.status !== 'running') {
      stopHeartbeat();
      return;
    }

    const now = Date.now();
    const remainingMs = computeRemainingMs(session, now);

    if (remainingMs <= 0) {
      completeSession(session);
      return;
    }

    // Persist lastActiveAt heartbeat silently so long tab-close gaps can be caught on reload
    if (!session.lastActiveAt || now - session.lastActiveAt >= 1000) {
      storeRef.setActiveFocusSession(
        {
          ...session,
          remainingMs,
          lastActiveAt: now
        },
        { silent: true }
      );
    }

    notifyTick();
  }

  function startSession({ mode, minutes }) {
    const current = getSession();
    if (current && (current.status === 'running' || current.status === 'paused')) {
      return current;
    }

    const resolvedMode = mode === 'demo' ? 'demo' : 'standard';
    const durationMinutes = resolvedMode === 'demo' ? 0 : Number(minutes);
    const durationSeconds = resolvedMode === 'demo' ? DEMO_DURATION_SECONDS : durationMinutes * 60;
    const durationMs = durationSeconds * 1000;
    const now = Date.now();

    const newSession = {
      id: generateSessionId(),
      mode: resolvedMode,
      durationMinutes,
      durationSeconds,
      durationMs,
      startedAt: now,
      endAt: now + durationMs,
      pausedAt: null,
      remainingMs: durationMs,
      lastActiveAt: now,
      completedAt: null,
      status: 'running',
      reward: getRewardForFocus(resolvedMode, durationMinutes),
      rewardClaimed: false,
      failReason: null
    };

    storeRef.setActiveFocusSession(newSession);
    startHeartbeat();
    notifyStateChange();
    return newSession;
  }

  function pauseSession() {
    const session = getSession();
    if (!session || session.status !== 'running') {
      return false;
    }
    const now = Date.now();
    const remainingMs = computeRemainingMs(session, now);
    if (remainingMs <= 0) {
      return completeSession(session);
    }

    stopHeartbeat();
    storeRef.setActiveFocusSession({
      ...session,
      status: 'paused',
      pausedAt: now,
      remainingMs,
      lastActiveAt: now
    });
    notifyStateChange();
    return true;
  }

  function resumeSession() {
    const session = getSession();
    if (!session || session.status !== 'paused') {
      return false;
    }
    const now = Date.now();
    const remainingMs = Math.max(0, session.remainingMs);
    if (remainingMs <= 0) {
      return completeSession(session);
    }

    storeRef.setActiveFocusSession({
      ...session,
      status: 'running',
      pausedAt: null,
      endAt: now + remainingMs,
      lastActiveAt: now
    });
    startHeartbeat();
    notifyStateChange();
    return true;
  }

  function cancelSession() {
    const session = getSession();
    if (!session || (session.status !== 'running' && session.status !== 'paused')) {
      return false;
    }
    stopHeartbeat();
    storeRef.setActiveFocusSession({
      ...session,
      status: 'cancelled',
      remainingMs: computeRemainingMs(session),
      pausedAt: null,
      rewardClaimed: false,
      failReason: null
    });
    notifyStateChange();
    return true;
  }

  function resetToIdle() {
    const session = getSession();
    if (session && (session.status === 'running' || session.status === 'paused')) {
      return false;
    }
    stopHeartbeat();
    storeRef.setActiveFocusSession(null);
    notifyStateChange();
    return true;
  }

  function handleVisibilityChange() {
    if (isPageUnloading) {
      return;
    }
    const session = getSession();
    if (!session) {
      return;
    }
    // Fail any active (running or paused) session immediately when player switches tabs or minimizes
    if (document.hidden && (session.status === 'running' || session.status === 'paused')) {
      failSession('Distracted! Session failed — you switched tabs or minimized the window.');
    }
  }

  function handleBeforeUnload() {
    isPageUnloading = true;
    const session = getSession();
    if (session && session.status === 'running') {
      const now = Date.now();
      storeRef.setActiveFocusSession(
        {
          ...session,
          remainingMs: computeRemainingMs(session, now),
          lastActiveAt: now
        },
        { silent: true }
      );
    }
  }

  function handlePageShow() {
    isPageUnloading = false;
  }

  function restorePersistedSessionOnBoot() {
    const session = getSession();
    if (!session) {
      return;
    }

    if (session.status === 'running') {
      const now = Date.now();
      const gap = session.lastActiveAt ? now - session.lastActiveAt : 0;

      // If the browser tab was closed for longer than a normal refresh, fail the session
      if (gap > MAX_UNLOAD_GAP_MS) {
        failSession('Session interrupted — the sanctum window was closed before completion.');
        return;
      }

      const remainingMs = computeRemainingMs(session, now);
      if (remainingMs <= 0) {
        // Complete at most once if timer finished right across a refresh
        completeSession(session);
        return;
      }

      // Refresh during active session: resume seamlessly from persisted endAt timestamp
      storeRef.setActiveFocusSession(
        {
          ...session,
          remainingMs,
          lastActiveAt: now
        },
        { silent: true }
      );
      startHeartbeat();
    }
  }

  function init(store) {
    storeRef = store;
    if (!initialized) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      root.addEventListener('beforeunload', handleBeforeUnload);
      root.addEventListener('pageshow', handlePageShow);
      initialized = true;
    }
    restorePersistedSessionOnBoot();
  }

  function subscribeTick(listener) {
    tickListeners.add(listener);
    return () => tickListeners.delete(listener);
  }

  function subscribeState(listener) {
    stateListeners.add(listener);
    return () => stateListeners.delete(listener);
  }

  ns.focusEngine = {
    init,
    getSession,
    computeRemainingMs,
    startSession,
    pauseSession,
    resumeSession,
    cancelSession,
    resetToIdle,
    failSession,
    evaluateRunningSession,
    subscribeTick,
    subscribeState
  };
})(window);

