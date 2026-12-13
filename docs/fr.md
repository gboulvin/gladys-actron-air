# Actron Air

Climatisation Actron Air (Neo, Que) : zones, consigne, mode, ventilation

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Actron Air** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte de l'application Actron Air (Neo ou Que). L'intégration passe par le cloud Actron (internet requis). Le mot de passe est échangé une fois contre un jeton d'appairage stocké dans le volume privé de l'intégration ; le mot de passe lui-même n'est jamais conservé. L'**Intervalle de rafraîchissement** règle la fréquence de lecture du cloud (une minute minimum). **Tester la connexion** vérifie votre compte.

## Utilisation

Cliquez sur **Scanner** dans Gladys : chaque climatiseur et chaque zone existante apparaît comme un appareil.

- **Climatiseur** : marche/arrêt, mode, vitesse de ventilation, température cible, température de la pièce et humidité.
- **Zone** : marche/arrêt, température et température cible.

Valeurs : mode 0 = auto, 1 = froid, 2 = chaud, 4 = ventilation seule ; ventilation 0 = auto, 1 = faible, 2 = moyenne, 3 = forte. La température cible règle la consigne de chauffage en mode chaud, celle de refroidissement sinon. Les températures sont en Celsius.

## Scènes et tableaux de bord

- **Déclencheur « Mode modifié »** : émis quand le mode d'un climatiseur change entre deux lectures (variable : `mode`).
- **Déclencheur « Système hors ligne »** : émis quand un système perd sa connexion au cloud.
- **Action « Régler le mode »** : change le mode d'un climatiseur (auto, froid, chaud, ventilation).
- **Action « Actualiser les systèmes »** : lit le cloud immédiatement (sortie : nombre de systèmes).
- **Widget « Actron Air »** : température de la pièce en direct, état de chaque système et bouton actualiser.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-actron-air/issues).
