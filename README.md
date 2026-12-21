# Democratix online

Online verzia spoločenskej hry Democratix (3–5 hráčov, real-time, lobby s kódom hry).

## Stav
- `src/engine/` – herný engine (čisté funkcie, deterministické RNG, testy).
  - `orientations.ts` – orientácie, farby, spektrá na pláne 5×5, cieľové karty.
  - `cards.ts` – definície kariet a ich efektov (**zatiaľ zástupné karty**).
  - `engine.ts` – príprava, kampaň, voľby, koalícia, vládne obdobie (výbory, brífing, grémium, hlasovanie), časovače.
  - `view.ts` – pohľad pre hráča (skryté karty v ruke, lícom dolu položené opozičné karty, hlasy).
  - `bot.ts` – náhodný bot (testy, základ pre AI hráčov).
- Plán: Next.js na Verceli + Supabase (Postgres + Realtime).

## Predpoklady (treba potvrdiť)
- Stredové políčko plánu patrí do spektra každej strany (inak by spektrum nemalo 15 políčok).
- Navrhovateľ koalície musí byť jej členom.
- Nečinnosť v kampani (60 s) = odhodenie náhodnej karty.
- Konštruktívna kritika boduje, ak všetci ostatní hráči, ktorí zahrali opozičnú aktivitu, hrali tiež kritiku.
- Odstránený poslanec (kritika) sa vracia majiteľovi.
- Nehlasovanie = Nie.

## Vývoj
```
npm install
npm test
npm run typecheck
```
