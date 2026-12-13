// -----------------------------------------------------------------------------
// Device registry: discovery from the cloud, and dispatch of the user commands.
// Devices are not static: the systems and their zones come from the account.
// -----------------------------------------------------------------------------

import { airConditioner } from './airConditioner.js';
import { zone } from './zone.js';
import { externalIdsOf } from '../ids.js';
import { TRIGGER_MODE_CHANGED, TRIGGER_SYSTEM_OFFLINE } from '../system.js';

export const DEVICE_BLUEPRINTS = [airConditioner, zone];

/** Keys of the manifest `scene_triggers` the code fires (checked by a test). */
export const SCENE_TRIGGER_KEYS = [TRIGGER_MODE_CHANGED, TRIGGER_SYSTEM_OFFLINE];

/** Discovery payload for every system and zone currently known. */
export function buildDiscoveredDevices(gladys, snapshots) {
  return snapshots.flatMap((snapshot) => [
    airConditioner.buildDevice(gladys, snapshot),
    ...snapshot.zones.map((info) => zone.buildDevice(gladys, snapshot, info)),
  ]);
}

/**
 * Run a user command: find the system and the zone owning the feature, send
 * the cloud command, then publish the commanded value (the cloud is slow to
 * reflect it, the next poll corrects it if the system refused).
 */
export async function runCommand({ gladys, client, store }, feature, value) {
  for (const snapshot of store.snapshots()) {
    const ids = externalIdsOf(gladys, snapshot.serial);
    let command;
    if (Object.values(ids.ac).includes(feature.external_id)) {
      command = airConditioner.command(gladys, snapshot, feature.external_id, value);
    } else {
      const info = snapshot.zones.find((z) =>
        Object.values(ids.zone(z.index)).includes(feature.external_id),
      );
      if (info) command = zone.command(gladys, snapshot, info, feature.external_id, value);
    }
    if (command) {
      await client.sendCommand(snapshot.serial, command);
      await gladys.publishState(feature.external_id, Number(value));
      return;
    }
  }
  throw new Error(`Unknown feature ${feature.external_id}`);
}
