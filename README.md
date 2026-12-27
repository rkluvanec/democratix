# Democratix online

Online verzia spoločenskej hry Democratix (3–5 hráčov, real-time, lobby s kódom hry).

## Stav
- `src/engine/` – herný engine (čisté funkcie, deterministické RNG, testy).
  - `orientations.ts` – orientácie, farby, spektrá na pláne 5×5, cieľové karty.
  - `cards.ts` – všetkých 80 kariet (10 balíčkov × 8) s textom a interným efektom.
  - `engine.ts` – žrebovanie strán (všetci vidia, kto je kto, kým nie sú pripravení, max. 60 s), kampaň, voľby, koalícia, vládne obdobie (výbory, brífing, grémium, hlasovanie), časovače.
  - `view.ts` – pohľad pre hráča (skryté karty v ruke, lícom dolu položené opozičné karty, hlasy).
  - `bot.ts` – náhodný bot (testy).
  - `strategy.ts` – heuristický bot so štýlmi hry (Budovateľ, Expert, Ľahký…), kandidáti ťahov pre AI hráčov.
  - `describe.ts` – slovenský popis stavu a ťahov z pohľadu hráča (pre LLM).
- `src/tutorial/scenario.ts` – tutoriál (`/tutorial`): modelová hra proti 3 ľahkým botom iba v prehliadači, bez servera. Kroky, texty a povolené ťahy sú v jednom zozname `STEPS`; do volieb sa vysvetľuje iba kampaň, vláda a jej bodovanie až po nich; každý ťah súpera má vlastný krok s vysvetlením (`explain`), v posledných dvoch rokoch aj ťahy botov (`openTurn`, `watchTurn`, `passTurn`); obrazovka so sprievodcom je `src/client/Tutorial.tsx`.
- `src/server/translate.ts` – automatický preklad chatu (OpenAI): správa sa preloží raz do každého jazyka, ktorý niekto v miestnosti číta (`lobby.players[].lang`), a uloží sa k nej (`chat[].tr`). Boti píšu rovno vo všetkých týchto jazykoch. Prepínač v chate ukáže pôvodné správy.
- `src/server/bots.ts` – AI hráči: heuristika + voliteľne OpenAI (výber z kandidátov, chat, zápisník).
- `sim/` – simulátor turnajov botov (`npx esbuild sim/run.ts --bundle --platform=node --format=esm --outfile=/tmp/sim.mjs && node /tmp/sim.mjs mixed 500`).
- `src/i18n/` – jazyky (slovenčina, čeština, angličtina, nemčina). Kľúčom prekladu je slovenský text v kóde: `t('Si na ťahu')`, s hodnotami `t('{who} získava {n} {n|voliča|voličov}', { who, n })`; engine a server posielajú texty ako dáta (`msg(...)`) a prekladá ich až prehliadač. Preklady sú v `cs/`, `en/` a `de/` (karty, hra, tutoriál), texty na kartách vo `faces.<jazyk>.ts`; `titles.ts` skladá názov karty z riadkov nadpisu (`Olympia-|medaille` → Olympiamedaille). Jazyk hráča je v cookie `dx_lang`; jazyk miestnosti je jazyk zakladateľa (`lobby.lang`); v miestnosti s jedným jazykom odpovedia boti aj v cudzom jazyku, v ktorom im niekto napíše. Mená botov a súperov v tutoriáli sú v `people.ts`: náhodné krstné meno (v každom jazyku má svoju podobu) s náhodným priezviskom, ktoré je všade rovnaké (v slovenčine a češtine ženy s „ová“); dvojice známych ľudí sú vylúčené. Hra ukladá slovenské meno, každý ho vidí vo svojom jazyku (`rename`). `i18n.test.ts` stráži v každom jazyku, že nechýba ani neprebýva žiadny preklad.
- `src/client/Face.tsx` – texty na kartách: slovenčina ukazuje pôvodné obrázky, iný jazyk obrázok z `public/blank/` a na ňom text v štýle originálu (`Pic`). Nový jazyk = `LANGS` v `text.ts` (aj tvary množného čísla), slovník v `dict.ts`, `faces.<jazyk>.ts` a reč botov v `SPEAK` (`src/server/bots.ts`).
- Plán: Next.js na Verceli + Supabase (Postgres + Realtime).

- `graphics/` – zdrojová grafika (PNG s orezovými značkami): `cards/<orientácia>/0-8.png` (0 = karta orientácie), `goals/<ekon>-<spol>.png`, `board/`, `ui/`.
- `public/` – optimalizované WebP pre web (orezané). Generuje sa z `graphics/`.
- `graphics/blank/` a `public/blank/` – tie isté karty, cieľové karty, hlasovacie karty a plán bez textu (podklad pre texty v rôznych jazykoch). Gradienty panelov sú obnovené presne; kresba pod písmenami nadpisov je domaľovaná modelom LaMa, inak sa obrázky od originálov nelíšia. Čísla hodnoty sľubu ostali.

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
1. V Supabase vytvor projekt a spusti migrácie zo `supabase/migrations/` (SQL editor), v poradí.
2. Vo Verceli importuj repozitár a nastav premenné prostredia z `.env.example`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Deploy. Bez Supabase na Verceli hra fungovať nebude (pamäť servera sa medzi požiadavkami nezdieľa).

## AI hráči (boti)
- Zakladateľ v lobby pridá bota a zvolí úroveň: Ľahký, Stredný, Ťažký. Boti majú v mene „Bot“ a odznak BOT.
- Bot vždy vie odohrať legálny ťah heuristikou (`strategy.ts`). S `OPENAI_API_KEY` vyberá Stredný a Ťažký bot ťah z 5 kandidátov cez OpenAI Responses API, píše do chatu, vyjednáva a vedie si zápisník (pamäť v `dx_games.bots`). Ťažký smie blafovať a porušiť dohodu. Koaličnému partnerovi bot odhlasuje každý sľub, ktorý mu neberie body; Ťažký zvažuje zradu, len ak by ho partner sľubom predbehol. Ľahký len chatuje, keď ho niekto osloví.
- Dohody vo výboroch: odpoveď v chate a skutok prídu naraz (`deals` v `bots.ts`). Bot vyberá zo všetkého, čo ešte môže splniť (poslanec na cudzí sľub, aj z opozičnej aktivity; druhá opozičná aktivita), aj keď už dal Hotovo: vtedy Hotovo odvolá a dá ho znova, keď je dohoda hotová (majiteľ sľubu odpovedal). Hotovo odvolá aj vtedy, keď mu poslanca pošle človek, aby mohol splniť svoju časť dohody. Čo už nejde, nesmie sľúbiť.
- Ak OpenAI neodpovie včas (hlasovanie ~6 s, inak max. 25 s), odohrá sa ťah heuristiky.
- Boti bežia na serveri po každej požiadavke (`after()`), jedna inštancia naraz vďaka zámku `dx_games.bot_lock`.
- Chat je v každej roomke (aj v lobby), počas hlasovania je vypnutý.
- Premenné: `OPENAI_API_KEY`, voliteľne `OPENAI_MODEL` (predvolene gpt-6-luna), `OPENAI_MODEL_HARD` (predvolene rovnaký lacný model), `OPENAI_REASONING_EFFORT`, `DX_BOT_MAX_CALLS` (400 na hru), `DX_TRANSLATE_MAX` (300 prekladov chatu na miestnosť a deň), `DX_LLM_DAILY_CAP` (3000 volaní za deň spolu).
- Databáza: migrácia `supabase/migrations/002_bots_chat.sql`.

## Bezpečnosť
- Stránky majú CSP s nonce na každú požiadavku (`src/proxy.ts`), ostatné hlavičky (zákaz rámcov, nosniff, HSTS…) sú v `next.config.ts`.
- API prijíma iba JSON objekty do 16 KB s `content-type: application/json`; kód hry musí mať tvar `[A-HJ-NP-Z2-9]{5}`, inak 404 bez prístupu do databázy.
- Mená a chat: bez riadiacich a neviditeľných znakov (bidi, zero-width), meno max. 24 znakov, správa 300.
- Limity na adresu (HMAC IP, nie IP): založenie hry 20/h, pripojenie 30/10 min, neexistujúce kódy 60/10 min, lobby 120/10 min (`dx_hit` v migrácii `003_security.sql`). Ak funkcia chýba, limity sa vypnú (fail open) a server to zaloguje.
- Verejný kľúč Supabase nemá na `dx_games` žiadne práva a na `dx_game_pings` iba čítanie.

## Architektúra
- Server je autoritatívny: celý stav hry je v tabuľke `dx_games` (iba service role), klient dostáva len svoj pohľad (`viewFor`).
- Po každej zmene server zapíše `dx_game_pings(code, version)`; klienti cez Supabase Realtime dostanú signál a stiahnu si nový pohľad.
- Časovače sú termíny v stave hry; po uplynutí ich server spracuje pri najbližšom čítaní (klient sa ozve hneď po termíne).
- Hráč je identifikovaný náhodným tokenom v `localStorage` (bez účtov).
