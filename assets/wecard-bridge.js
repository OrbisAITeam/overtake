/**
 * WeCard Web Game API v1 Bridge for Overtake
 *
 * Strictly delegates all identity, balance, betting, step outcome, cashout,
 * and round recovery to window.WeCardGame provided by the WeCard Lobby host.
 * Contains NO local RNG, NO hardcoded balance, and NO localStorage balance/round persistence.
 */
(function () {
  const api = window.WeCardGame;
  const CURRENCY = 'GOLD';

  const LEVELS = ['EASY', 'MEDIUM', 'HARD'];
  const LEVEL_TO_INDEX = { EASY: 0, MEDIUM: 1, HARD: 2 };
  const INDEX_TO_LEVEL = { 0: 'EASY', 1: 'MEDIUM', 2: 'HARD' };

  // Display multiplier tables (95% RTP reference; actual payouts are strictly returned by platform server)
  const COEFFICIENTS = {
    EASY: [
      1.01, 1.06, 1.12, 1.19, 1.26, 1.33, 1.41, 1.49,
      1.58, 1.67, 1.77, 1.88, 1.99, 2.11, 2.23, 2.36,
      2.5, 2.65, 2.8, 2.97, 3.14, 3.32, 3.53, 3.78
    ],
    MEDIUM: [
      1.08, 1.23, 1.4, 1.59, 1.82, 2.07, 2.36, 2.68,
      3.06, 3.48, 3.97, 4.52, 5.15, 5.86, 6.68, 7.6,
      8.66, 9.86, 11.22, 12.77, 14.64, 17.22
    ],
    HARD: [
      1.19, 1.49, 1.87, 2.34, 2.94, 3.69, 4.63, 5.81,
      7.28, 9.13, 11.46, 14.37, 18.02, 22.6, 28.35, 35.56,
      44.49, 55.65, 70.67, 94.23
    ]
  };

  const BET_CONFIG = {
    minBetAmount: 0.1,
    maxBetAmount: 10000,
    defaultBetAmount: 3,
    maxWinAmount: 1000000,
    betPresets: [0.1, 0.5, 1, 3, 5, 10, 50, 100, 500, 1000, 5000, 10000]
  };

  let mode = api ? 'connecting' : 'unauth';
  let online = !!api;
  let errText = api ? '' : 'Please open this game from the lobby.';
  let expired = false;
  let ver = 0;
  let busy = false;
  let state = null; // Latest server response { code, uid, gameId, gold, round }
  let pendingRoundId = '';
  let lastDifficulty = 'MEDIUM';
  let initialSubscribed = false;
  const results = Object.create(null);

  function bumpVer() {
    ver += 1;
  }

  function newRoundId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    const rnd = Math.random().toString(36).slice(2, 12);
    return 'ot-' + Date.now() + '-' + rnd;
  }

  function resolveDifficulty(round) {
    if (!round || !round.params) return lastDifficulty;
    if (typeof round.params.difficulty === 'string') {
      const upper = round.params.difficulty.toUpperCase();
      if (LEVELS.includes(upper)) return upper;
    }
    if (round.params.level != null && INDEX_TO_LEVEL[Number(round.params.level)]) {
      return INDEX_TO_LEVEL[Number(round.params.level)];
    }
    return lastDifficulty;
  }

  function formatBet(amount) {
    return {
      amount: Number(amount || 0).toFixed(2),
      currency: CURRENCY,
      decimalPlaces: 2
    };
  }

  function mapActiveRound(round) {
    if (!round || round.status !== 'active') {
      return { status: 'none' };
    }
    const difficulty = resolveDifficulty(round);
    lastDifficulty = difficulty;
    const step = Number(round.step || 0);
    const hasProgress = step > 0;
    const mapped = {
      status: 'in-game',
      bet: formatBet(round.bet),
      isFinished: false,
      isWin: hasProgress,
      coeff: hasProgress ? Number(round.multiplier || 0) : 0,
      winAmount: hasProgress ? Number(round.cashout || 0).toFixed(2) : '0.00',
      difficulty
    };
    if (hasProgress) {
      mapped.lineNumber = step - 1;
    }
    return mapped;
  }

  function mapError(code, fallbackMsg) {
    const num = Number(code);
    if (num === 402) return { error: 'Insufficient balance', code: 'ERR_IPB' };
    if (num === 403) {
      expired = true;
      mode = 'denied';
      bumpVer();
      return { error: 'Session expired', code: 'ERR_SESSION' };
    }
    if (num === 409) return { error: 'Request already in progress', code: 'ERR_STATE' };
    if (num === 503) {
      const suffix = pendingRoundId ? ' (Round ' + pendingRoundId + ')' : '';
      return { error: 'Service temporarily unavailable' + suffix, code: 'ERR_NET' };
    }
    if (num === 400) return { error: fallbackMsg || 'Invalid game state or parameters', code: 'ERR_STATE' };
    return { error: fallbackMsg || 'Request failed (' + num + ')', code: 'ERR_NET' };
  }

  async function runApi(fn) {
    if (!api) {
      return { ok: false, err: { error: 'Please open this game from the lobby.', code: 'ERR_AUTH' } };
    }
    if (busy) {
      return { ok: false, err: mapError(409) };
    }
    busy = true;
    try {
      const next = await fn();
      if (!next || next.code !== 200) {
        const code = next && next.code ? next.code : 503;
        const mappedErr = mapError(code, next && next.message);
        if (code !== 402 && code !== 403) {
          state = null;
          setTimeout(() => {
            if (!busy && !expired && api) {
              runApi(() => api.subscribe());
            }
          }, 300);
        }
        return { ok: false, err: mappedErr };
      }
      state = next;
      online = true;
      errText = '';
      if (state.round && state.round.status === 'active') {
        pendingRoundId = state.round.id || pendingRoundId;
      } else {
        pendingRoundId = '';
      }
      bumpVer();
      return { ok: true, data: next };
    } catch (e) {
      return { ok: false, err: mapError(503, e && e.message) };
    } finally {
      busy = false;
    }
  }

  async function handleAction(action, payload) {
    if (!api) {
      return { error: 'Please open this game from the lobby.', code: 'ERR_AUTH' };
    }

    if (action === 'get-game-config') {
      return {
        betConfig: BET_CONFIG,
        coefficients: COEFFICIENTS,
        defaultLevel: 'MEDIUM',
        showStartupModal: false
      };
    }

    if (action === 'get-game-state') {
      if (initialSubscribed && state) {
        initialSubscribed = false;
        return mapActiveRound(state.round);
      }
      const res = await runApi(() => api.subscribe());
      if (!res.ok) return res.err;
      return mapActiveRound(res.data.round);
    }

    if (action === 'play') {
      if (state && state.round && state.round.status === 'active') {
        return { error: 'Active round already exists', code: 'ERR_STATE' };
      }
      const betAmount = Math.round(Number(payload && payload.amount) * 100) / 100;
      const diffRaw = String((payload && payload.value && payload.value.difficulty) || 'MEDIUM').toUpperCase();
      const difficulty = LEVELS.includes(diffRaw) ? diffRaw : 'MEDIUM';
      const level = LEVEL_TO_INDEX[difficulty];
      const roundId = newRoundId();
      pendingRoundId = roundId;
      lastDifficulty = difficulty;

      const res = await runApi(() =>
        api.bet({
          roundId,
          bet: betAmount,
          params: { level, difficulty }
        })
      );
      if (!res.ok) return res.err;
      return mapActiveRound(res.data.round);
    }

    if (action === 'step') {
      const round = state && state.round;
      if (!round || round.status !== 'active') {
        return { error: 'Active round not found', code: 'ERR_STATE' };
      }
      const requestedLine = Number(payload && payload.lineNumber);
      const res = await runApi(() =>
        api.play({
          roundId: round.id,
          step: round.step,
          action: { type: 'overtake' }
        })
      );
      if (!res.ok) return res.err;

      const nextRound = res.data.round;
      const difficulty = resolveDifficulty(nextRound || round);
      if (!nextRound) {
        return { status: 'none' };
      }

      if (nextRound.status === 'active') {
        return mapActiveRound(nextRound);
      }

      if (nextRound.status === 'won') {
        const finalLine = Math.max(0, Number(nextRound.step || 1) - 1);
        const payoutVal = Number(nextRound.payout || nextRound.cashout || 0);
        if (typeof window.__wcPushHistory === 'function') {
          window.__wcPushHistory({
            time: new Date().toTimeString().slice(0, 5),
            bet: Number(nextRound.bet || 0),
            mult: Number(nextRound.multiplier || 0),
            payout: payoutVal,
            win: true
          });
        }
        return {
          status: 'win',
          bet: formatBet(nextRound.bet),
          isFinished: true,
          isWin: true,
          coeff: Number(nextRound.multiplier || 0),
          winAmount: payoutVal.toFixed(2),
          difficulty,
          lineNumber: finalLine,
          collisionPositions: []
        };
      }

      // status === 'lost'
      const crashLine = Number.isFinite(requestedLine)
        ? requestedLine
        : Math.max(0, Number(nextRound.step || 0));
      if (typeof window.__wcPushHistory === 'function') {
        window.__wcPushHistory({
          time: new Date().toTimeString().slice(0, 5),
          bet: Number(nextRound.bet || 0),
          mult: 0,
          payout: 0,
          win: false
        });
      }
      return {
        status: 'lose',
        bet: formatBet(nextRound.bet),
        isFinished: true,
        isWin: false,
        coeff: 0,
        winAmount: '0',
        difficulty,
        lineNumber: crashLine,
        collisionPositions: [crashLine]
      };
    }

    if (action === 'payout') {
      const round = state && state.round;
      if (!round || round.status !== 'active' || Number(round.cashout || 0) <= 0) {
        return { error: 'Cannot cashout right now', code: 'ERR_STATE' };
      }
      const res = await runApi(() =>
        api.collect({
          roundId: round.id,
          step: round.step
        })
      );
      if (!res.ok) return res.err;

      const nextRound = res.data.round || round;
      const difficulty = resolveDifficulty(nextRound);
      const finalLine = Math.max(0, Number(nextRound.step || 1) - 1);
      const payoutVal = Number(nextRound.payout || nextRound.cashout || 0);
      if (typeof window.__wcPushHistory === 'function') {
        window.__wcPushHistory({
          time: new Date().toTimeString().slice(0, 5),
          bet: Number(nextRound.bet || 0),
          mult: Number(nextRound.multiplier || 0),
          payout: payoutVal,
          win: true
        });
      }
      return {
        status: 'win',
        bet: formatBet(nextRound.bet),
        isFinished: true,
        isWin: true,
        coeff: Number(nextRound.multiplier || 0),
        winAmount: payoutVal.toFixed(2),
        difficulty,
        lineNumber: finalLine,
        collisionPositions: []
      };
    }

    if (action === 'get-game-history') {
      return [];
    }

    if (action === 'get-game-seeds') {
      return { clientSeed: '', nonce: 0, hashedServerSeed: '' };
    }

    return { error: 'Unsupported action: ' + action, code: 'ERR_GEN' };
  }

  const weCardNet = {
    start() {
      if (!api) {
        mode = 'unauth';
        online = false;
        errText = 'Please open this game from the lobby.';
        bumpVer();
        return;
      }
      mode = 'connecting';
      bumpVer();
      runApi(() => api.subscribe()).then((res) => {
        if (res.ok) {
          initialSubscribed = true;
          mode = 'ready';
          online = true;
          errText = '';
        } else {
          mode = res.err.code === 'ERR_SESSION' ? 'denied' : 'error';
          errText = res.err.error || 'Connection failed';
        }
        bumpVer();
      });
    },

    request(reqId, action, payloadStr) {
      let payload = null;
      try {
        payload = payloadStr ? JSON.parse(payloadStr) : null;
      } catch (e) {
        payload = null;
      }
      handleAction(action, payload).then(
        (res) => {
          results[reqId] = JSON.stringify(res || {});
        },
        (err) => {
          results[reqId] = JSON.stringify({
            error: String((err && err.message) || err || 'Request error'),
            code: 'ERR_NET'
          });
        }
      );
    },

    take(reqId) {
      if (!(reqId in results)) return '';
      const out = results[reqId];
      delete results[reqId];
      return out;
    },

    isCrypto() {
      return false;
    },

    status() {
      const bal = state && state.gold != null ? Number(state.gold).toFixed(2) : null;
      const uid = state && state.uid != null ? String(state.uid) : '';
      return JSON.stringify({
        mode,
        online,
        err: errText,
        me: uid ? { nickname: 'Player', gameAvatar: 0, userId: uid } : null,
        ver,
        expired,
        bal,
        cur: CURRENCY,
        bals: bal != null ? { [CURRENCY]: bal } : {},
        crypto: false,
        rate: 0,
        betCur: CURRENCY
      });
    }
  };

  // Install WeCard bridge as window.ioNet (overriding io_kit.js's Socket.IO ioNet)
  Object.defineProperty(window, 'ioNet', {
    configurable: true,
    get() {
      return weCardNet;
    },
    set() {
      // Ignore Socket.IO ioNet overwrite from io_kit.js
    }
  });
})();
