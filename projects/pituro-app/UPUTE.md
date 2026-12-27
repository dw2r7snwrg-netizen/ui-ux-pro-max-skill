# Pituro aplikacija: povezivanje s pravom bazom

Dok ovo nije napravljeno, aplikacija radi s oglednim podacima. Sve se može napraviti i s mobitela.

## 1. Firebase (besplatni paket Spark, bez kartice)
1. Otvorite https://console.firebase.google.com i prijavite se Google računom firme.
2. **Create a project**, ime `Pituro`. Google Analytics nije potreban.
3. **Build > Authentication > Get started > Email/Password > Enable > Save.**
4. **Build > Firestore Database > Create database.** Lokacija u Europi (npr. `eur3`), način **Production mode**.
5. U kartici **Rules** obrišite sve, zalijepite cijeli sadržaj datoteke `firestore.rules` i pritisnite **Publish**.
6. **Project settings > Your apps > Web `</>`**, ime `Pituro`. Prikaže se `firebaseConfig`.
   Te vrijednosti upisuju se u `js/postavke.js` (umjesto `null`), a `projectId` i `apiKey` i u `BAZA` u `projects/pituro/index.html`.
   One nisu tajna: podatke čuvaju pravila iz koraka 5. Lozinke i „service account” ključeve nikad ne šaljite nikome.

## 2. Adresa
GitHub: **Settings > Pages > Deploy from a branch > main, / (root) > Save.** Aplikacija je tada na
`https://<korisnik>.github.io/<repozitorij>/projects/pituro-app/`. Kod je javan, podaci firme nisu.

## 3. Prvi ulazak
Vlasnik ulazi **odmah** nakon koraka 1 i 2: **Prvi put ovdje** > e-mail i lozinka > potvrda iz e-maila > **Postavi firmu**.
Prva osoba s potvrđenim e-mailom postaje vlasnik, i to se kasnije ne može ponoviti.
Zatim **Ljudi > Dodaj osobu > Pošalji pozivnicu**.

## Dobro je znati
- Aplikacija čuva osobne podatke klijenata, pa stranica s obrascem treba kratku obavijest o privatnosti.
- Besplatni paket ima dnevnu granicu čitanja i pisanja. Za malu firmu je dovoljan; potrošnja se vidi u konzoli pod **Usage**.

## Za razvoj
`npm install`, zatim `npm test` (logika), `npm run test:baza` (pravila), `npm run test:ui` (sučelje), `npm run test:prijava` (cijeli put).
Pregled: `node test/posluzitelj.mjs 5173`. Nakon promjene datoteka povećajte `IME` u `sw.js`.

Ikone: Lucide (ISC). Slova: Barlow, Source Sans 3, Archivo (SIL OFL). Firebase JS SDK (Apache 2.0).
