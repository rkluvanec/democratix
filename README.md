# Democratix online

Online verzia spoločenskej hry Democratix (3–5 hráčov, real-time, lobby s kódom hry).

## Stav
- `src/engine/` – herný engine (čisté funkcie, deterministické RNG, testy).
  - `orientations.ts` – orientácie, farby, spektrá na pláne 5×5, cieľové karty.
  - `cards.ts` – všetkých 80 kariet (10 balíčkov × 8) s textom a interným efektom.
  - `engine.ts` – príprava, kampaň, voľby, koalícia, vládne obdobie (výbory, brífing, grémium, hlasovanie), časovače.
  - `view.ts` – pohľad pre hráča (skryté karty v ruke, lícom dolu položené opozičné karty, hlasy).
  - `bot.ts` – náhodný bot (testy, základ pre AI hráčov).
- Plán: Next.js na Verceli + Supabase (Postgres + Realtime).

- `graphics/` – zdrojová grafika (PNG s orezovými značkami): `cards/<orientácia>/0-8.png` (0 = karta orientácie), `goals/<ekon>-<spol>.png`, `board/`, `ui/`, `misc/`.
- `public/` – optimalizované WebP pre web (orezané). Generuje sa z `graphics/`.

## Predpoklady (treba potvrdiť)
- „Ľubovoľný hráč“ na karte zahŕňa aj seba, „iný hráč“ nie.
- Farárov dohovor / Klimatický štrajk: odhodí sa náhodná karta z ruky cieľa (karty nevidíš).
- Patriotizmus / Diskusia s vedcami: ktorých voličov odstráni, si vyberá cieľový hráč.
- Olympijská medaila / Meme: zopakuje sa naposledy zahraná aktivita hráča; ak bola sama opakovaním, opakuje sa pôvodná aktivita.
- Obmedzenia (nemôže/iba sľub, neťahá) platia na najbližší ťah cieľa.
- Navrhovateľ koalície musí byť jej členom.
- Nečinnosť v kampani (60 s) = odhodenie náhodnej karty.
- Konštruktívna kritika boduje, ak všetci ostatní hráči, ktorí zahrali opozičnú aktivitu, hrali tiež kritiku.
- Odstránený poslanec (kritika) sa vracia majiteľovi.
- Nehlasovanie = Nie.

## Vývoj
```
npm install
npm run dev      # http://localhost:3000 (bez Supabase: hry v pamäti, klienti sa dopytujú každú sekundu)
npm test
npm run typecheck
```

## Nasadenie (Vercel + Supabase)
1. V Supabase vytvor projekt a spusti `supabase/migrations/001_init.sql` (SQL editor).
2. Vo Verceli importuj repozitár a nastav premenné prostredia z `.env.example`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Deploy. Bez Supabase na Verceli hra fungovať nebude (pamäť servera sa medzi požiadavkami nezdieľa).

## Architektúra
- Server je autoritatívny: celý stav hry je v tabuľke `games` (iba service role), klient dostáva len svoj pohľad (`viewFor`).
- Po každej zmene server zapíše `game_pings(code, version)`; klienti cez Supabase Realtime dostanú signál a stiahnu si nový pohľad.
- Časovače sú termíny v stave hry; po uplynutí ich server spracuje pri najbližšom čítaní (klient sa ozve hneď po termíne).
- Hráč je identifikovaný náhodným tokenom v `localStorage` (bez účtov).
