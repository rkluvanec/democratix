import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Ochrana súkromia · Democratix',
  description: 'Aké údaje Democratix ukladá a ako ich zmazať',
};

/** Public contact of the operator; the line is left out while it is empty. */
const CONTACT = '';

export default function PrivacyPage() {
  return (
    <main className="lobby col ranking">
      <div className="lobby-top">
        <h1>Ochrana súkromia</h1>
        <Link className="button" href="/">
          Hlavná stránka
        </Link>
      </div>
      <div className="panel fill-panel">
        <div className="scroll privacy">
          <p>Democratix je online verzia spoločenskej hry. Hrať sa dá aj bez účtu. Účet treba iba na hodnotené hry a rebríček.</p>
          <h3>Čo ukladáme</h3>
          <ul>
            <li>
              <strong>Účet:</strong> e-mail a heslo, uložené iba ako odtlačok, z ktorého sa nedá prečítať. Pri prihlásení cez Google, Facebook alebo Apple namiesto hesla údaje, ktoré nám
              služba pošle: e-mail, meno a adresu profilovej fotky. Meno ani fotku nikde nezobrazujeme.
            </li>
            <li>
              <strong>Verejný profil:</strong> prezývka, ELO, počet hodnotených hier a výhier. Vidia ho všetci v rebríčku.
            </li>
            <li>
              <strong>Hry:</strong> mená zadané v hre, ťahy a správy v chate. Vidí ich každý, kto pozná kód hry.
            </li>
            <li>
              <strong>Ochrana pred zneužitím:</strong> počet požiadaviek z IP adresy. Samotnú adresu do databázy neukladáme, iba jej odtlačok.
            </li>
          </ul>
          <h3>Komu údaje posielame</h3>
          <p>
            Údaje sú v databáze Supabase vo Frankfurte a stránka beží na Verceli. V hrách s botmi posielame priebeh hry a chat vrátane mien v hre
            spoločnosti OpenAI, ktorej model za botov hrá a píše. E-mail jej neposielame. Údaje nepredávame a nepoužívame na reklamu.
          </p>
          <h3>V tvojom prehliadači</h3>
          <p>Ukladáme iba to, čo treba na hranie: prihlásenie a tvoje miesto v rozohraných hrách. Žiadne sledovanie ani reklamné cookies.</p>
          <h3 id="zmazanie">Ako údaje zmazať</h3>
          <p>
            Prihlás sa, klikni na svoju prezývku a zvoľ <strong>Zmazať účet</strong>. Hneď sa natrvalo zmaže e-mail, prezývka aj ELO. V odohraných
            hodnotených hrách ostane iba výsledok bez mena.
          </p>
          {CONTACT && (
            <p>
              Kontakt: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
