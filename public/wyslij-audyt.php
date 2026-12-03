<?php
/**
 * Odbiera zgłoszenie z formularza na /audyt/ i wysyła je mailem na adres firmowy. Nic nie zapisuje na serwerze
 * poza krótkim licznikiem zgłoszeń z jednego adresu IP (plik tymczasowy, wygasa po godzinie, bez treści zgłoszeń).
 * Reguły walidacji powtarzają `src/lib/formularz-audytu.ts`; przy zmianie limitu zmień oba miejsca.
 * Testy: `testy/jednostkowe/wyslij-audyt-php.test.ts` (uruchamiają funkcje przez `testy/php/harness.php`).
 */
declare(strict_types=1);

const AUDYT_DO = 'office@robert-debicki.pl';       // adres odbiorcy zgłoszeń: zmień tylko tutaj
const AUDYT_OD = 'office@robert-debicki.pl';        // nadawca: istniejąca skrzynka na własnej domenie (SPF); nieistniejący adres nadawcy był gubiony (03.12)
const AUDYT_ORIGIN = 'https://robert-debicki.pl';
const AUDYT_MAX_BAJTOW = 20000;
const AUDYT_MIN_SEKUND = 3;                         // człowiek nie wypełni czterech kroków szybciej
const AUDYT_LIMIT = 5;                              // zgłoszeń z jednego IP na godzinę
const AUDYT_LIMIT_GLOBALNY = 60;                    // wszystkich zgłoszeń na godzinę (ochrona skrzynki i limitu wysyłki hostingu)
const AUDYT_OKNO = 3600;
const AUDYT_ZETON_WAZNY = 2 * 3600;                 // tyle sekund formularz może leżeć otwarty z jednym żetonem
const AUDYT_TRUDNOSC = 15;                          // liczba zerowych bitów w zadaniu: ułamek sekundy dla człowieka, koszt dla masowej wysyłki
const AUDYT_MAX_LINKOW = 5;
const AUDYT_ZNAKI_ADRESU = '[^\\s@<>,;"()]';        // bez białych znaków i znaków, które w nagłówku maila mogłyby dopisać drugi adres

const AUDYT_RODZAJE = ['procesy' => 'Audyt procesów', 'strona' => 'Audyt strony', 'oba' => 'Audyt procesów i strony'];
const AUDYT_WIELKOSCI = ['1-3', '4-10', '11-50', '51 i więcej'];
const AUDYT_LIMITY = ['problem' => 2000, 'cel' => 1000, 'www' => 200, 'branza' => 120, 'narzedzia' => 300, 'imie' => 80, 'email' => 120, 'telefon' => 30];

function audyt_tekst(array $d, string $k): string
{
    $v = $d[$k] ?? '';
    return is_string($v) ? trim($v) : '';
}

/** @return string[] pola z błędem */
function audyt_bledy(array $d): array
{
    $b = [];
    $typ = audyt_tekst($d, 'typ');
    if (!isset(AUDYT_RODZAJE[$typ])) $b[] = 'typ';
    $procesy = $typ === 'procesy' || $typ === 'oba';
    $strona = $typ === 'strona' || $typ === 'oba';
    foreach (AUDYT_LIMITY as $k => $max) {
        if (mb_strlen(audyt_tekst($d, $k)) > $max) $b[] = $k;
    }
    if ($procesy && mb_strlen(audyt_tekst($d, 'problem')) < 10) $b[] = 'problem';
    if ($strona) {
        $www = audyt_tekst($d, 'www');
        $sch = strtolower((string) parse_url($www, PHP_URL_SCHEME));
        $host = (string) parse_url($www, PHP_URL_HOST);
        if (($sch !== 'http' && $sch !== 'https') || $host === '' || preg_match('/[\x00-\x20\x7F]/', $www) === 1) $b[] = 'www';
    }
    if (audyt_tekst($d, 'branza') === '') $b[] = 'branza';
    if (!in_array(audyt_tekst($d, 'wielkosc'), AUDYT_WIELKOSCI, true)) $b[] = 'wielkosc';
    if (audyt_tekst($d, 'imie') === '') $b[] = 'imie';
    $email = audyt_tekst($d, 'email');
    $z = AUDYT_ZNAKI_ADRESU;
    if (preg_match("/^{$z}+@{$z}+\\.{$z}{2,}$/Du", $email) !== 1) $b[] = 'email';
    $tel = audyt_tekst($d, 'telefon');
    if ($tel !== '' && preg_match('/^\+?[0-9][0-9 -]{6,28}$/D', $tel) !== 1) $b[] = 'telefon';
    if (($d['zgoda'] ?? false) !== true) $b[] = 'zgoda';
    return array_values(array_unique($b));
}

/** Usuwa znaki sterujące (w tym CR i LF), żeby tekst nie mógł dopisać nagłówka maila. */
function audyt_jedna_linia(string $s): string
{
    return trim((string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $s));
}

/** Katalog musi być nasz i prywatny: chmod udaje się tylko właścicielowi, więc cudzy katalog we wspólnym /tmp odpada. */
function audyt_katalog_ok(string $katalog): bool
{
    if (!is_dir($katalog) && !@mkdir($katalog, 0700, true) && !is_dir($katalog)) return false;
    return !is_link($katalog) && @chmod($katalog, 0700) && is_writable($katalog);
}

/**
 * Losowy klucz zapisany raz w katalogu (do podpisu żetonów i solenia skrótów IP). Null, gdy nie da się go trwale zapisać:
 * klucz losowany przy każdym żądaniu po cichu odrzucałby wszystkich, więc wtedy zgłaszamy błąd serwera.
 */
function audyt_sol(string $katalog): ?string
{
    if (!audyt_katalog_ok($katalog)) return null;
    $plik = $katalog . '/sol.key';
    $s = @file_get_contents($plik);
    if (is_string($s) && strlen($s) >= 32) return $s;
    $f = @fopen($plik, 'c+'); // blokada: dwa pierwsze żądania naraz dostają ten sam klucz
    if ($f === false) return null;
    flock($f, LOCK_EX);
    $s = (string) stream_get_contents($f);
    if (strlen($s) < 32) {
        $s = bin2hex(random_bytes(32));
        ftruncate($f, 0);
        rewind($f);
        if (fwrite($f, $s) !== strlen($s)) $s = '';
    }
    flock($f, LOCK_UN);
    fclose($f);
    @chmod($plik, 0600);
    return $s === '' ? null : $s;
}

/** Usuwa liczniki, w których wszystkie wpisy są starsze niż okno (a więc zbędne i niepotrzebnie przechowujące skrót IP). */
function audyt_posprzataj(string $katalog, int $teraz): void
{
    $n = 0;
    foreach (glob($katalog . '/*.txt') ?: [] as $plik) {
        if (++$n > 300) break;
        $czasy = array_map('intval', explode("\n", (string) @file_get_contents($plik)));
        if (!$czasy || max($czasy) <= $teraz - AUDYT_OKNO) @unlink($plik);
    }
}

/** Licznik zgłoszeń w oknie godziny. Zwraca true, gdy limit jest przekroczony. Gdy katalogu nie da się utworzyć, nie blokuje (dostępność ważniejsza). */
function audyt_licznik(string $katalog, string $klucz, int $limit, int $teraz): bool
{
    $plik = $katalog . '/' . $klucz . '.txt';
    $f = @fopen($plik, 'c+');
    if ($f === false) return false;
    flock($f, LOCK_EX);
    $stare = array_filter(array_map('intval', explode("\n", (string) stream_get_contents($f))), fn (int $t) => $t > $teraz - AUDYT_OKNO);
    $przekroczony = count($stare) >= $limit;
    if (!$przekroczony) $stare[] = $teraz;
    ftruncate($f, 0);
    rewind($f);
    fwrite($f, implode("\n", $stare));
    flock($f, LOCK_UN);
    fclose($f);
    return $przekroczony;
}

function audyt_limit_przekroczony(string $katalog, string $ip, int $teraz): bool
{
    $sol = audyt_sol($katalog);
    if ($sol === null) return false;
    audyt_posprzataj($katalog, $teraz);
    $klucz = hash_hmac('sha256', $ip, $sol);
    return audyt_licznik($katalog, $klucz, AUDYT_LIMIT, $teraz) || audyt_licznik($katalog, 'globalny', AUDYT_LIMIT_GLOBALNY, $teraz);
}

/**
 * Żeton formularza: czas wydania, losowy numer i podpis kluczem serwera. Czas wypełniania liczymy więc po stronie serwera
 * (przeglądarka nie może go sfałszować), a numer pozwala odrzucić drugie użycie.
 * @return array{zeton:string,trudnosc:int}|null null, gdy serwer nie może przechować klucza
 */
function audyt_wydaj_zeton(string $katalog, int $teraz): ?array
{
    $sol = audyt_sol($katalog);
    if ($sol === null) return null;
    $dane = $teraz . '.' . bin2hex(random_bytes(16));
    return ['zeton' => $dane . '.' . hash_hmac('sha256', 'zeton:' . $dane, $sol), 'trudnosc' => AUDYT_TRUDNOSC];
}

/** @return array{0:int,1:string}|null czas wydania i numer żetonu, gdy podpis i rozwiązanie zadania są poprawne */
function audyt_sprawdz_zeton(string $zeton, $praca, string $katalog): ?array
{
    if (preg_match('/^(\d{1,12})\.([0-9a-f]{32})\.([0-9a-f]{64})$/D', $zeton, $m) !== 1 || !is_int($praca) || $praca < 0) return null;
    $sol = audyt_sol($katalog);
    if ($sol === null || !hash_equals(hash_hmac('sha256', 'zeton:' . $m[1] . '.' . $m[2], $sol), $m[3])) return null;
    $pierwsze = unpack('N', hash('sha256', $zeton . ':' . $praca, true))[1];
    if (($pierwsze >> (32 - AUDYT_TRUDNOSC)) !== 0) return null;
    return [(int) $m[1], $m[2]];
}

/** Zapisuje numer żetonu jako zużyty (bez danych zgłoszenia). False, gdy był już użyty albo nie da się zapisać. Usuwa stare wpisy. */
function audyt_zuzyj_zeton(string $katalog, string $numer): bool
{
    $dir = $katalog . '/zetony';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) return false;
    $n = 0;
    foreach (glob($dir . '/*') ?: [] as $stary) {
        if (++$n > 300) break;
        // Czas pliku, nie jego treść: świeżo tworzony plik bywa przez chwilę pusty.
        if ((int) @filemtime($stary) < time() - AUDYT_ZETON_WAZNY - 60) @unlink($stary);
    }
    $f = @fopen($dir . '/' . $numer, 'x');
    if ($f === false) return false;
    fclose($f);
    return true;
}

/** Typowe cechy spamu: znaczniki linków i skryptów, bardzo dużo linków, link zamiast imienia. Zwykłe „<” w opisie jest w porządku. */
function audyt_spam(array $d): bool
{
    $opisy = implode("\n", [audyt_tekst($d, 'problem'), audyt_tekst($d, 'cel'), audyt_tekst($d, 'narzedzia'), audyt_tekst($d, 'branza')]);
    if (preg_match('~<a[\s>]|</a>|<script|\[url[=\]]|\[/url\]~i', $opisy . "\n" . audyt_tekst($d, 'imie')) === 1) return true;
    if (preg_match_all('~(?:https?://(?:www\.)?|www\.)~i', $opisy) > AUDYT_MAX_LINKOW) return true;
    return preg_match('~(https?://|www\.)~i', audyt_tekst($d, 'imie')) === 1;
}

/**
 * @param callable(string,string,string,string):bool $wyslij  do, temat (już zakodowany), treść, nagłówki
 * @return array{0:int,1:array<string,mixed>} status HTTP i odpowiedź JSON
 */
function audyt_obsluz(string $body, array $serwer, string $ip, callable $wyslij, string $katalog, int $teraz): array
{
    // `kod` pozwala przeglądarce pokazać komunikat w języku strony (pl albo en); `blad` to tekst po polsku.
    $blad = fn (int $s, string $t, string $kod): array => [$s, ['ok' => false, 'blad' => $t, 'kod' => $kod]];
    if (($serwer['REQUEST_METHOD'] ?? '') !== 'POST') return $blad(405, 'Metoda niedozwolona.', 'metoda');
    if (stripos((string) ($serwer['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) return $blad(415, 'Nieobsługiwany typ danych.', 'typ');
    $origin = (string) ($serwer['HTTP_ORIGIN'] ?? '');
    if ($origin === '' && !empty($serwer['HTTP_REFERER'])) {
        $r = parse_url((string) $serwer['HTTP_REFERER']);
        $origin = isset($r['scheme'], $r['host']) ? $r['scheme'] . '://' . $r['host'] : '';
    }
    $dozwolone = [AUDYT_ORIGIN];
    if (($serwer['AUDYT_LOKALNIE'] ?? '') === '1') $dozwolone[] = (string) ($serwer['AUDYT_ORIGIN_LOKALNY'] ?? '');
    if (!in_array($origin, $dozwolone, true)) return $blad(403, 'Niedozwolone źródło żądania.', 'zrodlo');
    if (strlen($body) > AUDYT_MAX_BAJTOW) return $blad(413, 'Zgłoszenie jest za długie.', 'rozmiar');
    $d = json_decode($body, true);
    if (!is_array($d)) return $blad(400, 'Nieprawidłowe dane.', 'dane');

    // Boty: pole-pułapka i zbyt szybkie wysłanie. Odpowiadamy sukcesem, żeby nie podpowiadać obejścia.
    if (audyt_tekst($d, 'pole_kontrolne') !== '') return [200, ['ok' => true]]; // pole-pułapka: udajemy sukces
    if (audyt_sol($katalog) === null) {
        error_log('audyt: nie mozna zapisac klucza w ' . $katalog);
        return $blad(503, 'Formularz chwilowo nie działa. Napisz do mnie mailem.', 'serwer');
    }
    $zeton = audyt_sprawdz_zeton(audyt_tekst($d, 'zeton'), $d['praca'] ?? null, $katalog);
    if ($zeton === null) return $blad(400, 'Odśwież stronę i spróbuj ponownie.', 'zeton');
    [$wydany, $numer] = $zeton;
    $wiek = $teraz - $wydany;
    if ($wiek < 0 || $wiek > AUDYT_ZETON_WAZNY) return $blad(400, 'Odśwież stronę i spróbuj ponownie.', 'zeton');
    if ($wiek < AUDYT_MIN_SEKUND) return $blad(429, 'Za szybko. Odczekaj chwilę i wyślij ponownie.', 'za-szybko');

    $bledy = audyt_bledy($d);
    if ($bledy) return [400, ['ok' => false, 'blad' => 'Sprawdź pola formularza.', 'kod' => 'pola', 'pola' => $bledy]];
    if (audyt_spam($d)) return $blad(400, 'Usuń linki i znaczniki z formularza i spróbuj ponownie.', 'tresc');
    if (!audyt_zuzyj_zeton($katalog, $numer)) return $blad(400, 'Odśwież stronę i spróbuj ponownie.', 'zeton');
    if (audyt_limit_przekroczony($katalog, $ip, $teraz)) return $blad(429, 'Za dużo zgłoszeń. Spróbuj za godzinę albo napisz mailem.', 'limit');

    $typ = audyt_tekst($d, 'typ');
    $en = audyt_tekst($d, 'jezyk') === 'en'; // wersja językowa strony, z której przyszło zgłoszenie
    $imie = audyt_jedna_linia(audyt_tekst($d, 'imie'));
    $email = audyt_tekst($d, 'email');
    $linie = [
        'Rodzaj audytu: ' . AUDYT_RODZAJE[$typ],
        'Język strony: ' . ($en ? 'EN' : 'PL'),
        'Imię: ' . $imie,
        'E-mail: ' . $email,
        'Telefon: ' . (audyt_tekst($d, 'telefon') ?: '(brak)'),
        'Firma: ' . audyt_jedna_linia(audyt_tekst($d, 'branza')) . ', osób: ' . audyt_tekst($d, 'wielkosc'),
        'Narzędzia: ' . (audyt_jedna_linia(audyt_tekst($d, 'narzedzia')) ?: '(brak)'),
        'Adres strony: ' . (audyt_jedna_linia(audyt_tekst($d, 'www')) ?: '(brak)'),
        '',
        'Problem:',
        audyt_tekst($d, 'problem') ?: '(brak)',
        '',
        'Co by się zmieniło, gdyby problem zniknął:',
        audyt_tekst($d, 'cel') ?: '(brak)',
        '',
        'Zgoda na kontakt: tak (formularz na robert-debicki.pl, ' . gmdate('Y-m-d H:i', $teraz) . ' UTC)',
    ];
    $temat = '=?UTF-8?B?' . base64_encode('Audyt: ' . AUDYT_RODZAJE[$typ] . ', ' . $imie . ($en ? ' [EN]' : '')) . '?=';
    $naglowki = implode("\r\n", [
        'From: ' . AUDYT_OD,
        'Reply-To: ' . $email,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    if (!$wyslij(AUDYT_DO, $temat, implode("\n", $linie), $naglowki)) return $blad(502, 'Nie udało się wysłać zgłoszenia. Napisz do mnie mailem.', 'wysylka');
    return [200, ['ok' => true]];
}

function audyt_uruchom(): void
{
    ini_set('display_errors', '0'); // ostrzeżenie PHP przed JSON-em zepsułoby odpowiedź i ujawniło ścieżki
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    $katalog = sys_get_temp_dir() . '/audyt-limit';
    // GET wydaje żeton formularza (nie zawiera danych odwiedzającego).
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
        $z = audyt_wydaj_zeton($katalog, time());
        if ($z === null) {
            error_log('audyt: nie mozna zapisac klucza w ' . $katalog);
            http_response_code(503);
            echo json_encode(['ok' => false, 'kod' => 'serwer']);
            return;
        }
        echo json_encode(['ok' => true] + $z);
        return;
    }
    $plikTestowy = getenv('AUDYT_PLIK_TESTOWY') ?: '';
    $wyslij = static function (string $do, string $temat, string $tresc, string $naglowki) use ($plikTestowy): bool {
        if ($plikTestowy !== '') {
            return file_put_contents($plikTestowy, "DO: $do\nTEMAT: $temat\n$naglowki\n\n$tresc\n---\n", FILE_APPEND) !== false;
        }
        return mail($do, $temat, $tresc, $naglowki, '-f' . AUDYT_OD);
    };
    $serwer = $_SERVER;
    if ($plikTestowy !== '') { // tryb lokalny: pozwala na Origin lokalnego serwera
        $serwer['AUDYT_LOKALNIE'] = '1';
        $serwer['AUDYT_ORIGIN_LOKALNY'] = getenv('AUDYT_ORIGIN_LOKALNY') ?: '';
    }
    [$status, $odp] = audyt_obsluz((string) file_get_contents('php://input', false, null, 0, AUDYT_MAX_BAJTOW + 1), $serwer, (string) ($_SERVER['REMOTE_ADDR'] ?? ''), $wyslij, $katalog, time());
    http_response_code($status);
    echo json_encode($odp, JSON_UNESCAPED_UNICODE);
}

if (PHP_SAPI !== 'cli') {
    audyt_uruchom();
}
