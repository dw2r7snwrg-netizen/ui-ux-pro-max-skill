# Pituro aplikacija: plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Interna aplikacija u kojoj firma Pituro vodi upite, poslove, kalendar i ljude.

**Architecture:** Statična web-aplikacija (PWA) u `projects/pituro-app/`. Čista logika je odvojena od sučelja, a
sučelje priča s jednim od dva spremišta istog oblika: ogledno (u memoriji) ili Firebase. Pristup čuvaju pravila baze.

**Tech Stack:** HTML/CSS/JS moduli bez okvira, Firebase Auth + Firestore (vendored bundle), `node --test`, Firebase emulator, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-pituro-app-design.md`

## Global Constraints
- Nitko ne treba Claude račun ni App Store; radi na mobitelu i računalu.
- Bijela `#f6f6f2`, žuta `#fbc80c`, crna `#141412`; Barlow + Source Sans 3; sučelje na hrvatskom.
- Datumi su tekst `YYYY-MM-DD` (lokalni dan), nikad vremenska oznaka.
- Vrijednosti iz baze idu u stranicu samo kao tekst, nikad kao HTML (upite šalju nepoznati ljudi).
- Dodirne površine najmanje 44 px; ogledni podaci uvijek nose vidljivu oznaku.
- Bez cijena, računa, radnih sati i obavijesti.

## Review Focus
1. Upit s HTML-om u imenu ili opisu: prikaže se kao običan tekst (zadatak 3, `ui.mjs`).
2. Osoba uklonjena dok joj je aplikacija otvorena: odmah vidi „Nemate pristup”, a podaci nestaju s uređaja (zadatak 4).
3. Tjedan i mjesec preko Nove godine i pomicanja sata: nijedan dan se ne preskoči ni ponovi (zadatak 1).
4. Dvostruki dodir na „Spremi” ili „Pretvori u posao”: nastane jedan posao (zadatak 3).
5. Kraj prije početka, ili bez kraja: prva greška se objasni uz polje, druga znači jednodnevni posao (zadatak 1).

## Zadatak 1: Logika datuma i poslova
**Files:** Create `js/datumi.js`, `js/pravila.js`, `package.json`; Test `test/logika.test.mjs`

**Produces:**
- `danas(): iso`, `dodajDane(iso,n): iso`, `tjedan(iso): iso[7]` (od ponedjeljka), `mjesec(iso): iso[]` (puni tjedni), `raspon(od,do): string`
- `STATUSI: {id,naziv}[]`, `smije(uloga, 'uredi'|'gotovo'|'ljudi'): boolean`
- `sukobi(poslovi, {id,od,do,ljudi}): {osoba,posao}[]` (ne broji sebe ni gotove poslove)
- `provjeriPosao(p): {greske: {polje: poruka}, posao}`; `upitUPosao(upit): posao`; `telLink(s)`, `kartaLink(s)`

- [ ] Testovi: tjedan za `2027-01-01` je `2026-12-28..2027-01-03`; ožujak 2027. ima svaki dan jednom; preklapanje na rubnom danu je sukob; `do < od` daje grešku na `do`; prazan `do` postaje `od`; `telLink('+385 (0)91/234-567')` je `tel:+38591234567`; radnik smije `gotovo`, ne smije `uredi`
- [ ] Padaju → izrada → `npm test` prolazi → commit

## Zadatak 2: Pravila baze
**Files:** Create `firestore.rules`, `firebase.json`; Test `test/pravila-baze.test.mjs`

**Dokumenti:** `firma/vlasnik {email}`, `ljudi/{email} {ime,telefon,uloga,aktivan}`,
`poslovi/{id} {klijent,telefon,adresa,opis,od,do,ljudi[],status,gotovoTko,upit,nastao}`,
`upiti/{id} {ime,kontakt,opis,status:'novi'|'posao'|'odbijen',izvor:'stranica'|'rucno',nastao}`

- [ ] Testovi: neprijavljen ne čita ništa; prijavljen bez članstva ne čita ništa; nepotvrđen e-mail ne ulazi; radnik čita sve, mijenja samo status u gotovo i poništava samo svoju oznaku; voditelj uređuje poslove, ne ljude; vlasnik ne može ukloniti sebe; vlasništvo se preuzme samo jednom; `aktivan:false` gubi čitanje; javni upit prolazi samo s točnim poljima i duljinama
- [ ] Padaju → pravila → `npm run test:baza` prolazi → commit

## Zadatak 3: Sučelje s oglednim podacima
**Files:** Create `index.html`, `css/app.css`, `js/dom.js`, `js/app.js`, `js/kalendar.js`, `js/poslovi.js`, `js/upiti.js`, `js/ljudi.js`, `js/spremiste-ogled.js`, `fonts/`; Test `test/ui.mjs`

**Produces (oblik spremišta):** `{ogled, naSesiju(cb), prijava, registracija, potvrdi, ponovnoPosalji, zaboravljena, odjava, postaniVlasnik(ime), slusaj(zbirka,cb,greska):stop, dodaj(zbirka,podaci):id, izmijeni(zbirka,id,dio), obrisi(zbirka,id), pretvori(upitId,posao)}`
Stanja sesije: `ucitavanje | odjavljen | potvrda | prvi | nema-pristupa | prijavljen`.

- [ ] Playwright: dodaj posao → vidi se u kalendaru; pretvori upit dvostrukim dodirom → jedan posao; sukob se ispiše; radnik nema gumbe za uređivanje; `<img onerror>` je tekst; bez vodoravnog pomicanja na 360/390/768/1360
- [ ] Izrada → test prolazi → pregled snimki → commit

## Zadatak 4: Firebase spremište i prijava
**Files:** Create `js/spremiste-baza.js`, `js/postavke.js`, `vendor/firebase.js`, `test/baza-ui.mjs`; Modify `js/app.js`

- [ ] Playwright + emulator: vlasnik se registrira, potvrdi e-mail i preuzme firmu; doda radnika; radnik se registrira i vidi posao; vlasnik ga ukloni i radnik odmah vidi „Nemate pristup”
- [ ] Izrada → test prolazi → commit

## Zadatak 5: Instalacija i upiti sa stranice
**Files:** Create `manifest.webmanifest`, `sw.js`, `icons/`, `UPUTE.md`; Modify `projects/pituro/index.html` (obrazac)

- [ ] Aplikacija se otvara bez interneta nakon prvog posjeta; obrazac bez postavki radi kao dosad, s postavkama šalje upit u bazu, a pri grešci nudi e-mail
- [ ] Commit, push, ogledna verzija na poveznicu
