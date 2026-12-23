// -----------------------------------------------------------------------------
// Actron Air cloud client (Nimbus API, the one the Neo and Que apps use).
//
// Authentication: the e-mail and password are exchanged ONCE for a long-lived
// "pairing token", stored under /data (the only writable volume, mode 0600).
// Short-lived access tokens are then requested from it and renewed on expiry.
// The password is never stored nor logged.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const BASE_URL = 'https://nimbus.actronair.com.au';
const DEVICE_NAME = 'Gladys Assistant';
const DEVICE_ID = 'gladys-actron-air';
// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this deadline.
export const REQUEST_TIMEOUT_MS = 15_000;

export function createClient({
  fetchImpl = globalThis.fetch,
  dataDir = process.env.ACTRON_DATA_DIR ?? '/data',
  baseUrl = BASE_URL,
  now = () => Date.now(),
} = {}) {
  const pairingFile = join(dataDir, 'actron-pairing.json');
  let credentials = { email: '', password: '' };
  let pairingToken = null;
  let access = null; // { token, expiresAt }

  async function call(path, { method = 'GET', form, json, token } = {}) {
    const headers = {};
    let body;
    if (form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(form).toString();
    } else if (json) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(json);
    }
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      const error = new Error(`Actron cloud answered HTTP ${response.status} on ${path}`);
      error.status = response.status;
      throw error;
    }
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  }

  async function loadPairing() {
    try {
      const saved = JSON.parse(await readFile(pairingFile, 'utf8'));
      return saved.email === credentials.email ? saved.pairingToken : null;
    } catch {
      return null;
    }
  }

  async function pair() {
    if (!credentials.email || !credentials.password) {
      throw new Error('Actron Air e-mail and password are not configured');
    }
    const result = await call('/api/v0/client/user-devices', {
      method: 'POST',
      form: {
        username: credentials.email,
        password: credentials.password,
        client: 'ios',
        deviceName: DEVICE_NAME,
        deviceUniqueIdentifier: DEVICE_ID,
      },
    });
    if (!result.pairingToken) throw new Error('Actron cloud did not return a pairing token');
    await mkdir(dirname(pairingFile), { recursive: true });
    await writeFile(
      pairingFile,
      JSON.stringify({ email: credentials.email, pairingToken: result.pairingToken }),
      { mode: 0o600 },
    );
    return result.pairingToken;
  }

  async function accessToken() {
    if (access && access.expiresAt > now() + 30_000) return access.token;
    pairingToken ??= (await loadPairing()) ?? (await pair());
    let result;
    try {
      result = await call('/api/v0/oauth/token', {
        method: 'POST',
        form: { grant_type: 'refresh_token', refresh_token: pairingToken, client_id: 'app' },
      });
    } catch (error) {
      // A revoked pairing token: pair again once with the credentials.
      if (error.status !== 400 && error.status !== 401) throw error;
      pairingToken = await pair();
      result = await call('/api/v0/oauth/token', {
        method: 'POST',
        form: { grant_type: 'refresh_token', refresh_token: pairingToken, client_id: 'app' },
      });
    }
    access = {
      token: result.access_token,
      expiresAt: now() + Number(result.expires_in ?? 0) * 1000,
    };
    return access.token;
  }

  const authed = async (path, options = {}) =>
    call(path, { ...options, token: await accessToken() });

  return {
    /** Apply new credentials: drops every token tied to the previous account. */
    setCredentials({ email, password }) {
      if (email !== credentials.email) pairingToken = null;
      credentials = { email, password };
      access = null;
    },
    async listSystems() {
      const result = await authed('/api/v0/client/ac-systems?includeNeo=true');
      return (result._embedded?.['ac-system'] ?? []).map((system) => ({
        serial: String(system.serial),
        name: system.description || system.nicknamee || `Actron ${system.serial}`,
      }));
    },
    async getStatus(serial) {
      const result = await authed(
        `/api/v0/client/ac-systems/status/latest?serial=${encodeURIComponent(serial)}`,
      );
      return result;
    },
    async sendCommand(serial, command) {
      await authed(`/api/v0/client/ac-systems/cmds/send?serial=${encodeURIComponent(serial)}`, {
        method: 'POST',
        json: { command: { ...command, type: 'set-settings' } },
      });
    },
  };
}
