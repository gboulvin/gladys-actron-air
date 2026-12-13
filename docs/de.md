# Actron Air

Actron-Air-Klimaanlage (Neo, Que): Zonen, Solltemperatur, Modus, Lüfter

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Actron Air** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres Actron-Air-App-Kontos (Neo oder Que) ein. Die Integration nutzt die Actron-Cloud (Internet erforderlich). Das Passwort wird einmal gegen ein Kopplungs-Token getauscht, das im privaten Volume der Integration liegt; das Passwort selbst wird nie gespeichert. Das **Aktualisierungsintervall** legt fest, wie oft die Cloud gelesen wird (mindestens eine Minute). Mit **Verbindung testen** prüfen Sie Ihr Konto.

## Verwendung

Klicken Sie in Gladys auf **Suchen**: jede Klimaanlage und jede vorhandene Zone erscheint als Gerät.

- **Klimaanlage**: Ein/Aus, Modus, Lüfterstufe, Solltemperatur, Raumtemperatur und Luftfeuchtigkeit.
- **Zone**: Ein/Aus, Temperatur und Solltemperatur.

Werte: Modus 0 = Auto, 1 = Kühlen, 2 = Heizen, 4 = nur Lüfter; Lüfterstufe 0 = Auto, 1 = niedrig, 2 = mittel, 3 = hoch. Die Solltemperatur setzt im Heizmodus den Heiz-Sollwert, sonst den Kühl-Sollwert. Temperaturen in Celsius.

## Szenen und Dashboards

- **Auslöser „Modus geändert“**: wird ausgelöst, wenn sich der Modus einer Klimaanlage zwischen zwei Lesungen ändert (Variable: `mode`).
- **Auslöser „System offline“**: wird ausgelöst, wenn ein System die Verbindung zur Cloud verliert.
- **Aktion „Modus einstellen“**: ändert den Modus einer Klimaanlage (Auto, Kühlen, Heizen, Lüfter).
- **Aktion „Systeme aktualisieren“**: liest die Cloud sofort (Ausgabe: Anzahl der Systeme).
- **Widget „Actron Air“**: Raumtemperatur live, Zustand jedes Systems und eine Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-actron-air/issues).
