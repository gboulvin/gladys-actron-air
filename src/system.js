// -----------------------------------------------------------------------------
// Shared state of the Actron systems: parsing of the cloud status, one cached
// read for every device, publication of the states and firing of the scene
// triggers (on a CHANGE between two reads, never on the first one).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODE_TO_GLADYS, FAN_TO_GLADYS } from './mapping.js';
import { externalIdsOf } from './ids.js';

const logger = createLogger({ name: 'system' });

export const TRIGGER_MODE_CHANGED = 'mode_changed';
export const TRIGGER_SYSTEM_OFFLINE = 'system_offline';

/** Turn the raw cloud status into a flat snapshot. */
export function parseStatus(system, raw) {
  const state = raw?.lastKnownState ?? {};
  const settings = state.UserAirconSettings ?? {};
  const master = state.MasterInfo ?? {};
  const enabled = settings.EnabledZones ?? [];
  const zones = (state.RemoteZoneInfo ?? [])
    .map((zone, index) => ({
      index,
      exists: zone.NV_Exists !== false,
      name: zone.NV_Title || `Zone ${index + 1}`,
      on: Boolean(enabled[index]),
      temperature: zone.LiveTemp_oC,
      setpointCool: zone.TemperatureSetpoint_Cool_oC,
      setpointHeat: zone.TemperatureSetpoint_Heat_oC,
    }))
    .filter((zone) => zone.exists);
  return {
    serial: system.serial,
    name: system.name,
    online: raw?.isOnline?.Reachable ?? raw?.isOnline ?? true,
    on: Boolean(settings.isOn),
    mode: String(settings.Mode ?? 'AUTO').toUpperCase(),
    fan: String(settings.FanMode ?? 'AUTO')
      .toUpperCase()
      .replace(/\+CONT$/, ''),
    setpointCool: settings.TemperatureSetPoint_Cool_oC,
    setpointHeat: settings.TemperatureSetPoint_Heat_oC,
    temperature: master.LiveTemp_oC,
    humidity: master.LiveHumidity_pc,
    enabledZones: enabled.map(Boolean),
    zones,
  };
}

/** The target temperature that matters in the current mode. */
export const targetOf = (snapshot) =>
  snapshot.mode === 'HEAT' ? snapshot.setpointHeat : snapshot.setpointCool;

/** States to publish for one snapshot, keyed by feature external_id. */
export function statesOf(gladys, snapshot) {
  const ids = externalIdsOf(gladys, snapshot.serial);
  const states = [
    [ids.ac.power, snapshot.on ? 1 : 0],
    [ids.ac.mode, MODE_TO_GLADYS[snapshot.mode]],
    [ids.ac.fan, FAN_TO_GLADYS[snapshot.fan]],
    [ids.ac.target, targetOf(snapshot)],
    [ids.ac.temperature, snapshot.temperature],
    [ids.ac.humidity, snapshot.humidity],
  ];
  for (const zone of snapshot.zones) {
    const z = ids.zone(zone.index);
    states.push(
      [z.power, zone.on ? 1 : 0],
      [z.temperature, zone.temperature],
      [z.target, snapshot.mode === 'HEAT' ? zone.setpointHeat : zone.setpointCool],
    );
  }
  return states
    .filter(([, state]) => typeof state === 'number' && Number.isFinite(state))
    .map(([device_feature_external_id, state]) => ({ device_feature_external_id, state }));
}

export function createSystemStore({ client, getConfig, now = () => Date.now() }) {
  let snapshots = new Map(); // serial -> snapshot
  let lastSync = 0;
  let inFlight = null;

  async function fetchAll() {
    const systems = await client.listSystems();
    const next = new Map();
    for (const system of systems) {
      next.set(system.serial, parseStatus(system, await client.getStatus(system.serial)));
    }
    return next;
  }

  async function fireTriggers(gladys, previous, next) {
    for (const [serial, snapshot] of next) {
      const before = previous.get(serial);
      if (!before) continue;
      const device = externalIdsOf(gladys, serial).ac.device;
      if (before.mode !== snapshot.mode) {
        await gladys.publishSceneEvent(TRIGGER_MODE_CHANGED, { device, mode: snapshot.mode });
      }
      if (before.online && !snapshot.online) {
        await gladys.publishSceneEvent(TRIGGER_SYSTEM_OFFLINE, { device });
      }
    }
  }

  async function doSync(gladys) {
    const next = await fetchAll();
    const previous = snapshots;
    snapshots = next;
    lastSync = now();
    const states = [...next.values()].flatMap((snapshot) => statesOf(gladys, snapshot));
    if (states.length > 0) await gladys.publishStates(states);
    await fireTriggers(gladys, previous, next).catch((error) =>
      logger.warn(`Scene event failed: ${error.message}`),
    );
    return next;
  }

  return {
    snapshots: () => [...snapshots.values()],
    snapshotOf: (serial) => snapshots.get(serial),
    /** Read the cloud and publish, unless a recent read is still fresh. */
    async sync(gladys, { force = false } = {}) {
      const maxAge = force ? 0 : getConfig().poll_frequency * 1000;
      if (!inFlight && now() - lastSync < maxAge) return false;
      inFlight ??= doSync(gladys).finally(() => {
        inFlight = null;
      });
      await inFlight;
      return true;
    },
    /** Serial of the system whose air-conditioner device has this external_id. */
    serialOfDevice(gladys, externalId) {
      return this.snapshots().find(
        (snapshot) => externalIdsOf(gladys, snapshot.serial).ac.device === externalId,
      )?.serial;
    },
  };
}
