// Device type: ZONE (one per existing zone of a system, id = "<serial>-<index>").

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { externalIdsOf } from '../ids.js';

export const zone = {
  key: 'zone',

  buildDevice(gladys, snapshot, zoneInfo) {
    const ids = externalIdsOf(gladys, snapshot.serial).zone(zoneInfo.index);
    return {
      name: `${snapshot.name} - ${zoneInfo.name}`,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Zone on/off',
          external_id: ids.power,
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: false,
        },
        {
          name: 'Zone temperature',
          external_id: ids.temperature,
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -20,
          max: 60,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Zone target temperature',
          external_id: ids.target,
          category: DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: 10,
          max: 35,
          read_only: false,
          has_feedback: true,
          keep_history: false,
        },
      ],
    };
  },

  command(gladys, snapshot, zoneInfo, featureExternalId, value) {
    const ids = externalIdsOf(gladys, snapshot.serial).zone(zoneInfo.index);
    if (featureExternalId === ids.power) {
      // The cloud takes the whole array of enabled zones.
      const enabled = [...snapshot.enabledZones];
      enabled[zoneInfo.index] = Number(value) === 1;
      return { 'UserAirconSettings.EnabledZones': enabled };
    }
    if (featureExternalId === ids.target) {
      const key = snapshot.mode === 'HEAT' ? 'Heat' : 'Cool';
      return { [`RemoteZoneInfo[${zoneInfo.index}].TemperatureSetpoint_${key}_oC`]: Number(value) };
    }
    throw new Error(`Feature ${featureExternalId} is read-only`);
  },
};
