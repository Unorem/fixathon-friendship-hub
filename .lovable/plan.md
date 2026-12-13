# Korrigera screeningen med Svartåfors som referensfall

## Mål
Göra urvalet mer rimligt för hydrokinetiska turbiner i utloppskanaler, med Svartåfors som dokumenterat testfall. Skilja mellan prioritet för platsundersökning, dokumenterad installation och verifierade tekniska kriterier. Inget verk kallas tekniskt lämpligt på grund av färgen.

## Vad som är bekräftat
- Anton anger Svartåfors som SeaPatterns enda installerade plats. Operatörens pressmeddelande bekräftar installation den 10 maj 2023 för en testperiod, men inte dagens driftstatus eller årsproduktion.
- Uppföljningarna från Linköping Science Park beskriver elproduktion vid 2023 års test och ytterligare tester med telemetri våren 2024. De öppnade artiklarna publicerar inte djuptransekt, hastighetens varaktighet eller en verifierad 10 × 20 m-zon.
- Datasetets Svartåfors är `H2031`, namn `Svartafors`, koordinater 58,45 / 15,4919. Q50 är modellerade 12,69 m³/s, Q95 4,57 m³/s och bredden 36 m. Breddens källa är `model`, inte satellitmätning. p2 = 0 och p5 = 0,005. Nuvarande modell sorterar därför bort verket.
- Nuvarande härledning kombinerar djup ≥ 5 m vid Q95 och hastighet > 1,3 m/s vid medianflöde med flodsträckans bredd. Den beskriver inte en uppmätt lokal turbinposition eller kraftverkets faktiska tappning.
- Sannolikheterna är förberäknade i den statiska exporten. Att sänka färggränserna räknar inte om den hydrauliska modellen.
- Sentinel-2:s bästa bandupplösning är 10 m. En zon på 10 × 20 m blir bara ungefär 1 × 2 pixlar: otillräckligt för säker lokal geometri. Ingen satellitbild eller flygbild har ännu mätts i detta arbete.

## Rekommenderad ändring
Korrigera först platsunderlaget och hanteringen av osäker utloppsgeometri, inte alla svenska verks sannolikheter med en gemensam faktor. En framgångsrik testplats kan avslöja ett orimligt antagande, men räcker inte för att kalibrera en generell sannolikhet.

Grönt och gult ska uttrycka undersökningsprioritet. Dokumenterad installation/test får en separat källbelagd markering. Saknad lokal geometri ska inte ensam presenteras som ett bevisat tekniskt avslag. Nya fysiska gränsvärden införs bara när underlaget stödjer dem.

## Arbetsordning

### 1. Bygg ett spårbart referensunderlag
- Lokalisera kraftverksutlopp och testposition med daterade bilder, installationsmaterial och öppna kartor. Skilj kraftverkets referenskoordinat från turbinpositionen.
- Kontrollera tillgång och användningsvillkor för högupplösta ortofoton. Använd Sentinel-2 för översikt och variationer i vattenutbredning, inte som precisionsmätning av den smala kanalen. Skaffa inte avgiftsbelagt material utan separat godkännande.
- Mät synlig kanalbredd och användbar längd där bildens upplösning tillåter det; redovisa mätintervall, bilddatum och källa. Ange okänt om position eller skala inte kan fastställas.
- Sök relevanta SMHI-flödesserier och operatörsuppgifter; skilj observerad vattenföring, reglerad modellserie, maximalt flöde och flöde genom just turbinkanalen. Matcha inte en närliggande serie utan kontroll av avrinningsområde.
- Sammanställ vad som fortfarande saknas: bottendjup, rotorhöjd, hastighetsprofil, tappningsvaraktighet och effektkurva. Bilder av vattenytan verifierar inte dessa.

### 2. Pröva den hydrauliska förklaringen
- Jämför den gamla flodbreddsmodellen med en lokalt avgränsad utloppskanal och reglerad tappning där data finns.
- Redovisa Q/A som en förenklad medelhastighetsberäkning endast när både kanalflöde och våt tvärsnittsarea har stöd. Blanda inte ythastighet, djupmedelhastighet och hastighet vid rotorn.
- SeaPatterns offentliga testinlägg anger självstart vid 0,9 m/s. Kontrollera uppgiften och dess turbinversion; behandla den som en möjlig startgräns, inte bevis för lönsam drift eller ett generellt ersättningskrav för 1,3 m/s.
- Testa separata känslighetsfall för drifthastighet, djup/rotorfrigång och varaktighet bara med redovisade antaganden. Hitta eller återskapa en reproducerbar beräkningskedja innan nya sannolikheter publiceras. Skala inte gamla p-värden.

### 3. Korrigera undersökningsurvalet
- Lägg till en separat, spårbar markering för dokumenterade installationer/tester. Svartåfors ska vara åtkomligt som referensfall trots den gamla modellens nollpoäng, utan påhittad sannolikhet eller AI-bonus i rangordningen.
- Ersätt ett tvärsäkert avslag orsakat av otillräckligt lokalunderlag med en tydlig kategori för kompletterande kontroll. Behåll verkligt styrkta hinder separata.
- Använd samma deterministiska regler för alla verk med motsvarande underlag, inte ett Svartåfors-undantag som gör andra verk gröna.
- Visa före/efter: antal i respektive kategori, vilka som återkommer för kontroll, orsaker och förändringar i topp 25. Ändra grön/gul-gränser endast om känslighetsanalysen motiverar det, med tydlig definition av vad färgerna betyder.
- Om underlaget inte räcker för nya sannolikheter: inför korrigerad osäkerhets-/referenshantering och behåll gamla sannolikheter tydligt märkta som äldre modell. Gör ingen global hydraulisk omkalibrering.

### 4. För samma regler genom hela appen
- Samordna karta, lista, screening, granskningsstatus, guide, agentens platsunderlag och undersökningspaket.
- Vid en faktisk ny fysisk beslutsregel: uppdatera även fältinstruktioner, mätformulär och utfallsberäkning samtidigt. Historiska observationer bevaras och bedömningsversion framgår.
- Planerarens summeringar får bara använda jämförbara modellvärden; testmarkeringar är inte 100-procentiga utfall. Märk äldre resultat och ogiltigförklara återanvändning som bygger på ändrat platsunderlag eller modellversion. Starta inga betalda AI-analyser automatiskt.

### 5. Tester och rapport
- Regressionstest: Svartåfors visas med dokumenterat test och osäker lokalhydraulik, inte med påståendet att gamla fältkrav är uppfyllda.
- Testa att saknad kanalbredd/djup/tappning aldrig blir positiva mätvärden, att startgräns inte blir driftgräns och att samma regel gäller för andra verk.
- Testa nya klassgränser och återinkludering på alla berörda vägar, oförändrad AI-oberoende ordning, versionerad återanvändning och jämförbara export-/planerarsummor.
- Kör befintliga och nya tester, kodkontroller och svenska/engelska kontroller på stor skärm. Inga ytterligare småskärmskontroller.
- Rapportera faktiskt före/efter, använda källor, antaganden och kvarvarande mätbehov. Publicering ingår inte utan uttrycklig begäran.

## Tekniska detaljer
- Gemensam beräkning och klassificering i `src/lib/hydro/model.ts`; observations-/referensdata hålls separata från modellens p-fält.
- Nuvarande export i `src/data/plants.json` bevaras som reproducerbar baslinje tills en ny beräkningskedja verifierats.
- `status.ts`, `survey-planner.ts`, `survey-package.ts` och agentens delade regler uppdateras konsekvent för ändrad klassificering. AI skriver inte numeriska rankningsvärden.
- Ingen ändring av privat fältåtkomst eller kontoprofiler behövs för referensundersökningen.

## Begränsning
Utan lokala mätserier går det att förbättra kandidatfiltrering och dokumentera modellens blindfläckar, men inte påstå att Svartåfors ger en validerad generell modell. Ingen ny gräns på 0,9 m/s, mindre djup eller större koncentrationsfaktor väljs bara för att få fler gröna punkter.

## Källor
- [Operatörens installationsmeddelande, 2023](https://via.tt.se/pressmeddelande/3347698/ny-typ-av-vattenkraftsturbin-testas-nedstroms-svartafors-vattenkraftstation?publisherId=2746664)
- [Testresultat 2023](https://linkopingsciencepark.se/seapattern-and-tekniska-verken-successfully-test-the-performance-of-new-hydrokinetic-turbines-in-svartafors-hydropower-plant/)
- [Uppföljning 2024](https://linkopingsciencepark.se/seapattern-takes-major-leap-forward-with-hydrokinetic-energy-system-at-svartafors-hydropower-plant/)
- [SeaPatterns testinlägg – leverantörsuppgifter](https://www.linkedin.com/posts/seapattern_seapattern-mark-ii-activity-7235261178304749568-FVs6)
- [ESA: Sentinel-2:s upplösning](https://www.esa.int/ga/articles/about-us/directorates/earth-observation-programmes/copernicus/sentinel-2/facts-and-figures)
- [SMHI: reglerade flöden och korttidsregleringens begränsningar](https://www.smhi.se/data/sjoar-och-vattendrag/vattenwebb/om-tjanster-i-vattenwebb/analysverktyg-for-regleringar)
- [Lantmäteriet: ortofoto, åtkomst och avgift](https://geotorget.lantmateriet.se/geodataprodukter/ortofoto-visning-api)
