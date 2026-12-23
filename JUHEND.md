# Laosüsteem – paigaldusjuhend

Juhend on kirjutatud nii, et selle järgi saab süsteemi üles seada ka ilma programmeerimiskogemuseta. Kogu paigaldus võtab umbes 20–30 minutit.

**Mis kuhu läheb:**

| Osa | Kus asub | Fail(id) |
|---|---|---|
| Andmebaas | Google Sheets (sinu Google'i kontol) | – |
| Taustasüsteem (API) | Google Apps Script, tabeli küljes | `apps-script/Code.gs` |
| Esipaneel (veebileht) | GitHub Pages | `index.html`, `css/`, `js/` |

Kui oled juhendi läbi teinud, on sul kaks aadressi:
- **API aadress** (`https://script.google.com/macros/s/…/exec`) – sellega räägib veebileht taustal. Kasutajad seda ei näe.
- **Rakenduse aadress** (`https://<kasutajanimi>.github.io/laosusteem/`) – selle avavad kõik telefonis ja arvutis.

> **Kui Google'i menüüd on inglise keeles:** Laiendused = *Extensions*, Käivita = *Run*, Juuruta → Uus juurutus = *Deploy → New deployment*, Veebirakendus = *Web app*, Käivita kasutajana: Mina = *Execute as: Me*, Kellel on juurdepääs: Kõik = *Who has access: Anyone*, Halda juurutusi = *Manage deployments*, Uus versioon = *New version*, Täitmislogi = *Execution log*.

---

## 1. Google Sheetsi loomine

1. Ava brauseris [sheets.new](https://sheets.new). Avaneb uus tühi tabel. Kasuta seda Google'i kontot, mille alla andmed peavad jääma.
2. Kliki vasakul üleval pealkirjale „Pealkirjata arvutustabel” ja anna nimeks **Laosüsteem**.

Lehti (Tooted, Kasutajad jne) ei pea käsitsi looma, sest skript loob need sammus 2.

> Tabelit ei pea kellegagi jagama. Laotöötajad kasutavad ainult rakendust, mitte tabelit.

## 2. Apps Scripti kleepimine ja seadistamine

1. Vali tabeli menüüst **Laiendused → Apps Script**. Avaneb uus vaheleht skriptiredaktoriga.
2. Pane projektile nimi: kliki vasakul üleval „Pealkirjata projekt” ja kirjuta **Laosüsteem API**.
3. Redaktoris on avatud fail `Code.gs`, milles on paar rida näidiskoodi. **Kustuta kogu see sisu.**
4. Ava failist `apps-script/Code.gs` kogu sisu, kopeeri see ja kleebi redaktorisse.
5. Salvesta: vajuta **Ctrl+S** (Macis **Cmd+S**) või kettaikooni.
6. Vali redaktori ülaribal funktsioonide rippmenüüst **seadista** ja vajuta **▶ Käivita**.
7. Esimesel korral küsib Google luba:
   - Vajuta **Vaata õigusi** ja vali oma Google'i konto.
   - Kuvatakse hoiatus „Google ei ole seda rakendust kinnitanud”. See on tavaline, sest skript on sinu enda oma. Vajuta **Täpsem** ja siis **Mine lehele Laosüsteem API (ebaturvaline)**.
   - Vajuta **Luba**.
8. Allosas avaneb **Täitmislogi**, kus on rida:
   `Seadistus tehtud. Esimese admini loomise SEADISTUSKOOD: 1A2B3C4D`
   **Kirjuta see 8-märgiline kood üles**, sest seda läheb vaja sammus 6.
9. Mine tagasi tabeli vahelehele. Tabelis on nüüd lehed Tooted, Koodid, Riiulid, Liikumised, Kasutajad, Seansid, Saldod, Sildipõhjad ja Loendurid.

> Kui värskendad tabelit, tekib ülaribale menüü **Laosüsteem → Seadista / näita seadistuskoodi**. Sellega saad koodi hiljem uuesti vaadata. `seadista` võib käivitada mitu korda, sest olemasolevaid andmeid see ei muuda.

## 3. API juurutamine (avaldamine veebirakendusena)

1. Vajuta Apps Scripti redaktoris paremal üleval **Juuruta → Uus juurutus**.
2. Kliki ratta ikoonil () sõna „Valige tüüp” kõrval ja vali **Veebirakendus**.
3. Täida väljad:
   - **Kirjeldus:** `Laosüsteem`
   - **Käivita kasutajana:** **Mina** (sinu e-post)
   - **Kellel on juurdepääs:** **Kõik**
4. Vajuta **Juuruta**.
5. Kopeeri **Veebirakenduse URL**. See lõpeb `/exec`-iga. See ongi **API aadress**.
6. Kontroll: ava see aadress uues vahelehes. Peaksid nägema umbes sellist teksti:
   `{"ok":true,"data":{"versioon":"1.0.0-etapp1","nouabSeadistust":true,...}}`

> **Miks „Kõik”?** Telefonid ei ole sinu Google'i kontoga sisse logitud. Andmed on sellegipoolest kaitstud, sest iga päring kontrollib serveris rakenduse sisselogimist (kasutajanimi ja PIN). Ilma kehtiva seansita ei näita API andmeid ega luba neid muuta.

### Hiljem: koodi uuendamine (TÄHTIS)

Kui kleebid hiljem uue `Code.gs` versiooni (järgmised etapid), siis **ära tee uut juurutust**, sest see annaks uue aadressi. Tee nii:

1. Kleebi uus kood ja salvesta.
2. Vali **Juuruta → Halda juurutusi**.
3. Vali olemasolev juurutus ja vajuta pliiatsit (Muuda).
4. Vali **Versioon:** **Uus versioon** ja vajuta **Juuruta**.

Aadress jääb samaks.

### Soojendus (soovituslik)

Apps Script „jahtub” pärast mõneminutilist pausi maha ja esimene päring võtab siis mitu sekundit kauem. Selle vähendamiseks (tee see enne uue versiooni juurutamist, sest see annab ka vajaliku loa):

1. Apps Scripti redaktoris vali ülal funktsioonide valikust **paigaldaSoojendus** ja vajuta **Käivita**.
2. Esimesel korral küsib Google luba („Lubada käivitajate haldamist”). Anna luba samamoodi nagu punktis 2.
3. Logis on „Soojendus paigaldatud…”. Edaspidi käivitub funktsioon **soojenda** iga 5 minuti järel (vaata vasakult ⏰ **Käivitajad**).

Eemaldamiseks käivita **eemaldaSoojendus**. Google ei taga, et see veebirakendust alati kiiremaks teeb. Mõju näed arendusrežiimis (SEADED → Näita aegu).

### Leht Saldod

Leht **Saldod** hoiab iga toote praegust saldot ja olekut, et serveril ei peaks iga kord kõiki liikumisi läbi lugema. Rakendus uuendab seda ise, käsitsi seda muuta pole vaja. Kui muudad või kustutad **Liikumiste** lehel ridu käsitsi, ava seejärel **SEADED → Kontrolli saldosid** ja vajadusel **Paranda Saldode leht**.

## 4. Esipaneeli üleslaadimine GitHub Pagesisse

### 4.1 API aadressi lisamine faili `js/config.js`

Ava fail `js/config.js` (nt Notepadiga) ja pane sammus 3 kopeeritud aadress jutumärkide vahele:

```js
window.LAO_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfy...../exec'
};
```

Salvesta fail. Seda saab teha ka hiljem otse GitHubis (vt 4.4).

### 4.2 Repo loomine

1. Logi sisse [github.com](https://github.com) kontole.
2. Vajuta paremal üleval **+ → New repository**.
3. **Repository name:** `laosusteem`
4. Vali **Public**. GitHub Pages on tasuta ainult avalikele repodele. Koodis ei ole paroole ega andmeid, need on ainult sinu Google'i tabelis.
5. Vajuta **Create repository**.

### 4.3 Failide üleslaadimine

1. Kliki uue repo lehel lingil **uploading an existing file**.
2. Lohista brauseriaknasse **kogu kausta sisu**: `index.html`, kaustad `css`, `js`, `apps-script` ning failid `JUHEND.md` ja `README.md`. Kaustad tuleb lohistada kaustadena, et struktuur säiliks.
3. Vajuta all **Commit changes**.

### 4.4 GitHub Pagesi sisselülitamine

1. Ava repos **Settings → Pages** (vasakus menüüs).
2. Vali **Source** alt **Deploy from a branch**.
3. Vali **Branch** alt `main` ja kaust `/ (root)`, siis vajuta **Save**.
4. Oota 1–2 minutit ja värskenda lehte. Üles ilmub teade „Your site is live at **https://<kasutajanimi>.github.io/laosusteem/**”.

Kui pead `config.js` faili hiljem muutma, ava GitHubis `js/config.js`, vajuta pliiatsit (), muuda ja vajuta **Commit changes**. Leht uueneb umbes minutiga.

> **Soovitus:** kui annad mulle repole ligipääsu, saan järgmiste etappide muudatused otse sinna panna ja sa ei pea faile käsitsi üles laadima.

## 5. API aadressi seadistamine

Kui panid aadressi faili `config.js` (samm 4.1), on see tehtud ja kehtib kõigis seadmetes.

Kontroll:

1. Ava rakenduse aadress.
2. Vajuta sisselogimislehel **Seaded** ja seejärel **Testi ühendust**.
3. Peaks tulema vastus „Ühendus töötab. Serveri versioon 1.0.0-etapp1.”

Aadressi saab muuta ka Seadete lehel, aga see kehtib ainult selles ühes seadmes. Sellest on abi testimisel.

## 6. Esimese admin-kasutaja loomine

1. Ava rakenduse aadress.
2. Sisselogimisvormi all on link **„Süsteem on seadistamata – loo esimene admin”**. Kliki sellel.
3. Täida väljad:
   - **Seadistuskood:** sammus 2 üles kirjutatud kood
   - **Kasutajanimi:** nt `mari` (väiketähed, ilma tühikuteta; sellega logid edaspidi sisse)
   - **Täisnimi:** nt `Mari Maasikas`
   - **PIN:** 4–6 numbrit, kaks korda
4. Vajuta **Loo admin ja logi sisse**.

Seadistuskood kehtib ühe korra. Kui esimene admin on loodud, saab uusi kasutajaid lisada ainult admin, vaates **KASUTAJAD**.

## 6b. Kaamera luba telefonis

Kui avad esimest korda SKANNI, SISSE, VÄLJA või TÖÖRIISTA vaate, küsib brauser luba kaamerat kasutada. Vasta **Luba / Allow**.

- **Kui vajutasid kogemata „Keela”:**
  - **Android Chrome:** puuduta aadressiriba vasakus servas olevat ikooni → **Õigused** → **Kaamera** → **Luba**.
  - **iPhone Safari:** ava **Seaded → Safari → Kaamera** ja vali **Küsi** või **Luba**.
- **Et iPhone ei küsiks luba iga kord:**
  - **Safaris:** ava rakendus, puuduta aadressiribal **aA** (või ⋯) → **Veebisaidi seaded** → **Kaamera** → **Luba**. Kõigi saitide jaoks: **Seaded → Rakendused → Safari → Kaamera → Luba**.
  - **Avakuvalt avatud rakenduses** seda seadet pole – iOS küsib luba igal rakenduse avamisel üks kord. Rakenduse sees vaateid vahetades (nt SKANNI → avaleht → VÄLJA) enam uuesti ei küsita (alates v46). Kui see ka häirib, kasuta rakendust Safaris koos ülaltoodud seadega.
- Kaamera lülitatakse sisse ja välja nupuga **Kaamera** skannimisvälja kõrval. Valik jääb seadmesse meelde: telefonis on kaamera vaikimisi sees, arvutis väljas.
- Arvutis töötab USB-vöötkoodiskanner ilma seadistamata. Ava SISSE või VÄLJA, vaata, et kursor oleks skannimisväljas, ja skanni. Skanner vajutab ise Enterit.

### Avaleht

- Üleval suur nupp **Skanni kood** – sobib kõigeks.
- **Mida teed?** – kolm igapäevast tegevust: **Võta laost** (= VÄLJA, varuosa masinale või tööle), **Too lattu** (= SISSE, uus kaup või ülejääk tagasi) ja **Tööriist** (anna välja / võta tagasi).
- **Vaata** – **Laoseis** (otsing, saldod; näitab, mitu toodet on alla miinimumi) ja **Väljas** (kellel on tööriistad).
- All väikesed nupud: **Paiguta riiulile**, **Ajalugu**, **Seaded**. Adminil on lisaks kokkuvolditud **Haldus** (tooted, riiulid, sildid, masinate kulud, kasutajad, konfliktid). Lahendamata konfliktide korral on Haldus kohe lahti ja arv näha.
- **Laoseis** telefonis: üks rida toote kohta (nimi ja saldo, all kood, kategooria, riiul, miinimum). Filtrid on nupu **Filtrid** all. Laotöötaja vajutus reale avab sama kaardi nagu skannimine (VÄLJA/SISSE või tööriista andmine/tagastus), admin näeb tootekaarti.

### Skannimise vaated

- **SKANNI (avalehe ülemine nupp):** skanni ükskõik mida – rakendus pakub ise tegevuse. Varuosal on nupud **− VÄLJA** ja **+ SISSE**, tööriistal **ANNA VÄLJA** või **TAGASTA LATTU**, riiulil näidatakse selle tooteid. Režiimi pole vaja enne valida.
- **Tööriista väljaandmine:** viimati kasutatud saajad on suurte nuppudena – vajutus nimele annab tööriista kohe välja.
- **Kiirrežiim (SISSE ja VÄLJA vaates, linnuke juhise all):** iga skannimine salvestab kohe koguse 1 ilma vormita (VÄLJA puhul viimati valitud masinale). Sama toodet uuesti skannides lisandub veel 1. Vale skannimise korral vajuta **Tühista**. Kui VÄLJA viiks saldo negatiivseks, avaneb tavaline vorm.
- **Silt:** skannitud toote kaardil ja uue toote tulemuses – avab kohe prindiakna.
- **SISSE olemasoleva tootega, millel on riiul:** skanni → vajadusel muuda kogust → **✓ KINNITA SISSE** (riiul jääb samaks). Teisele riiulile panemiseks vajuta **Pane teisele riiulile**.
- **SISSE uue tootega (või tootega ilma riiulita):** skanni toode → **1. Andmed** (uuel tootel nimi, kirjeldus, kogus; olemasoleval kogus, kirjeldus nupu **Lisa kirjeldus** all) → **Edasi: riiul** → **2. Riiul**: kaamera ootab riiuli silti (olemasoleval tootel ka „✓ Jääb riiulile …”) → **3. Kinnita**: kokkuvõte → **✓ KINNITA**. Uus toode luuakse kohe koos riiuli ja kirjeldusega. SKANNI vaates läbib uus kood sama voo. Kiirrežiimis () jääb voog vahele.
- **Uus toode VÄLJA ja TÖÖRIIST vaates:** sisesta nimi → **Salvesta** → rakendus palub kohe **skannida riiuli sildi** (või vali riiul nimekirjast / **Jäta vahele**) → edasi kogus või tööriista väljaandmine. Olemasolevale tootele saab SKANNI vaates riiuli määrata nupuga **Vali riiul**.
- **Toote kirjeldus:** skannitud toote kaardil **Lisa kirjeldus / Muuda kirjeldust** – püsiv tekst toote juures (nt mõõdud, sobivus, kust tellida), näha iga skannimise ajal. Uue toote vormis on väli „Kirjeldus”. Salvestamiseks on vaja internetti. Märkus SISSE/VÄLJA vormis kehtib ainult selle ühe liikumise kohta.
- **Tagastus ilma skannimata:** avalehel **VÄLJAS** → **Tagasta** → **Kinnita tagastus**.
- **Väljalogimine:** ülaribal oma nimele vajutades avanevad SEADED, seal on **Logi välja**.
- **Ilma skannimata:** SISSE, VÄLJA, TÖÖRIIST ja PAIGUTA vaates vajuta **Otsi nime järgi** ja kirjuta osa nimest, koodist, kategooriast või riiulist (nt „filter hf”). Vali toode nimekirjast ja edasi on sama vorm nagu skannimisel. TÖÖRIIST vaates leiab tööriista ka selle järgi, kellel see väljas on. Kui kirjutad nime otse skannimisvälja, näidatakse samuti otsingu tulemusi.

## 6c. Töö ilma internetita

- Iga liikumine salvestatakse kohe telefoni ja kinnitus tuleb kohe. Serverisse saadetakse see taustal.
- Ülaosas olev riba näitab olekut:
  - **✓ Sünkroonitud:** kõik on serveris.
  - **⏳ Ootel: N liikumist:** saatmine käib või ootab ühendust.
  - **⚠ Võrguühendus puudub:** internetti pole.
- Ribale vajutades näed ootel liikumiste nimekirja ja nuppu **Saada kohe**.
- Kui internet tagasi tuleb, saadetakse liikumised automaatselt. Sama juhtub rakenduse uuesti avamisel ja iga 30 sekundi järel.
- Kui server mõnda liikumist vastu ei võta (nt toode on vahepeal kustutatud), näidatakse see nimekirjas punaselt koos põhjusega. Selle saab sealt kustutada.
- **Väljalogimine ei kustuta saatmata liikumisi.** Rakendus hoiatab enne väljalogimist. Liikumised saadetakse hiljem ikkagi selle kasutaja nimel, kes need tegi, ka siis, kui vahepeal logib sisse keegi teine.
- Rakendus avaneb ka ilma internetita, kui see on selles seadmes vähemalt korra internetiga avatud. Näha on viimati laaditud tooted ja saldod.

## 7. Telefoni avakuvale lisamine

Avakuvalt avaneb rakendus nagu tavaline äpp: täisekraanil, ilma brauseri aadressiribata, ja ka ilma internetita.

**Android (Chrome):**

1. Ava rakenduse aadress Chrome'is ja logi sisse.
2. Vajuta paremal üleval **⋮** → **Lisa avakuvale** (või **Installi rakendus**).
3. Kinnita **Lisa**. Avakuvale tekib sinise kastiga ikoon „Ladu”.

**iPhone (Safari):**

1. Ava rakenduse aadress **Safaris** (teistes brauserites see iPhone'is ei tööta).
2. Vajuta allservas jagamisnuppu **⎙** (ruut noolega).
3. Vali **Lisa avakuvale** (Add to Home Screen) → **Lisa**.

Kaamera luba küsitakse avakuvalt avatud rakenduses igal avamisel üks kord (vt 6b).

**Uuendused:** kui GitHubis on uus versioon, laadib rakendus selle taustal alla ja näitab teadet „Rakendus uuendati. Värskenda lehte…”. Siis sulge rakendus ja ava uuesti.

## 8. Sildiprinteri seadistamine brauseris

Sildid prinditakse otse brauserist (**SILDID** või tootekaardil **Prindi silt**). Eraldi programmi pole vaja, piisab printeri tavalisest draiverist. Sildi suurus on sildipõhjas, ja rakendus annab brauserile täpselt sildi suuruse lehe.

**Vaikimisi sildipõhjad:**

| Põhi | Suurus | Milleks |
|---|---|---|
| Tootesilt | 62 × 29 mm rull | Varuosad ja tööriistad: QR ja kood |
| Riiulisilt | 62 × 100 mm rull | Riiulid: suur riiulikood ja QR |
| Väike tööriistasilt | 29 × 29 mm lint | Väikesed tööriistad: QR ja kood |
| A4 kleebiseleht 3×8 | 70 × 37 mm kleebised | Tavalise printeriga kleebiselehele |
| A4 kleebiseleht 4×10 | 48,5 × 25,4 mm kleebised | Tavalise printeriga kleebiselehele |
| P-touch lint 12 mm | pikkus sisu järgi × 12 mm | QR ja kood |
| P-touch lint 18 mm | pikkus sisu järgi × 18 mm | QR ja kood |
| P-touch lint 24 mm | pikkus sisu järgi × 24 mm | QR ja kood |

Kui sinu rull või leht on teise suurusega, vali sarnane põhi → **Muuda / salvesta oma põhjana**, muuda mõõdud ja salvesta. Oma põhjad on kõigil arvutitel kasutada.

**Sildiprinter (nt Brother QL, Zebra, Dymo):**

1. Paigalda printeri draiver tootja kodulehelt ja määra draiveri seadetes paberiks sinu rull (nt 62 mm pidev rull).
2. Rakenduses vali põhi ja vajuta **Testprint**.
3. Brauseri printimisaknas:
   - **Printer:** sildiprinter
   - **Paberi suurus:** sama mis sildil (nt 62 × 29 mm). Chrome valib selle tavaliselt ise.
   - **Veerised:** **Puuduvad** (None)
   - **Skaala:** **100%** / **Vaikimisi**, mitte „Sobita lehele”
   - **Päised ja jalused:** välja
   - **Taustagraafika:** sisse
4. Mõõda testsilt joonlauaga. Kui sisu on nihkes või lõikub, kontrolli veel kord veeriseid ja skaalat.
5. Chrome jätab printeri valiku tavaliselt meelde, aga kontrolli esimestel kordadel ka veeriseid ja skaalat.

**A4 kleebiseleht tavalise printeriga:** vali põhi „A4 kleebiseleht 3×8”, paber **A4**, veerised **Puuduvad**, skaala **100%**. Osaliselt kasutatud lehel määra **Alusta kleebisest nr** (loetakse vasakult paremale, ülevalt alla). Esimest korda prindi tavalisele paberile ja aseta see vastu valguse kleebiselehe peale, et näha, kas kõik kohad klapivad. Vajadusel muuda oma põhjas **Lehe ülaveeris** ja **Lehe vasakveeris**.

**Brother P-touch (PT-P750W jt) TZe lint 12 / 18 / 24 mm:**

1. Arvutis paigalda PT-P750W draiver Brotheri kodulehelt (Windows või Mac) ja ühenda printer USB-ga või Wi-Fi-ga. Pane printerisse sama laiusega lint, mis põhjal (nt TZe-251 = 24 mm valge lint, must kiri).
2. Vali põhi **P-touch lint 24 mm** (või 12 / 18 mm) ja vajuta **Testprint**. Brauseri aknas: veerised **Puuduvad**, skaala **100%**. Paberi suurus peab olema sama, mis lindil (nt 24 mm × 72 mm).
3. Kui silt tuleb lindile risti, kärbitult või väga väikesena, vali põhi → **Muuda / salvesta oma põhjana** → linnuta **Prindi 90° pööratult** → salvesta ja proovi uuesti.
4. Lindi servadele printpea ei ulatu: 24 mm lindil prinditakse ~18 mm, 18 mm lindil ~14 mm ja 12 mm lindil ~9 mm kõrgune ala. Kui sisu lõikub üles- või allapoolt, suurenda oma põhjas **Üla/alaveeris**. Sildi pikkust muudad väljal **Laius**.
5. **iPhone'ist:** AirPrint ei oska lindi suurust valida, seega kasuta nuppu **Jaga pildina** (SILDID-vaates või toote/riiuli „Prindi silt” aknas). Telefon teeb sildist pildi ja avab jagamismenüü: vali **iPrint&Label** (Brotheri äpp) või **Salvesta pilt** ning prindi pilt äpist (äpis vali lindi laius ja koopiate arv). Mitme lindisildi korral küsib rakendus: **Üks riba** (kõik valitud sildid koos kogustega ühe pika pildina, kuni 20 silti pildis, igal sildil mõlemas otsas põhja **Veeris** ehk 10 mm; printer jätab tühja algusosa ~2,5 cm ainult korra, sildid lõikad kriipsude kohalt kääridega lahti) või **Eraldi sildid** (printer lõikab iga sildi ise, aga AirPrint jätab iga sildi ette ~2,5 cm tühja linti). Arvutist Brotheri draiveriga printides lõikab printer iga sildi ise ja tühi algus on ainult töö alguses. Teistel põhjadel tuleb iga kood eraldi pildina üks kord.
6. Kui lülitad põhjas vöötkoodi sisse, on selle joon lindipõhjades 0,282 mm (2 printeri punkti), nii et kood tuleb terav. Väga pikk kood ei mahu sellisena ära ja surutakse sildi laiuseks.

**Lindisildi pikkus:** P-touchi lindipõhjadel arvutatakse pikkus iga sildi sisu järgi, otstesse jääb 10 mm (põhjas väli **Veeris**). Silt on kõige rohkem 50 mm pikk (väli **Max pikkus**): kui sisu ei mahu, jäävad otsad lühemaks (vähemalt 2 mm) ja kood kirjutatakse väiksemalt. QR ja riiulikood on kogu prinditava kõrgusega (24 mm lindil ~18 mm). Printimisel on sildid alati täpselt **Max pikkus** pikad (50 mm, lühem sisu keskel), nii et Macis piisab ühest paberisuurusest iga lindi laiuse kohta: **50 × 24**, **50 × 18** ja **50 × 12 mm**. Rakendus näitab eelvaate all, millise paberisuurusega printida (nt **24 × 50 mm**) – Macis tee see kord kohandatud suuruseks (Prindi süsteemidialoogi abil → Paper Size → Manage Custom Sizes, veerised 0). „Jaga pildina” teeb pildi alati õige pikkusega. Lindisildi pilt on püsti (90° pööratud), sest iPrint&Label paneb pildi laiuse üle lindi – äpis prindituna tuleb silt lindile õigetpidi.

**Tootesildid:** QR-kood vasakul, paremal kood suurelt. Toote nime ega vöötkoodi sildil pole – telefon loeb QR-i, kus on sama kood. Kui kasutad skannerit, mis QR-i ei loe (nt odav USB-laserskanner), vali põhi → **Muuda / salvesta oma põhjana** → linnuta **Tootesildil ka vöötkood**. Siis tuleb QR-i kõrvale vöötkood (umbes 75% QR-koodi kõrgusest) ja kood tekstina.

**Riiulisildid:** igal põhjal (lint, rull, A4) on riiulisildil ainult QR-kood ja suur riiulikood, vöötkoodi pole.

**Vöötkoodi loetavus:** kui rakendus hoiatab, et vöötkood on liiga tihe (pikk kood väikesel sildil), kasuta suuremat silti või lühemat (sise)koodi. QR-kood loeb alati.

## 9. Sidumine Masinakuludega

Masinakulude rakendus (arvutis) saadab laosüsteemi arvetelt lattu võetud kaubad ja masinate nimekirja ning loeb laost väljastused masinatele, et arvestada need masina kuluks.

1. **Uuenda Apps Scripti kood:** kleebi uus `apps-script/Code.gs` ja tee **Juuruta → Halda juurutusi → Muuda → Uus versioon → Juuruta** (vt „Hiljem: koodi uuendamine“). Aadress jääb samaks. Lehte **Masinad** pole vaja ise luua – see tekib esimesel masinate saatmisel.
2. **Masinakuludes:** ava vasakult **Ladu**, kontrolli laosüsteemi aadressi (sama, mis `js/config.js` failis), kirjuta admin-kasutaja nimi ja vajuta **Logi sisse** (küsitakse PIN-i).
3. Vajuta **Sünkroniseeri laoga**. Masinad jõuavad laosüsteemi ja telefoni VÄLJA-vormi tekib valik **Masin**.
4. Telefonis: **VÄLJA** → skanni toode → vali **Masin** → kinnita. Viimati valitud masin jääb telefoni meelde. Masinata väljastus läheb Masinakuludes üldkuluks.

Arvetelt tulnud kaupade hinnad on Masinakuludes (keskmine ostuhind). Laosüsteemis endas saab hinna sisestada SISSE skannimisel (vt jaotis 10).

## 10. Hinnad ja masinate kulud

1. **Uuenda Apps Scripti kood** (versioon 1.9.0-hind) nagu jaotises „Hiljem: koodi uuendamine“. „Seadista” uuesti käivitada pole vaja: veerud `ühikuhind` (Tooted) ning `ühikuhind` ja `summa` (Liikumised) tekivad esimese hinnaga sissetulekuga ise.
2. **Uus toode:** TOOTED → „+ Lisa toode” vormis on väli **Ühikuhind € km-ta** (algsaldo all). Tootekaardi ülaosas on näha keskmine hind ja laoseisu väärtus.
2. **SISSE:** 1. sammus (Andmed) on koguse all väli **Ühikuhind € km-ta**. See on valikuline – tühjaks jättes hinda ei muudeta. Väli näitab toote praegust hinda. SKANNI vaates on sama väli „+ Ühikuhind (SISSE puhul)” all.
3. Toote hind on **kaalutud keskmine**: laos olev kogus vana hinnaga + uus kogus uue hinnaga. Kui laos midagi polnud, saab uueks hinnaks sisestatud hind.
4. **VÄLJA:** vali või kirjuta **Masin** (kui Masinakuludest nimekirja pole, saab nime kirjutada ise; varem kirjutatud nimed tulevad soovitusteks). Väljastusele salvestub toote keskmine hind sel hetkel ja summa = kogus × hind. Hilisem hinnamuutus vanu väljastusi ei muuda.
5. **Masinate kulud** (avalehel all, ainult admin): kulud masinate kaupa valitud perioodil (See kuu / Eelmine kuu / See aasta / Kõik või oma kuupäevad). Rea peale vajutades näed väljastusi. „Masinata (üldkulu)” = masinat ei valitud. Väljastused, mille tootel polnud hinda, on märgitud „hinnata” ja summasse ei lähe. CSV-nupp annab Exceli faili.
6. **Vale hind?** Admin saab toote keskmist hinda parandada tootekaardil (TOOTED → toode → Keskmine ühikuhind). Tööriistade väljaandmine (TÖÖRIIST) ei ole kulu.

---

## Turvalisus lühidalt

- PIN-e ei salvestata tabelisse avatekstina. Veerus `pin_räsi` on soolatud ja korduvalt arvutatud SHA-256 räsi. Lisaks kasutatakse salajast „pipart”, mis asub skripti atribuutides (Apps Script → Projekti seaded → Skripti atribuudid), mitte tabelis.
- Seansivõti jääb ainult telefoni. Lehel `Seansid` on ainult selle räsi, nii et tabelist võtit kätte ei saa.
- 5 järjestikust vale PIN-i lukustab kasutaja 15 minutiks. Admin saab luku kohe eemaldada nupuga **Lähtesta PIN** või **Aktiveeri**.
- **Lukusta** (nt kadunud telefoni korral) muudab kasutaja kõik seansid kohe kehtetuks. Järgmine päring sellest telefonist suunatakse sisselogimisele. Kui telefonis oli veel saatmata liikumisi, võetakse need vastu ainult **KONFLIKTIDE** alla. Saldot ei muuda need enne, kui admin need kinnitab.
- Süsteemi jääb alati vähemalt üks aktiivne admin. Viimast adminit ei saa lukustada ega tavakasutajaks muuta.
- Seadeid (lukustuse aeg, seansi kehtivus jms) saab muuta faili `Code.gs` alguses plokis `SEADED`.

**Kui seadistuskood on kadunud ja admini PIN ununenud:** kustuta tabeli lehel `Kasutajad` kõik andmeread (päis jääb alles), käivita uuesti `seadista` ja loo uus esimene admin.
