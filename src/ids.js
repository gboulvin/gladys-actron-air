// External ids of the devices and features. FOREVER: Gladys keys the history,
// scenes and dashboards on them. The platform id is the system serial.

export const AC_TYPE = 'air-conditioner';
export const ZONE_TYPE = 'zone';

export function externalIdsOf(gladys, serial) {
  const ac = gladys.externalIds(AC_TYPE, serial);
  return {
    ac: {
      device: ac.device,
      power: ac.feature('power'),
      mode: ac.feature('mode'),
      fan: ac.feature('fan'),
      target: ac.feature('target'),
      temperature: ac.feature('temperature'),
      humidity: ac.feature('humidity'),
    },
    zone(index) {
      const zone = gladys.externalIds(ZONE_TYPE, `${serial}-${index}`);
      return {
        device: zone.device,
        power: zone.feature('power'),
        temperature: zone.feature('temperature'),
        target: zone.feature('target'),
      };
    },
  };
}
