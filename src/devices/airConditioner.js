// Device type: AIR CONDITIONER (one per Actron system, platform id = serial).

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { externalIdsOf } from '../ids.js';
import { FAN_FROM_GLADYS, MODE_FROM_GLADYS } from '../mapping.js';

export const airConditioner = {
  key: 'air-conditioner',

  buildDevice(gladys, snapshot) {
    const ids = externalIdsOf(gladys, snapshot.serial).ac;
    const base = { read_only: false, has_feedback: true, keep_history: false };
    const sensor = { read_only: true, has_feedback: false, keep_history: true };
    return {
      name: snapshot.name,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          ...base,
          name: 'Power',
          external_id: ids.power,
          category: DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.BINARY,
          min: 0,
          max: 1,
        },
        {
          ...base,
          name: 'Mode',
          external_id: ids.mode,
          category: DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.MODE,
          min: 0,
          max: 4,
        },
        {
          ...base,
          name: 'Fan speed',
          external_id: ids.fan,
          category: DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.FAN_SPEED,
          min: 0,
          max: 3,
        },
        {
          ...base,
          name: 'Target temperature',
          external_id: ids.target,
          category: DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: 10,
          max: 35,
        },
        {
          ...sensor,
          name: 'Room temperature',
          external_id: ids.temperature,
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -20,
          max: 60,
        },
        {
          ...sensor,
          name: 'Humidity',
          external_id: ids.humidity,
          category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
        },
      ],
    };
  },

  /** Cloud command for a feature of this device, or throws. */
  command(gladys, snapshot, featureExternalId, value) {
    const ids = externalIdsOf(gladys, snapshot.serial).ac;
    switch (featureExternalId) {
      case ids.power:
        return { 'UserAirconSettings.isOn': Number(value) === 1 };
      case ids.mode: {
        const mode = MODE_FROM_GLADYS[Number(value)];
        if (!mode) throw new Error(`Unsupported mode ${value}`);
        return { 'UserAirconSettings.Mode': mode };
      }
      case ids.fan: {
        const fan = FAN_FROM_GLADYS[Number(value)];
        if (!fan) throw new Error(`Unsupported fan speed ${value}`);
        return { 'UserAirconSettings.FanMode': fan };
      }
      case ids.target:
        // The heating setpoint in heat mode, the cooling one otherwise.
        return {
          [snapshot.mode === 'HEAT'
            ? 'UserAirconSettings.TemperatureSetPoint_Heat_oC'
            : 'UserAirconSettings.TemperatureSetPoint_Cool_oC']: Number(value),
        };
      default:
        throw new Error(`Feature ${featureExternalId} is read-only`);
    }
  },
};
