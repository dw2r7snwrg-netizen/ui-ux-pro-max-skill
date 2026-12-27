# Pituro: reklama za Instagram

`pituro-reklama.mp4`: okomiti video 1080 × 1920, 30 sličica u sekundi, 40 sekundi, s glasom, titlovima, zvukovima i glazbom.
`naslovnica.jpg`: slika za naslovnicu objave.

## Tijek

| Vrijeme | Prizor | Glas |
|---|---|---|
| 0:00 | Ispucan zid, zatim cijela soba | Pukotine na zidu? Ovako ga obnavljamo, od početka do kraja. |
| 0:05 | Namještaj izlazi, folija i zaštitna traka | Prvo sklonimo namještaj i zaštitimo pod. |
| 0:08 | Lopatica puni pukotine | Zatim očistimo i zapunimo pukotine. |
| 0:11 | Glet i brušenje | Cijeli zid gletamo i brusimo, dok ne bude potpuno ravan. |
| 0:17 | Temelj | Temeljni premaz veže podlogu, pa se boja jednako upije. |
| 0:21 | Dva sloja žute | Slijede dva sloja boje. |
| 0:25 | Zid mijenja boje | Nijansu birate vi. |
| 0:28 | Čišćenje i povratak namještaja | Na kraju očistimo prostor i s vama pregledamo svaki detalj. |
| 0:32 | Završna kartica | Pituro. Ljepota prostora je preciznost izvedbe. Pošaljite nam poruku i dogovorite procjenu. |

## Objava

Glas je umjetan (AI). Pri objavi na Instagramu uključite oznaku za AI sadržaj.

## Izvori

- Zidovi, pod, biljka, svjetiljka i vaza: [Poly Haven](https://polyhaven.com) i paket `fitout-assets`, CC0.
- Soba, kauč, stol, slike i alati: vlastiti 3D modeli, Blender (Cycles).
- Glas: Google Gemini 3.8 Flash TTS, glas Umbriel, hrvatski (umjetan glas). Prva rečenica i slogan usporeni su za 10 %, a zadnja rečenica snimljena je naknadno (Flash Lite TTS, isti glas).
- Glazba i zvukovi: sintetizirani u `izvor/zvuk.py`, bez tuđih snimki.
- Slova: Barlow i Archivo, SIL Open Font License.

`izvor/` sadrži skripte kojima je video izrađen: `soba.py` i `alati.py` (3D slike), `glas_google.py` (ključ čita iz varijable `GK`), `kraj.py` (zadnja rečenica), `prvi.py` (usporavanje), `tempo.py`, `rijeci.py` i `vremena.py` (mjerenje), `plan.py` (vremena), `natpisi.cjs`, `film.py` (sastavljanje), `zvuk.py`, `sve.sh`.
