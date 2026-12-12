# Plan: visa nyttan och nästa steg i Hydro-Screen

## Omfattning
Genomför de första tre tilläggen i er uppgift, i separata steg. Efter varje steg: kontrollera resultatet, rapportera ändrade filer och körda tester och stanna för ert klartecken.

Behåll koncentrationen ×2, modellens rangordning, screeningdata, AI-analysen och reglerna för granskningsstatus. Inga nya AI-anrop, reglage eller inställningar. Import av fältmätningar och kalibrering ingår inte.

## Steg 1: Vad köper N undersökningar?
Placera ett enda kort i sidopanelen före undersökningslistan, utan att täcka kartan eller duplicera de tre huvudindikatorerna.

Visa ett neutralt linjediagram med antal undersökningar 1–100 och förväntade träffar enligt modellen:
- Modellens ordning: summera `p2` i den befintliga rangordningen.
- Största floderna först: samma kandidatpool, sorterad på `q50` fallande.
- Slump: antal undersökningar × kandidatpoolens genomsnittliga `p2`.

Alla linjer börjar i origo. Poolen följer den aktiva listans land- och datakällsurval; kartans visningsgräns påverkar inte jämförelsen. Isinställningarna får påverka modellens ordning som i dag, men träffarna beräknas fortfarande med `p2`.

Visa en fast sammanställning för 25 undersökningar: förväntade träffar för alla tre alternativen, kostnad cirka 625 000 € vid antagna 25 000 € per undersökning samt kostnad per förväntad träff för modellordningen och flodalternativet. Diagrammets övriga värden ska kunna läsas med pekare, tryck och tangentbord utan ett nytt reglage. Vid färre än 25 kandidater: visa det faktiska antalet, motsvarande kostnad och avsluta kurvorna där poolen tar slut. Vid noll träffar: visa att kostnad per träff inte kan beräknas.

Märk träffarna **modell** och kostnaden **antagande**. Förklara: ”Modellens egna sannolikheter, inte validerade mot verkliga platser. Jämförelsen är delvis cirkulär.” Inget påstående om bekräftade platser eller uppmätta besparingar. Den valfria energiuppskattningen utelämnas.

**Kontroll:** oberoende summering av topp 25 `p2`, samma pool för alla alternativ, gemensamt origo, små/tomma urval och noll träffar. Kontrollera båda språken och liten skärm.

## Steg 2: Exportera undersökningspaket (topp 25)
Lägg knappen intill undersökningslistan. Ett klick laddar ned CSV och öppnar en utskriftsvänlig paketvy med samma topp 25 i samma ordning. Om urvalet är mindre exporteras bara de tillgängliga verken, med tydligt antal.

CSV innehåller rang, id, namn, land, modellklass, granskningsstatus, `p2`, beräknat koncentrationsbehov, isklass och källa, nästa mätning, analysflaggor och källadresser när en aktuell analys finns. Saknad analys markeras tydligt; den får inte startas automatiskt.

Paketvyn visar ett verk per utskriftssektion: koordinater och kartposition, tydligt märkta observationer/modelltal/antaganden/okända värden, status och flaggor med källor samt befintlig fältplan. Återanvänd fältplanens innehåll genom att skilja det från dess nuvarande dialog, utan att ändra mätinstruktioner eller beslutsregel. Varje verks sektion har datum, ”Modellens egna siffror, ej validerade” och datakällorna. Sidbrytning sker mellan verken; inget innehåll får klippas för att tvinga in långa analyser på en fysisk sida.

Paketet skapas från redan laddad screening och aktuella sparade analyser. Ingen ny granskning eller agentchatt och inga AI-anrop. Utskrift sker med webbläsarens **Skriv ut / spara som PDF**. Om en ny flik blockeras erbjuds paketvyn i samma flik.

**Kontroll:** 25 datarader plus rubrik i fullt urval, CSV-escaping, korrekt status och källor, mindre urval, språk och oförändrad ordning. Kontrollera att paketet öppnas utan analys-/agentanrop och att utskriftslayouten behåller allt innehåll.

## Steg 3: Guidad första vy
Visa en kort, avvisningsbar guide vid första besöket och lägg **Visa guide** i sidhuvudet.

1. Kartans färger: grön prioriterad kandidat, gul kandidat, grå utesluten. Markera teckenförklaringen.
2. Ett verk: förklara observation, modell, antagande och okänt. Markera kandidatytan utan att välja ett verk automatiskt; ett sådant val kan i dag starta agentchatten.
3. Nyttan med rangordningen: markera undersökningsplaneraren och förklara att jämförelsen bygger på modellens egna sannolikheter.

Guiden ska inte blockera kartan. Nästa, föregående och stäng ska fungera med tangentbord; Esc stänger. Spara endast att introduktionen avvisats i `localStorage`, läst efter att sidan laddats i webbläsaren. Den visas inte automatiskt igen efter omladdning, men **Visa guide** kan alltid öppna den. Svenska och engelska följer språkvalet.

**Kontroll:** första besök, avvisning, omladdning, återöppning, Esc, tangentbord, karta fortsatt användbar och smal skärm. Guiden får inte utlösa AI-anrop.

## Tekniska detaljer
- `src/lib/hydro/model.ts` har redan `ranked`, `isExcluded` och `neededFlow`; återanvänd dem utan att ändra modellens matematik. Lägg jämförelsens beräkningar i en separat testbar hjälpfunktion.
- `HydroApp.tsx` äger aktivt datakällsurval, inställningar och rangordnad lista. Låt planerare och export få samma lista därifrån.
- `FieldPlan.tsx` är i dag en dialog med fältplan och valfri analys. Extrahera endast det återanvändbara innehållet för paketvyn.
- `computeStatus` används oförändrad; återanvänd den befintliga kontrollen för aktuell analys och språk. Gamla eller omatchade analyser ska inte presenteras som aktuella.
- Nya texter får svenska original och engelska översättningar i den befintliga språkhanteringen. Tilläggen ska inte beskriva träffar som ”lämpliga platser”.
- Ingen ny tabell, migrering eller tjänst behövs. Paketet skapas från befintliga data, och introduktionsflaggan sparas lokalt enligt uppgiften.
- Kör projektets tester och lint efter varje steg. Läs senaste automatiska typkontroll; kör projektets tillåtna typkontroll om den saknas eller avbröts. Avsluta med produktionsbygge och användarkontroller i webbläsaren, utan betalda AI-körningar.

## Leveransordning och rapportering
Steg 1 → kontroll och rapport → ert klartecken → steg 2 → kontroll och rapport → ert klartecken → steg 3 → slutkontroll och rapport.

Varje rapport anger vad ni kan prova, ändrade filer, tester och vad som återstår eller inte har verifierats. Publicering görs först på er uttryckliga begäran. Den redan publicerade språkfixen är inte en del av dessa tillägg.
