// Scene actions (manifest `scene_actions`), keyed by the manifest key.
// Scene TRIGGERS are fired by src/system.js on a change between two reads.

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODE_BY_NAME } from './mapping.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_mode(gladys, { fields, ctx }) {
    const serial = ctx.store.serialOfDevice(gladys, fields.device);
    const mode = MODE_BY_NAME[fields.mode];
    if (!serial) throw new Error(`Unknown air conditioner ${fields.device}`);
    if (!mode) throw new Error(`Unsupported mode ${fields.mode}`);
    logger.info(`Scene action set_mode <- ${serial} ${mode}`);
    // Never fire mode_changed from here: the next poll sees the change, and a
    // scene bound to that trigger would otherwise loop through this action.
    await ctx.client.sendCommand(serial, { 'UserAirconSettings.Mode': mode });
    return { applied: true };
  },

  async refresh(gladys, { ctx }) {
    await ctx.store.sync(gladys, { force: true });
    return { systems: ctx.store.snapshots().length };
  },
};
