// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. Handlers are registered BEFORE connect().
// The Actron logic lives in src/ (client, shared system store, devices).
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createClient } from './src/actron.js';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, runCommand } from './src/devices/index.js';
import { text } from './src/i18n.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createSystemStore } from './src/system.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const client = createClient();
let config = normalizeConfig();
const store = createSystemStore({ client, getConfig: () => config });
const ctx = { client, store };

function applyConfig(raw) {
  config = normalizeConfig(raw);
  client.setCredentials({ email: config.email, password: config.password });
}

// Read the cloud (forced) and publish what was found.
async function publishDiscovery() {
  await store.sync(gladys, { force: true });
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, store.snapshots()));
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the Actron cloud');
  await publishDiscovery();
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (store.snapshots().length === 0) await store.sync(gladys, { force: true });
  await runCommand({ gladys, client, store }, feature, value);
});

// Gladys polls once a minute; the user's interval is applied by the store.
gladys.onPoll(async () => {
  await store.sync(gladys);
});

gladys.onAction('test_connection', async () => {
  const systems = await client.listSystems();
  return text(
    `Connection OK: ${systems.length} Actron system(s) found.`,
    `Connexion OK : ${systems.length} système(s) Actron trouvé(s).`,
    `Verbindung OK: ${systems.length} Actron-System(e) gefunden.`,
    `Conexión OK: ${systems.length} sistema(s) Actron encontrado(s).`,
  );
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, ctx }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, ctx }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, ctx }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  applyConfig(newConfig);
  try {
    await publishDiscovery();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Actron cloud unreachable: ${err.message}`);
    await gladys.setConnectionStatus(false, connectionError).catch(() => {});
  }
  refreshWidgets(gladys);
});

const connectionError = text(
  'Cannot reach the Actron cloud, check the e-mail and password.',
  "Impossible de joindre le cloud Actron, vérifiez l'e-mail et le mot de passe.",
  'Actron-Cloud nicht erreichbar, E-Mail und Passwort prüfen.',
  'No se puede acceder a la nube de Actron, compruebe el correo y la contraseña.',
);

gladys.on('connected', async () => {
  try {
    applyConfig(await gladys.getConfig());
    if (!config.email || !config.password) {
      await gladys.setConnectionStatus(false, connectionError);
      return;
    }
    await publishDiscovery();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
    await gladys.setConnectionStatus(false, connectionError).catch(() => {});
  }
});

gladys.handleShutdown((signal) => logger.info(`Received ${signal} -> graceful shutdown`));

logger.info('Starting the Actron Air integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
