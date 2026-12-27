# Pituro: aplikacija za organizaciju radova

Status: odobreno u razgovoru 27. 12. 2026.

## Zašto
Upiti, dogovori i raspored ljudi sada nemaju zajedničko mjesto. Obrazac na stranici samo otvara
posjetiteljev e-mail i ništa ne sprema. Firma treba jedno mjesto na kojem svi vide tko radi gdje i kada.

## Ciljevi
- Upiti stižu s obrasca na stranici ili se upisuju ručno; jednim dodirom upit postaje posao.
- Posao: klijent, telefon, adresa, opis, datumi od/do, ljudi, status (dogovoreno, u tijeku, gotovo).
  Dodir na telefon zove, dodir na adresu otvara kartu.
- Kalendar: tjedan i mjesec, s poslovima i ljudima; zauzeta osoba ne može se dodati na drugi posao tih dana.
- Ljudi: dodaju se e-mailom i sami postave lozinku. Uklonjena osoba odmah gubi pristup, a stari poslovi ostaju.
- Radi na mobitelu i računalu, dodaje se na početni zaslon. **Nitko ne treba Claude račun ni App Store.**

## Nije cilj
Cijene, računi, radni sati, obavijesti na mobitel, više firmi u jednoj aplikaciji.

## Ne smije se dogoditi
- Podatke klijenata vidi netko izvan firme.
- Radnik slučajno obriše ili pomakne posao.
- Ogledni podaci izgledaju kao pravi.

## Pristupi
1. **Zasebna web-aplikacija + Firebase (odabrano).** Vlastita prijava, besplatan paket, podaci uživo na svim uređajima.
   Vlasnik mora otvoriti Firebase račun.
2. Stranica na Claude poveznici: najbrže, ali svaki radnik treba Claude račun. Odbijeno na zahtjev vlasnika.
3. Aplikacija u App Storeu: godišnja naknada i odobravanje, bez koristi za malu firmu.

## Uloge (vlasnik je odobrio da poslove mijenjaju samo on i ovlaštene osobe)
| | Vlasnik | Voditelj | Radnik |
|---|---|---|---|
| Vidi upite, sve poslove i raspored | da | da | ne, vidi samo svoje poslove |
| Bira prikaz (tjedan ili mjesec) i gleda kao radnik | da | ne | ne |
| Dodaje i mijenja upite i poslove | da | da | ne |
| Označava posao gotovim | da | da | da (može poništiti svoju oznaku) |
| Dodaje i uklanja ljude, mijenja uloge | da | ne | ne |

## Odluke izvođača (nije ih tražio vlasnik, može ih promijeniti)
- Ljudima upravlja samo vlasnik, da ga voditelj ne može izbaciti.
- Prva osoba s potvrđenim e-mailom koja se prijavi u praznu bazu postaje vlasnik.
- Uklanjanje je oznaka `aktivan: false`, pa ime ostaje na starim poslovima i osoba se može vratiti.
- Pristup provjerava baza (sigurnosna pravila), a ne samo sučelje.
- Podaci se čuvaju i na uređaju radi slabog signala; brišu se pri odjavi i uklanjanju.
- Bez okvira i bez koraka izgradnje: obični moduli, a Firebase SDK je u projektu, ne s CDN-a.
- Dok nema Firebase postavki, aplikacija radi s jasno označenim oglednim podacima.
- Izgled: bijela, žuta i crna, Barlow + Source Sans 3, kao na stranici.

## Izmjene po dogovoru s vlasnikom (28. 12. 2026.)
- Žuto zaglavlje, crni glavni gumbi. Boja u kalendaru je osoba, a ne status.
- Kalendar i poslovi su jedan pogled, Raspored. Popis svih poslova otvara se povećalom.
- Radnik ima samo svoj popis (danas, sutra, kasnije). Isto ograničenje čuva baza.
- Status slijedi iz datuma; ručno se označava samo „gotovo”. Gotov posao oslobađa ljude.
- Zauzetost provjerava obrazac. Ako dvoje ljudi u istom trenutku spremi istu osobu, raspored to označi crveno.
