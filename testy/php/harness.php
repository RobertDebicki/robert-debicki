<?php
// Uruchamia funkcje z public/wyslij-audyt.php bez serwera i bez prawdziwej poczty. Wejście: JSON ze STDIN, wyjście: JSON.
require __DIR__ . '/../../public/wyslij-audyt.php';
$we = json_decode(stream_get_contents(STDIN), true);
$wyslane = [];
$wyslij = function (string $do, string $temat, string $tresc, string $naglowki) use (&$wyslane): bool {
    $wyslane[] = ['do' => $do, 'temat' => $temat, 'tresc' => $tresc, 'naglowki' => $naglowki];
    return true;
};
if (!empty($we['wysylka_zawodzi'])) {
    $wyslij = function () use (&$wyslane): bool { return false; };
}
$katalog = $we['katalog'];
if (($we['akcja'] ?? '') === 'zeton') {
    echo json_encode(audyt_wydaj_zeton($katalog, $we['teraz']));
    exit;
}
[$status, $odp] = audyt_obsluz($we['body'], $we['serwer'], $we['ip'], $wyslij, $katalog, $we['teraz']);
echo json_encode(['status' => $status, 'odp' => $odp, 'wyslane' => $wyslane], JSON_UNESCAPED_UNICODE);
