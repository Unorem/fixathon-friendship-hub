# Svartåfors: källunderlag och korrigering

## Verifierade uppgifter
Operatörens meddelande 2023-05-12 bekräftar installation 2023-05-10 nedströms kraftverket för tester. Linköping Science Parks uppföljning 2024-09-20 beskriver ytterligare tester våren 2024 med telemetri. Ingen öppnad artikel ger djuptransekt eller en hastighets-/tappningsserie som styrker fältregeln.

- https://via.tt.se/pressmeddelande/3347698/ny-typ-av-vattenkraftsturbin-testas-nedstroms-svartafors-vattenkraftstation?publisherId=2746664
- https://linkopingsciencepark.se/seapattern-and-tekniska-verken-successfully-test-the-performance-of-new-hydrokinetic-turbines-in-svartafors-hydropower-plant/
- https://linkopingsciencepark.se/seapattern-takes-major-leap-forward-with-hydrokinetic-energy-system-at-svartafors-hydropower-plant/

Leverantörens sökindexerade testinlägg anger självstart vid 0,9 m/s, maximalt flöde 50 m³/s och potential vid 3,3 m/s. Den direkta sidläsningen misslyckades. Uppgifterna är inte mätserier, medianflöde eller kommersiella driftgränser och används inte som nya kriterier.
https://www.linkedin.com/posts/seapattern_seapattern-mark-ii-activity-7235261178304749568-FVs6

## Bildgranskning
Kommunens publikt åtkomliga bildtjänst har granskats genom metadata och två georefererade bildexporter. Tjänsten namnger datasetet 2023, anger EPSG:3009 och 0,16 m nativ upplösning. Exakt flygdag och fri återpubliceringslicens fastställdes inte; därför publiceras inte bilden i appen.
https://kartor.linkoping.se/arcgis/rest/services/Lingisdata_raster/LMV_Ortofoto_2023_4band/ImageServer?f=pjson

Översiktsbild: 1800 × 1800 pixlar, extent E 178138,646–179490,549 / N 6480889,944–6482241,847, ca 0,751 m/pixel. Detaljutdrag hämtades i samma koordinatsystem och visar kraftverket och kanalområdet. Vattenkanter skymdes av träd/skugga; exakt testposition identifierades inte. Ingen kanalbredd, användbar längd eller bottendjup antas ur denna bild. Råfiler och reproducerbara anrop finns tillfälligt under /tmp/svartafors-research; detta dokument behåller källreferensen och begränsningen.

## Vattenföring
SMHI:s observerade dagliga vattenföringskatalog granskades. Ingen verifierad pegel i just Svartåfors utloppskanal fastställdes. Station 1260 ODENSFORS är på Tämnarån, inte denna Svartån; den ska inte användas här.
https://opendata-download-hydroobs.smhi.se/api/version/latest/parameter/1.json
https://opendata-download-hydroobs.smhi.se/api/version/1.0/parameter/1/station/1260.json

Vattenwebb/S-HYPE är relevant för avrinningsområdet, men exakt SUBID och lokal serie är inte verifierade. Reglerad älvföring är inte automatiskt turbinflöde, och förenklade regleringsmodeller täcker inte all korttidsdrift.
https://www.smhi.se/data/sjoar-och-vattendrag/vattenwebb/om-tjanster-i-vattenwebb/analysverktyg-for-regleringar

## Hypotetisk känslighet, inte platsmätning
Med modellens Q50 12,69 m³/s och en **antagen rektangulär** sektion 36 × 5 m blir Q/A = 0,0705 m/s. Detta säger inte rotorns hastighet. Ett lokalt 5 m djup är inte ett medeldjup, och älvflödet behöver fördelas mellan kanal och andra flödesvägar. En sådan beräkning kan illustrera antagandets betydelse men inte ge nya p-värden.

## Före/efter i Sverige
191 verk: tidigare 0 gröna, 60 gula, 131 grå. Nu 0 gröna, 60 gula, 129 ljusgula kompletteringsfall och 2 grå pumpkraftverk. Svartåfors är ett kompletteringsfall med separat dokumenterad testmarkering. Numerisk rangordning, topp 25, sannolikheter och planerarsummor är oförändrade. Återinkluderingen gäller alla låga flodsträckesannolikheter, inte ett selektivt Svartåfors-undantag.

Ingen fysikalisk gräns sänktes: underlaget räcker inte. Fältjämförelsens utfallsregel och privata lagring är oförändrade. För nya gränser/sannolikheter återstår testposition, djup/rotorfrigång, våt sektion, timvis turbinflöde och lokal hastighet/effektkurva.
