# Neurio / Generac PWRview

Überwachen Sie Ihren Neurio / Generac PWRview Energiemonitor in Gladys: aktuelle Leistung, Tagesenergie und Solarerzeugung aus der Neurio-Cloud.

## Installation

Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen. Suchen Sie **Neurio / Generac PWRview** und klicken Sie auf **Installieren**.

## Konfiguration

Erstellen Sie im [Neurio-Entwicklerportal](https://neurio.docs.apiary.io/) eine App, um eine **Client-ID** und ein **Client-Secret** zu erhalten, und tragen Sie beide im Tab **Konfiguration** ein. Die _Sensor-ID_ ist optional (es wird der erste Sensor des Kontos verwendet). Klicken Sie auf **Verbindung testen** und fügen Sie das Gerät dann im Tab Erkennung hinzu. Eine Internetverbindung ist nötig: Die Daten stammen aus der Neurio-Cloud (kein lokaler Zugriff).

## Geräte

Ein Gerät pro Sensor mit vier Merkmalen: Verbrauchsleistung (W), Tagesverbrauch (kWh), Erzeugungsleistung (W) und Tageserzeugung (kWh). Die Werte werden alle _Aktualisierungsintervall_ Sekunden gelesen (Standard 300, mindestens eine Minute).

## Szenen und Dashboards

- **Auslöser „Hoher Verbrauch“**: feuert, wenn die Verbrauchsleistung die _Schwelle für hohen Verbrauch_ überschreitet (einmal pro Überschreitung; 0 deaktiviert ihn). Variablen: `power`, `threshold`.
- **Aktion „Neurio-Messwerte aktualisieren“**: liest den Sensor jetzt und liefert `consumption_power`, `generation_power` und `daily_consumption`.
- **Widget „Neurio-Leistung“**: Live-Verbrauch, Tagesenergie, Status der Cloud-Verbindung und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-neurio-generac-pwrview/issues).
