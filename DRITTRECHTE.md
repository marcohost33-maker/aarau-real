# Fremde Bestandteile

Die [Lizenz von Aarau Real](LICENSE.md) schränkt die folgenden Bestandteile nicht ein.

## Geodaten: © swisstopo

Quelle: Bundesamt für Landestopografie swisstopo. Die Daten wurden zugeschnitten, vereinfacht, umgerechnet und komprimiert. Nach den [Nutzungsbedingungen](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste) (gelesen am 30. Dezember 2026) dürfen sie genutzt, verbreitet, bearbeitet und auch kommerziell genutzt werden. Die Quellenangabe ist Pflicht. Sie steht in der App, im README und hier.

| Datensatz | Stand | Verwendung |
|---|---|---|
| swissBUILDINGS3D 3.0 Beta | 2024 | Gebäude und Dächer |
| swissALTI3D | Stadtkern 2021, Region je Kachel | Gelände |
| SWISSIMAGE 10 cm | 2024 | Luftbild |
| swissSURFACE3D Raster | 2020 | mögliche Baumkronen im Stadtkern |
| swissTLM3D | Februar 2026 | Strassen, Gewässer, Wald, Ortsnamen, Brücken |
| swissBOUNDARIES3D | Januar 2026 | Gemeindegrenzen |

Die genauen Dateien stehen mit Adresse in [`entwicklung/src/sources.json`](entwicklung/src/sources.json) und [`entwicklung/region/sources.json`](entwicklung/region/sources.json), ihre Prüfsummen daneben in `checks.json`.

Aarau Real ist ein privates Projekt. Es ist kein Angebot von swisstopo, der Stadt Aarau, eines Kantons oder des Bundes und wird von diesen weder geprüft noch unterstützt.

## Ferne ausserhalb des Modells: Copernicus und ESA

Jura, Mittelland, Schwarzwald und Alpen ausserhalb der swisstopo-Daten stammen aus freien Satellitendaten. Sie wurden zugeschnitten, umgerechnet, vereinfacht, in der Farbe angeglichen und komprimiert. Die Angaben stehen auch in der App. Keine der genannten Stellen prüft oder unterstützt Aarau Real.

| Datensatz | Stand | Verwendung | Angabe im Wortlaut |
|---|---|---|---|
| Copernicus DEM GLO-30 | 2010 bis 2018 | Höhen | produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved |
| Sentinel-2, Stufe L2A | klare Sommertage 2018 bis 2021 | Farben | Contains modified Copernicus Sentinel data 2018–2021 |
| ESA WorldCover 10 m v200 | 2021 | Ortschaften und Seen | © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

Die Dateien holt und verarbeitet [`entwicklung/r21/fern/fern.py`](entwicklung/r21/fern/fern.py), die Aufnahmen stehen in [`szenen.json`](entwicklung/r21/fern/szenen.json).

## Three.js r149: MIT-Lizenz

Copyright © 2010-2023 three.js authors. Der volle Text steht in [`entwicklung/src/Three-LICENSE.txt`](entwicklung/src/Three-LICENSE.txt) und in der App-Datei.

## Fotos

Es sind keine Fotografien von Fassaden, Personen oder Kunstwerken enthalten. Die Malereien an den Dachuntersichten sind freie Entwürfe und keine Abbildungen der Originale.
