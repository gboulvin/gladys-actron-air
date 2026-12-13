// Dashboard widget `actron_status`: live room temperature per system (bound
// to the published features), its state, and a refresh button.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { externalIdsOf } from './ids.js';
import { text } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const STATUS_WIDGET = 'actron_status';
const ACTIONS = { REFRESH: 'refresh' };

function statusOf(snapshot) {
  if (!snapshot.online)
    return {
      value: text('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
      color: WIDGET_COLORS.DANGER,
    };
  if (!snapshot.on)
    return { value: text('Off', 'Éteint', 'Aus', 'Apagado'), color: WIDGET_COLORS.NEUTRAL };
  return { value: snapshot.mode.toLowerCase(), color: WIDGET_COLORS.SUCCESS };
}

export const WIDGETS = {
  [STATUS_WIDGET]: {
    async get(gladys, { ctx }) {
      const snapshots = ctx.store.snapshots();
      logger.debug(`onWidgetGet <- ${STATUS_WIDGET} (${snapshots.length} systems)`);
      if (snapshots.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'No Actron system yet: check the e-mail and password.',
                "Aucun système Actron pour l'instant : vérifiez l'e-mail et le mot de passe.",
                'Noch kein Actron-System: E-Mail und Passwort prüfen.',
                'Aún no hay sistema Actron: compruebe el correo y la contraseña.',
              ),
            },
          ],
        };
      }
      return {
        ttl_seconds: 300,
        components: [
          ...snapshots.map((snapshot) => ({
            type: 'value',
            label: snapshot.name.slice(0, 24),
            icon: 'thermometer',
            device_feature: externalIdsOf(gladys, snapshot.serial).ac.temperature,
          })),
          {
            type: 'status',
            items: snapshots.map((snapshot) => ({
              label: snapshot.name.slice(0, 40),
              icon: 'wind',
              ...statusOf(snapshot),
            })),
          },
          {
            type: 'button',
            label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, ctx }) {
      logger.info(`onWidgetAction <- ${STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await ctx.store.sync(gladys, { force: true });
        return text('Refreshed.', 'Actualisé.', 'Aktualisiert.', 'Actualizado.');
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (fire-and-forget). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
