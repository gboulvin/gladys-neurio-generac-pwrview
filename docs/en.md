# Neurio / Generac PWRview

Monitor your Neurio / Generac PWRview energy monitor from Gladys: live power, daily energy, and solar generation, read from the Neurio cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Neurio / Generac PWRview** and click **Install**.

## Configuration

Create an app in the [Neurio developer portal](https://neurio.docs.apiary.io/) to get a **client ID** and a **client secret**, and enter them in the **Configuration** tab. The _Sensor ID_ is optional (the first sensor of the account is used). Click **Test the connection**, then go to the Discovery tab to add the device. The integration needs an Internet connection: the data comes from the Neurio cloud (no local access).

## Devices

One device per sensor with four features: consumption power (W), daily consumption (kWh), generation power (W) and daily generation (kWh). Values refresh every _Refresh interval_ seconds (300 by default, one minute minimum).

## Scenes and dashboards

- **Trigger “High consumption”**: fires when the consumed power rises above the _High consumption threshold_ (once per crossing; 0 disables it). Variables: `power`, `threshold`.
- **Action “Refresh Neurio readings”**: reads the sensor now and returns `consumption_power`, `generation_power` and `daily_consumption`.
- **Widget “Neurio power”**: live consumption, today's energy, cloud connection state and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-neurio-generac-pwrview/issues).
