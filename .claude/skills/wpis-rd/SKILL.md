---
name: wpis-rd
description: Pisze z Robertem tekst na robert-debicki.pl, czyli wpis na bloga, stronę usługi, kartę wdrożenia albo kartę projektu, według zasad SEO DNK (kontrola skryptem dnk.ts i słowa konkurencji z wyszukiwania), potem robi wersję EN, sprawdza build i commituje. Użyj po wpisaniu /wpis-rd albo gdy Robert prosi o nowy albo poprawiony tekst na swoją stronę. Nigdy nie pushuje i nie wdraża.
---

# /wpis-rd: tekst na robert-debicki.pl

Rozmawiasz z Robertem po polsku. Tekst piszesz jego głosem: pierwsza osoba („buduję”, „wdrażam”), do czytelnika na „Ty”.
Niczego nie publikujesz: commit tak, push i wdrożenie nigdy (zgoda Roberta w osobnej wiadomości, `AGENTS.md`).

## Twarde zasady (z `AGENTS.md`, wygrywają z każdą zasadą DNK)

- Tylko fakty, które podał Robert, albo z treści strony, które sam potwierdził (`src/content/`). Brakuje faktu: zapytaj.
  Bez zmyślonych metryk, cen i terminów. Liczba w opisie (wymóg DNK) też musi być prawdziwa.
- Klientów opisujesz branżą, nigdy nazwą. Bez liczby projektów w treści.
- Zakres treści: automatyzacja procesów, AI i kod. Po zapisie zawsze `npm run sprawdz:tresc` (lista zakazanych wzorców
  jest tylko w skrypcie, jako skróty).
- Bez długiego i krótkiego myślnika. Zwykły dywiz tylko w zakresach dat.
- Wezwanie na końcu: e-mail `office@robert-debicki.pl` (decyzja Roberta 16.11.2026), pogrubiony, bez linku.

## Co jest czym

| Rodzaj | Plik | Zasady |
|---|---|---|
| Wpis na bloga | `src/content/wpisy/<adres>/pl.md` | wszystkie zasady DNK i słowa konkurencji (`references/zasady.md`) |
| Strona usługi | `src/content/uslugi/<adres>/pl.md` | zasady DNK w tym, co pozwala szablon, i słowa konkurencji |
| Karta wdrożenia | `src/content/wdrozenia/<adres>/pl.md` | karta na stronie głównej: tylko twarde zasady, bez frazy i słów konkurencji |
| Karta projektu | `src/content/projekty/<adres>/pl.md` | jak wdrożenie |

Pola każdego rodzaju i przykładowe pliki: `references/formaty.md`. Referencji (cytatów klientów) i ustawień strony ten
skill nie pisze: cytat musi pochodzić od osoby, ze zgodą i skanem.

## Przebieg

### 1. Rodzaj i temat
Ustal rodzaj z tabeli wyżej i temat. Przy poprawce istniejącego tekstu przeczytaj jego `pl.md` i `en.md`.

### 2. Fakty
Pytaj według `references/wywiad.md`, najwyżej 3 pytania w wiadomości. Odpowiedzi zapisuj w rozmowie, nie w repo.

### 3. Fraza (wpis i usługa)
Fraza główna i 1 do 3 dodatkowych z `docs/seo/frazy-uslug.md` (źródło: podpowiedzi Google, bez wolumenów). Fraza, która
ma już swoją stronę, jest zajęta: nowy tekst do niej linkuje, frazy nie bierze (`grep -ri "<fraza>" src/content`).
Nowa fraza spoza listy: zaproponuj i zapytaj Roberta. Liczby szukań podajesz tylko ze źródłem.

### 4. Tekst
Pisz według `references/zasady.md` i formatu z `references/formaty.md`. Adres (nazwa folderu): słowa frazy bez polskich
znaków. Zdjęcia do wpisu dostarcza Robert (pliki do `src/assets/wpisy/`, nazwa małymi literami, bez polskich znaków);
ilustrację, która nie jest zrzutem z systemu klienta, podpisz jako przykład. Pokaż tekst Robertowi, poprawiaj do akceptacji.

### 5. Zapis i kontrola
Zapisz `pl.md`. Potem uruchom i pokaż wynik (tabeli kontroli nigdy nie piszesz z głowy):

```bash
npx tsx skrypty/dnk.ts src/content/<wpisy|uslugi>/<adres>/pl.md --fraza "<fraza>" --dodatkowe "<fraza 1>" "<fraza 2>"
npm run sprawdz:tresc
```

Każdy `BŁĄD` popraw. `UWAGA` przy usłudze to granice szablonu (bez zdjęć, bez pogrubienia, bez wezwania po FAQ): powiedz
o nich Robertowi jednym zdaniem.

### 6. Słowa konkurencji (wpis i usługa)
Robert nie używa już panelu analizatora DNK (decyzja 09.12.2026). Słowa i długość konkurencji, które dawał panel,
bierzesz z wyszukiwania:

1. `WebSearch` na frazę główną, z wyników 5 polskich stron z treścią na ten temat (bez katalogów firm i sklepów).
2. `python3 -I .claude/skills/wpis-rd/scripts/slowa_konkurencji.py <adres> …` wypisuje długość stron i słowa z co
   najmniej 3 stron.
3. Wybierz słowa tematyczne, prawdziwe dla Roberta, i wpleć je w tekst bez nowych faktów. Zakres: od 1 do średniej
   z wyniku. Długość: w środku zakresu stron, w granicach 700 do 1200 słów (wynik skryptu jest zawyżony resztkami menu).
4. Kontrola z tymi danymi, aż da 0 błędów:
   `npx tsx skrypty/dnk.ts <pl.md> --fraza "…" --dodatkowe "…" --slowa słowo=od-do … --dlugosc od-do`

Robertowi pokaż: adresy stron, wybrane słowa i wynik kontroli. Powiedz wprost, że to przybliżenie panelu, nie jego dane.

### 7. Wersja angielska
Uruchom skill `/tlumacz-strone` dla tej pozycji. Fraza EN pochodzi z fraz angielskich (`docs/seo/frazy-uslug.md`,
sekcje „Frazy EN”), nie z tłumaczenia frazy PL (`AGENTS.md`). Kart wdrożeń i projektów to też dotyczy.

### 8. Sprawdzenie i commit
```bash
npm run sprawdz:tlumaczenia && npm test && npm run build
```
Pokaż wynik. Dopisz wpis do `CHANGELOG.md` (✅ Zrobione / 🚧 Nie zrobione / 🎯 Następny krok, z wynikiem kontroli)
i zrób commit na nowej gałęzi. Push, PR i `npm run wdroz` tylko na wyraźną prośbę Roberta w danej wiadomości.
