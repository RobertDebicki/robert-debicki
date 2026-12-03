# Plan: podstrona „Bezpłatny audyt” z formularzem

Projekt: `docs/superpowers/specs/2026-12-03-audyt-formularz-design.md`. Ryzyko: **wysokie** (dane osobowe, wysyłka do skrzynki, publiczna zmiana polityki prywatności). Wymagane: testy, `/code-review` (wysoki), `/security-review`.

- [ ] 1. Walidacja formularza (`src/lib/formularz-audytu.ts`) → verify: `testy/jednostkowe/formularz-audytu.test.ts` (najpierw czerwone, potem zielone)
- [ ] 2. Skrypt `public/wyslij-audyt.php` → verify: `testy/jednostkowe/wyslij-audyt-php.test.ts` (php CLI: poprawne zgłoszenie, pułapka, za szybko, nagłówki CRLF, brak zgody, zły Origin, limit IP, za długie pola)
- [ ] 3. Schemat `audyt` w ustawieniach, panel, treść `src/content/ustawienia/pl.md` → verify: `panel.test.ts`, `npm run build`
- [ ] 4. Strona `/audyt/`: komponenty, CSS, skrypt formularza → verify: build, Playwright (`testy/e2e/audyt.spec.ts`: kroki, walidacja, wysyłka z podmienionym `fetch`, bez JS komunikat awaryjny, dostępność axe)
- [ ] 5. Menu, link ze stron usług, polityka prywatności, `AGENTS.md` (wyjątek zakresu), `llms.txt` jeśli generuje listę stron → verify: `npm test`, `sprawdz:tresc`, `sprawdz:sekrety`
- [ ] 6. Test lokalny pełnej ścieżki: `php -S` + zbudowana strona + tryb testowy → plik z mailem
- [ ] 7. Przegląd: świeży agent `/code-review`, potem `/security-review`; poprawki
- [ ] 8. `CHANGELOG.md` (wpis na gałęzi, zgodny ze stanem), commity na `audyt-formularz`
- [ ] 9. (po zgodzie Roberta) wgranie na serwer, test `mail()` z prawdziwym zgłoszeniem, scalenie do `main`
