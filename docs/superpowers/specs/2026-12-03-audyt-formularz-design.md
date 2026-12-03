# Podstrona „Bezpłatny audyt” z formularzem krokowym

Data: 03.12.2026. Gałąź: `audyt-formularz` (scalenie do `main` po zatwierdzeniu przez Roberta).

## Po co
Robert szuka klientów wśród małych firm. Podstrona ma pokazać firmie korzyść z bezpłatnego audytu i to, co dostanie po nim, a formularz zebrać opis problemu, zanim Robert zadzwoni. Źródło: rozmowa z Robertem 03.12.2026 i zatwierdzona makieta (`.superpowers/brainstorm/.../audyt-strona-v2.html`, kopia w `docs/makieta/audyt.html`).

## Zakres
- Strona `/audyt/` tylko po polsku (EN później; bez `en.md` strona w EN nie powstaje, jak podstrona rekrutera).
- Dwa rodzaje audytu: procesów (problem i trzy drogi: zmiana procesu, automatyzacja, agent AI) oraz strony internetowej (tylko to, co widać publicznie).
- Przykładowy wynik obu audytów, jasno oznaczony jako przykład poglądowy, bez liczb.
- Formularz w czterech krokach, wysyłany mailem na adres firmowy Roberta.
- Teksty edytowalne z panelu `/admin/` (blok `audyt` w ustawieniach).
- Link „Audyt” w menu (PL).

## Poza zakresem
- Wersja EN, baza zgłoszeń, panel zgłoszeń, zdarzenia GA4 formularza, zapisywanie danych na serwerze.

## Ograniczenia i anty-cele
- Wygląd z makiety i z istniejących arkuszy (`tokeny.css`, `sekcje.css`), bez nowych fontów i kolorów.
- Reguły treści z `AGENTS.md`: bez myślników długich i krótkich, bez nazw klientów, bez wymyślonych liczb. Wyjątek zakresu (decyzja Roberta 03.12): audyt stron internetowych jest w zakresie.
- Dane z formularza nie mogą trafić do osoby trzeciej ani zostać zapisane na serwerze. Adres docelowy nie jest sekretem (jest na stronie), ale nie wolno nigdzie zapisać treści zgłoszeń.
- Bez klucza ani hasła w repozytorium (repo jest publiczne).

## Podejścia do wysyłki
1. **Skrypt PHP na home.pl (wybrane).** Dane zostają u Roberta, bez nowego konta i bez klucza API. Minusy: wymaga PHP i `mail()` na hostingu (do sprawdzenia testem na serwerze), maile z hostingu mogą wpadać do spamu, ochrona przed spamem po naszej stronie.
2. Usługa zewnętrzna (Web3Forms, Formspree). Najprościej, ale dane odwiedzających trafiają do trzeciej firmy, więc zmiana polityki prywatności i ryzyko RODO. Odrzucone.
3. Cloudflare Worker z API poczty. Wymaga konta poczty (klucz), a produkcja stoi na home.pl. Odrzucone.

Wybrane 1. Mój wybór, Robert zaakceptował kierunek „najbardziej optymalne”; sposób wysyłki oceni po teście na serwerze.

## Projekt techniczny (wybory wykonawcy)
- `src/lib/formularz-audytu.ts`: czysta walidacja po stronie przeglądarki i testy. Serwer waliduje ponownie, niezależnie.
- `public/wyslij-audyt.php`: przyjmuje JSON, odrzuca puste pole-pułapkę (`firma_www`), zbyt szybkie wysłanie (<3 s), zbyt długie pola, adres e-mail z nowymi liniami, brak zgody, nagłówek `Origin` spoza `robert-debicki.pl`; limit 5 zgłoszeń z jednego adresu IP na godzinę (liczniki w plikach tymczasowych, bez treści zgłoszeń). Wysyła `mail()` z `From: office@robert-debicki.pl` (pierwotnie `formularz@`, ale taka skrzynka nie istnieje; mail z produkcji 03.12 nie dotarł), `Reply-To` na adres klienta. Adres docelowy w jednym miejscu (stała `AUDYT_DO`).
- Tryb testowy: zmienna środowiskowa `AUDYT_PLIK_TESTOWY` zamiast wysyłki zapisuje wiadomość do pliku (tylko lokalnie).
- Brak JavaScriptu lub błąd wysyłki: komunikat z adresem e-mail i telefonem z ustawień.
- Polityka prywatności: nowa sekcja o formularzu (administrator, cel, podstawa, brak zapisu na serwerze poza skrzynką pocztową, hosting jako podmiot przetwarzający, czas przechowywania w skrzynce).

## Zostaje do ustalenia z Robertem
- Adres odbiorcy: `office@robert-debicki.pl` (adres z ustawień strony; MX domeny wskazuje na własny serwer, odczyt `dig` 03.12). Czy poczta jest przekierowana do zewnętrznego dostawcy, nie wiadomo; jeśli tak, dopisać dostawcę do polityki.
- Czy `mail()` działa na pakiecie home.pl (test po wgraniu).
- Czas odpowiedzi „[X dni roboczych]” i „czas na wynik”: do wpisania w panelu.
