// Fake Actron cloud: a `fetch` replacement answering the Nimbus routes.

export const STATUS = {
  isOnline: true,
  lastKnownState: {
    UserAirconSettings: {
      isOn: true,
      Mode: 'COOL',
      FanMode: 'LOW',
      TemperatureSetPoint_Cool_oC: 23,
      TemperatureSetPoint_Heat_oC: 20,
      EnabledZones: [true, false, false],
    },
    MasterInfo: { LiveTemp_oC: 24.5, LiveHumidity_pc: 48 },
    RemoteZoneInfo: [
      {
        NV_Exists: true,
        NV_Title: 'Living',
        LiveTemp_oC: 24,
        TemperatureSetpoint_Cool_oC: 22,
        TemperatureSetpoint_Heat_oC: 19,
      },
      {
        NV_Exists: true,
        NV_Title: 'Bedroom',
        LiveTemp_oC: 21,
        TemperatureSetpoint_Cool_oC: 24,
        TemperatureSetpoint_Heat_oC: 18,
      },
      { NV_Exists: false },
    ],
  },
};

export function createFakeCloud({ status = STATUS, failPairing = false } = {}) {
  const calls = [];
  const cloud = {
    calls,
    status,
    fetch: async (url, { method = 'GET', headers = {}, body, signal } = {}) => {
      const path = new URL(url).pathname + new URL(url).search;
      calls.push({ method, path, headers, body, signal });
      const reply = (data, code = 200) => ({
        ok: code < 400,
        status: code,
        text: async () => JSON.stringify(data),
      });
      if (path.endsWith('/user-devices')) {
        return failPairing ? reply({}, 401) : reply({ pairingToken: 'pair-1' });
      }
      if (path.endsWith('/oauth/token')) return reply({ access_token: 'acc-1', expires_in: 3600 });
      if (path.includes('/ac-systems?')) {
        return reply({ _embedded: { 'ac-system': [{ serial: 'AB12', description: 'Home' }] } });
      }
      if (path.includes('/status/latest')) return reply(cloud.status);
      if (path.includes('/cmds/send')) return reply({});
      return reply({}, 404);
    },
  };
  return cloud;
}
