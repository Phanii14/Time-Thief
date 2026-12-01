import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { createAuthMiddleware, verifyAppToken } from '../middleware/authMiddleware.js';
import { createAuthSession, hashPassword, verifyPassword } from '../services/authService.js';

/**
 * Minimal in-memory Supabase query mock supporting user-scoped isolation
 * for testing Express middleware, validation, overlap checks, and timer flow.
 */
function createMockSupabase(db, currentUserId) {
  function buildQuery(table) {
    const state = {
      table,
      op: 'select',
      payload: null,
      filters: [],
      orderBy: null,
      limitCount: null,
      singleMode: null,
    };

    const builder = {
      select() {
        if (state.op === 'select') state.op = 'select';
        return builder;
      },
      insert(payload) {
        state.op = 'insert';
        state.payload = payload;
        return builder;
      },
      update(payload) {
        state.op = 'update';
        state.payload = payload;
        return builder;
      },
      upsert(payload) {
        state.op = 'upsert';
        state.payload = payload;
        return builder;
      },
      delete() {
        state.op = 'delete';
        return builder;
      },
      eq(col, val) {
        state.filters.push((row) => row[col] === val);
        return builder;
      },
      neq(col, val) {
        state.filters.push((row) => row[col] !== val);
        return builder;
      },
      in(col, vals) {
        state.filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      lt(col, val) {
        state.filters.push((row) => row[col] < val);
        return builder;
      },
      gt(col, val) {
        state.filters.push((row) => row[col] > val);
        return builder;
      },
      gte(col, val) {
        state.filters.push((row) => row[col] >= val);
        return builder;
      },
      lte(col, val) {
        state.filters.push((row) => row[col] <= val);
        return builder;
      },
      order(col, { ascending = true } = {}) {
        state.orderBy = { col, ascending };
        return builder;
      },
      limit(n) {
        state.limitCount = n;
        return builder;
      },
      single() {
        state.singleMode = 'single';
        return execute();
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return execute();
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };

    async function execute() {
      const rows = db[state.table];
      const matchesFilters = (r) =>
        (state.table === 'profiles' ? r.id === currentUserId : r.user_id === currentUserId) &&
        state.filters.every((fn) => fn(r));

      if (state.op === 'insert') {
        const newRow = {
          id: `${state.table}-${rows.length + 1}`,
          created_at: new Date().toISOString(),
          ...state.payload,
        };
        rows.push(newRow);
        return { data: state.singleMode ? newRow : [newRow], error: null };
      }

      if (state.op === 'upsert') {
        const idx = rows.findIndex((r) => r.id === state.payload.id);
        let row;
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], ...state.payload };
          row = rows[idx];
        } else {
          row = {
            full_name: '',
            timezone: 'UTC',
            daily_target_hours: 8,
            theme_preference: 'dark',
            ...state.payload,
          };
          rows.push(row);
        }
        return { data: state.singleMode ? row : [row], error: null };
      }

      const matching = rows.filter(matchesFilters);

      if (state.op === 'update') {
        matching.forEach((row) => Object.assign(row, state.payload));
        const res = state.singleMode ? matching[0] || null : matching;
        return { data: res, error: null };
      }

      if (state.op === 'delete') {
        db[state.table] = rows.filter((r) => !matchesFilters(r));
        const res = state.singleMode ? matching[0] || null : matching;
        return { data: res, error: null };
      }

      let result = [...matching];
      if (state.orderBy) {
        const { col, ascending } = state.orderBy;
        result.sort((a, b) =>
          a[col] < b[col] ? (ascending ? -1 : 1) : a[col] > b[col] ? (ascending ? 1 : -1) : 0
        );
      }
      if (state.limitCount !== null) {
        result = result.slice(0, state.limitCount);
      }
      if (state.singleMode) {
        return { data: result[0] || null, error: null };
      }
      return { data: result, error: null };
    }

    return builder;
  }

  return {
    from: (table) => buildQuery(table),
  };
}

function startTestServer() {
  const db = {
    profiles: [{ id: 'user-a', full_name: 'Alice', timezone: 'UTC', daily_target_hours: 8 }],
    activities: [],
    goals: [],
    timer_sessions: [],
  };

  const authMiddleware = createAuthMiddleware({
    verifyToken: async (token) => {
      if (token === 'valid-token-a') return { id: 'user-a', email: 'alice@example.com' };
      if (token === 'valid-token-b') return { id: 'user-b', email: 'bob@example.com' };
      return null;
    },
    buildClient: (token) => {
      const uid = token === 'valid-token-a' ? 'user-a' : 'user-b';
      return createMockSupabase(db, uid);
    },
    checkConfigured: () => true,
  });

  const app = createApp({ authMiddleware });
  const server = http.createServer(app);

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, db });
    });
  });
}

test('API rejects unauthenticated and invalid token requests with 401', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const resNoHeader = await fetch(`${baseUrl}/api/activities`);
    assert.equal(resNoHeader.status, 401);

    const resBadToken = await fetch(`${baseUrl}/api/activities`, {
      headers: { Authorization: 'Bearer bad-token' },
    });
    assert.equal(resBadToken.status, 401);

    const resHealth = await fetch(`${baseUrl}/api/health`);
    assert.equal(resHealth.status, 200);
  } finally {
    server.close();
  }
});

test('API derives user_id strictly from verified token, prevents overlaps, and enforces user isolation', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // User A creates activity while attempting to spoof user_id in body
    const createRes = await fetch(`${baseUrl}/api/activities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token-a',
      },
      body: JSON.stringify({
        user_id: 'user-b',
        title: 'Backend Architecture',
        category: 'Work',
        activity_type: 'productive',
        start_time: '2026-12-01T09:00:00.000Z',
        end_time: '2026-12-01T11:00:00.000Z',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.activity.user_id, 'user-a'); // Spoofed user_id ignored!

    // Overlapping entry rejected with 409
    const overlapRes = await fetch(`${baseUrl}/api/activities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token-a',
      },
      body: JSON.stringify({
        title: 'Overlapping Call',
        category: 'Work',
        activity_type: 'productive',
        start_time: '2026-12-01T10:30:00.000Z',
        end_time: '2026-12-01T11:30:00.000Z',
      }),
    });
    assert.equal(overlapRes.status, 409);

    // User B cannot see or delete User A's activity
    const listB = await fetch(`${baseUrl}/api/activities`, {
      headers: { Authorization: 'Bearer valid-token-b' },
    });
    const dataB = await listB.json();
    assert.equal(dataB.activities.length, 0);

    const delB = await fetch(`${baseUrl}/api/activities/${created.activity.id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer valid-token-b' },
    });
    assert.equal(delB.status, 404);
  } finally {
    server.close();
  }
});

test('Live timer prevents concurrent timers and auto-saves completed activity on stop', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const startRes = await fetch(`${baseUrl}/api/timers/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token-a',
      },
      body: JSON.stringify({
        activity_title: 'Deep Focus Session',
        category: 'Studying',
        activity_type: 'productive',
      }),
    });
    assert.equal(startRes.status, 201);

    // Second concurrent start must return 409
    const secondStart = await fetch(`${baseUrl}/api/timers/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token-a',
      },
      body: JSON.stringify({
        activity_title: 'Another Task',
        category: 'Work',
      }),
    });
    assert.equal(secondStart.status, 409);

    // Pause, resume, then stop -> saves activity
    const pauseRes = await fetch(`${baseUrl}/api/timers/pause`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-token-a' },
    });
    assert.equal(pauseRes.status, 200);
    assert.equal((await pauseRes.json()).timer.status, 'paused');

    const resumeRes = await fetch(`${baseUrl}/api/timers/resume`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-token-a' },
    });
    assert.equal(resumeRes.status, 200);
    assert.equal((await resumeRes.json()).timer.status, 'running');

    const stopRes = await fetch(`${baseUrl}/api/timers/stop`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-token-a' },
    });
    assert.equal(stopRes.status, 200);
    const stopData = await stopRes.json();
    assert.equal(stopData.timer.status, 'completed');
    assert.ok(stopData.activity);
    assert.equal(stopData.activity.title, 'Deep Focus Session');
  } finally {
    server.close();
  }
});

test('application sessions are signed and reject tampered tokens', async () => {
  const secret = 'a'.repeat(32);
  const session = await createAuthSession(
    {
      id: 'user-app-123',
      email: 'app-user@example.com',
      full_name: 'App User',
      timezone: 'UTC',
    },
    secret
  );

  const verifiedUser = await verifyAppToken(session.access_token, { secret });
  assert.deepEqual(verifiedUser, {
    id: 'user-app-123',
    email: 'app-user@example.com',
    full_name: 'App User',
    timezone: 'UTC',
  });

  const [header, payload, signature] = session.access_token.split('.');
  const tamperedSignature = `${signature[0] === 'a' ? 'b' : 'a'}${signature.slice(1)}`;
  const tamperedToken = `${header}.${payload}.${tamperedSignature}`;
  assert.equal(await verifyAppToken(tamperedToken, { secret }), null);
});

test('password hashes verify only the original password', async () => {
  const passwordHash = await hashPassword('correct horse battery staple');

  assert.equal(await verifyPassword('correct horse battery staple', passwordHash), true);
  assert.equal(await verifyPassword('incorrect password', passwordHash), false);
  assert.equal(await verifyPassword('anything', null), false);
});
