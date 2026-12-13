# Actron Air

Actron Air air conditioning (Neo, Que): zones, setpoint, mode, fan

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Actron Air** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your Actron Air (Neo or Que) app account. The integration uses the Actron cloud (internet required). The password is exchanged once for a pairing token stored in the integration's private volume; the password itself is never kept. The **Refresh interval** sets how often the cloud is read (one minute minimum). Use **Test the connection** to check your account.

## Usage

Click **Scan** in Gladys: each air conditioner and each existing zone appears as a device.

- **Air conditioner**: power, mode, fan speed, target temperature, room temperature and humidity.
- **Zone**: on/off, temperature and target temperature.

Values: mode 0 = auto, 1 = cool, 2 = heat, 4 = fan only; fan speed 0 = auto, 1 = low, 2 = medium, 3 = high. The target temperature sets the heating setpoint in heat mode and the cooling one otherwise. Temperatures are in Celsius.

## Scenes and dashboards

- **Trigger "Mode changed"**: fired when the mode of an air conditioner changes between two reads (variable: `mode`).
- **Trigger "System offline"**: fired when a system loses its connection to the cloud.
- **Action "Set the mode"**: changes the mode of an air conditioner (auto, cool, heat, fan).
- **Action "Refresh the systems"**: reads the cloud right away (output: number of systems).
- **Widget "Actron Air"**: live room temperature, state of each system and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-actron-air/issues).
