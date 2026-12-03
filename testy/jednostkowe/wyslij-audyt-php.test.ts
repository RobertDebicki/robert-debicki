import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const TERAZ = 1_800_000_000; // sekundy
const dobre = () => ({
  jezyk: 'pl',
  typ: 'procesy',
  problem: 'Co tydzień przepisujemy zamówienia z maili do arkusza.',
  www: '',
  cel: 'Odzyskać czas.',
  branza: 'Produkcja mebli',
  wielkosc: '4-10',
  narzedzia: 'Excel',
  imie: 'Anna',
  email: 'anna@firma.pl',
  telefon: '',
  zgoda: true,
  pole_kontrolne: '',
});
const SERWER = { REQUEST_METHOD: 'POST', CONTENT_TYPE: 'application/json', HTTP_ORIGIN: 'https://robert-debicki.pl' };

let katalog = '';
beforeEach(() => { katalog = mkdtempSync(join(tmpdir(), 'audyt-test-')); });
afterEach(() => rmSync(katalog, { recursive: true, force: true }));

function php(we: Record<string, unknown>) {
  const w = spawnSync('php', ['testy/php/harness.php'], { input: JSON.stringify(we), encoding: 'utf8' });
  if (w.status !== 0) throw new Error(`php: ${w.stderr || w.stdout}`);
  return JSON.parse(w.stdout);
}

/** Liczba n, dla której SHA-256 z „żeton:n” zaczyna się od wymaganej liczby zer bitowych. */
function rozwiaz(zeton: string, bity: number): number {
  for (let n = 0; ; n++) {
    const h = createHash('sha256').update(`${zeton}:${n}`).digest();
    if (h.readUInt32BE(0) >>> (32 - bity) === 0) return n;
  }
}

/** Świeży żeton wydany `wiek` sekund przed TERAZ wraz z rozwiązaniem zadania. */
function zeton(wiek = 60) {
  const z = php({ akcja: 'zeton', katalog, teraz: TERAZ - wiek }) as { zeton: string; trudnosc: number };
  return { zeton: z.zeton, praca: rozwiaz(z.zeton, z.trudnosc) };
}

function uruchom(przeslij: Record<string, unknown>, nad: Record<string, unknown> = {}) {
  const we = { body: JSON.stringify({ ...('zeton' in przeslij ? {} : zeton()), ...przeslij }), serwer: SERWER, ip: '203.0.113.5', teraz: TERAZ, katalog, ...nad };
  const w = spawnSync('php', ['testy/php/harness.php'], { input: JSON.stringify(we), encoding: 'utf8' });
  if (w.status !== 0) throw new Error(`php: ${w.stderr || w.stdout}`);
  return JSON.parse(w.stdout) as { status: number; odp: { ok: boolean; blad?: string; kod?: string }; wyslane: { do: string; temat: string; tresc: string; naglowki: string }[] };
}

describe('wyslij-audyt.php', () => {
  it('poprawne zgłoszenie wysyła jeden mail na adres firmowy z Reply-To klienta', () => {
    const r = uruchom(dobre());
    expect(r.status).toBe(200);
    expect(r.odp.ok).toBe(true);
    expect(r.wyslane).toHaveLength(1);
    const m = r.wyslane[0];
    expect(m.do).toBe('office@robert-debicki.pl');
    expect(m.naglowki).toContain('Reply-To: anna@firma.pl');
    expect(m.naglowki).toContain('From: office@robert-debicki.pl');
    expect(m.tresc).toContain('Co tydzień przepisujemy zamówienia');
    expect(m.temat).toContain('=?UTF-8?B?');
  });
  it('pole-pułapka: odpowiada sukcesem, ale nic nie wysyła', () => {
    const r = uruchom({ ...dobre(), pole_kontrolne: 'http://spam.pl' });
    expect(r.status).toBe(200);
    expect(r.wyslane).toHaveLength(0);
  });
  it('żeton młodszy niż 3 sekundy: 429, bez maila', () => {
    const r = uruchom({ ...dobre(), ...zeton(1) });
    expect(r.status).toBe(429);
    expect(r.odp.kod).toBe('za-szybko');
    expect(r.wyslane).toHaveLength(0);
  });
  it('brak żetonu, żeton podrobiony, przeterminowany albo z przyszłości: 400 z kodem „zeton”', () => {
    const dobry = zeton();
    for (const z of [
      { zeton: '', praca: 0 },
      { zeton: `${TERAZ - 60}.${randomUUID().replaceAll('-', '')}.${'0'.repeat(64)}`, praca: 0 },
      { zeton: dobry.zeton.replace(/.$/, (c) => (c === '0' ? '1' : '0')), praca: dobry.praca },
      zeton(3 * 3600),
      zeton(-600),
    ]) {
      const r = uruchom({ ...dobre(), ...z });
      expect(r.status).toBe(400);
      expect(r.odp.kod).toBe('zeton');
      expect(r.wyslane).toHaveLength(0);
    }
  });
  it('złe rozwiązanie zadania: 400', () => {
    const z = zeton();
    let zle = 0;
    while (createHash('sha256').update(`${z.zeton}:${zle}`).digest().readUInt32BE(0) >>> 17 === 0) zle++;
    expect(uruchom({ ...dobre(), zeton: z.zeton, praca: zle }).odp.kod).toBe('zeton');
    expect(uruchom({ ...dobre(), zeton: z.zeton, praca: 'x' }).odp.kod).toBe('zeton');
  });
  it('żetonu nie da się użyć drugi raz, a błąd w polach go nie zużywa', () => {
    const z = zeton();
    expect(uruchom({ ...dobre(), ...z, zgoda: false }).odp.kod).toBe('pola');
    expect(uruchom({ ...dobre(), ...z }).status).toBe(200);
    const drugi = uruchom({ ...dobre(), ...z });
    expect(drugi.odp.kod).toBe('zeton');
    expect(drugi.wyslane).toHaveLength(0);
  });
  it('treść spamowa (znaczniki linków, więcej niż 5 linków, link w imieniu) jest odrzucana', () => {
    const linki = 'http://a.pl http://b.pl http://c.pl http://d.pl http://e.pl http://f.pl';
    for (const zle of [{ problem: linki }, { problem: 'Zobacz <a href=x>to</a> koniecznie' }, { cel: '[url=http://x.pl]tu[/url]' }, { narzedzia: '<script>x</script>' }, { imie: 'http://spam.pl' }]) {
      const r = uruchom({ ...dobre(), ...zle });
      expect(r.odp.kod).toBe('tresc');
      expect(r.wyslane).toHaveLength(0);
    }
  });
  it('prawdziwe opisy przechodzą: adres z poczty, znaki mniejszości, kilka sklepów, link w branży', () => {
    const dobreOpisy = [
      { problem: 'Dostajemy maile od Jan Kowalski <jan@firma.pl> i przepisujemy je.' },
      { problem: 'To zajmuje < godziny, potem dane idą Excel -> CRM.' },
      { problem: 'Zamówienia <b2b i detal> prowadzimy osobno, pola <imie> i <nazwisko>.' },
      { problem: 'Mamy trzy sklepy: www.a.pl, www.b.pl i www.c.pl, a w arkuszu [URL produktu].' },
      { branza: 'Sklep www.meble.pl' },
    ];
    for (const [i, o] of dobreOpisy.entries()) expect(uruchom({ ...dobre(), ...o }, { ip: `10.1.0.${i}` }).status).toBe(200);
  });
  it('powtórki zużytego żetonu nie wliczają się do limitów', () => {
    const z = zeton();
    expect(uruchom({ ...dobre(), ...z }).status).toBe(200);
    for (let i = 0; i < 8; i++) expect(uruchom({ ...dobre(), ...z }).odp.kod).toBe('zeton');
    for (let i = 0; i < 4; i++) expect(uruchom(dobre()).status).toBe(200);
  });
  it('gdy katalogu na klucz nie da się użyć, skrypt zgłasza błąd serwera zamiast udawać zły żeton', () => {
    const z = zeton();
    const plik = join(katalog, 'zajete');
    writeFileSync(plik, 'x');
    const r = uruchom({ ...dobre(), ...z }, { katalog: plik });
    expect(r.status).toBe(503);
    expect(r.odp.kod).toBe('serwer');
    expect(php({ akcja: 'zeton', katalog: plik, teraz: TERAZ })).toBeNull();
  });
  it('wstrzyknięcie nagłówków przez imię i e-mail nie trafia do nagłówków', () => {
    const r1 = uruchom({ ...dobre(), imie: 'Anna\r\nBcc: ofiara@x.pl' });
    expect(r1.status).toBe(200);
    expect(r1.wyslane[0].naglowki).not.toContain('Bcc');
    expect(r1.wyslane[0].temat).not.toMatch(/[\r\n]/);
    const r2 = uruchom({ ...dobre(), email: 'a@b.pl\r\nBcc: ofiara@x.pl' });
    expect(r2.status).toBe(400);
    expect(r2.wyslane).toHaveLength(0);
  });
  it('odrzuca brak zgody, zły typ, zbyt długie pola i brak opisu problemu', () => {
    expect(uruchom({ ...dobre(), zgoda: false }).status).toBe(400);
    expect(uruchom({ ...dobre(), typ: 'x' }).status).toBe(400);
    expect(uruchom({ ...dobre(), problem: 'a'.repeat(2001) }).status).toBe(400);
    expect(uruchom({ ...dobre(), problem: '' }).status).toBe(400);
  });
  it('typ strona wymaga adresu http(s)', () => {
    const s = { ...dobre(), typ: 'strona', problem: '' };
    expect(uruchom({ ...s, www: 'javascript:alert(1)' }).status).toBe(400);
    expect(uruchom({ ...s, www: 'https://firma.pl' }).status).toBe(200);
  });
  it('akceptuje tylko POST, JSON i własny Origin', () => {
    expect(uruchom(dobre(), { serwer: { ...SERWER, REQUEST_METHOD: 'PUT' } }).status).toBe(405);
    expect(uruchom(dobre(), { serwer: { ...SERWER, CONTENT_TYPE: 'text/plain' } }).status).toBe(415);
    expect(uruchom(dobre(), { serwer: { ...SERWER, HTTP_ORIGIN: 'https://zly.pl' } }).status).toBe(403);
    expect(uruchom(dobre(), { serwer: { REQUEST_METHOD: 'POST', CONTENT_TYPE: 'application/json' } }).status).toBe(403);
    expect(uruchom(dobre(), { serwer: { REQUEST_METHOD: 'POST', CONTENT_TYPE: 'application/json', HTTP_REFERER: 'https://robert-debicki.pl/audyt/' } }).status).toBe(200);
  });
  it('limit: szósty wniosek z jednego IP w godzinę dostaje 429, inny IP przechodzi', () => {
    for (let i = 0; i < 5; i++) expect(uruchom(dobre()).status).toBe(200);
    const nad = uruchom(dobre());
    expect(nad.status).toBe(429);
    expect(nad.odp.kod).toBe('limit');
    expect(uruchom(dobre(), { ip: '198.51.100.9' }).status).toBe(200);
    expect(uruchom(dobre(), { teraz: TERAZ + 3700 }).status).toBe(200);
  });
  it('limit globalny: 61. zgłoszenie w godzinę z różnych adresów IP dostaje 429', () => {
    for (let i = 0; i < 60; i++) expect(uruchom(dobre(), { ip: `10.0.${Math.floor(i / 250)}.${i % 250}` }).status).toBe(200);
    expect(uruchom(dobre(), { ip: '10.9.9.9' }).status).toBe(429);
  });
  it('licznik: skrót IP jest solony (nie ma pliku ze zwykłym SHA-256 adresu), a stare liczniki są sprzątane', () => {
    writeFileSync(join(katalog, 'stary.txt'), String(TERAZ - 7200));
    expect(uruchom(dobre()).status).toBe(200);
    expect(existsSync(join(katalog, 'stary.txt'))).toBe(false);
    expect(existsSync(join(katalog, `${createHash('sha256').update('203.0.113.5').digest('hex')}.txt`))).toBe(false);
    expect(readdirSync(katalog).sort()).toEqual(expect.arrayContaining(['globalny.txt', 'sol.key']));
  });
  it('adresy z polskimi znakami są przyjmowane, ale adres z przecinkiem, cudzysłowem albo nawiasem kątowym nie', () => {
    expect(uruchom({ ...dobre(), email: 'zażółć@domena.pl' }).status).toBe(200);
    for (const zly of ['a,b@x.pl', '"a"@x.pl', 'a@x.pl>', 'a@x.pl;b@y.pl']) expect(uruchom({ ...dobre(), email: zly }).status).toBe(400);
    expect(uruchom({ ...dobre(), typ: 'strona', problem: '', www: 'https://żółć.pl' }).status).toBe(200);
  });
  it('język strony: EN dopisuje znacznik do tematu i treści, brak albo nieznany język oznacza PL', () => {
    const temat = (m: { temat: string }) => Buffer.from(m.temat.replace('=?UTF-8?B?', '').replace('?=', ''), 'base64').toString('utf8');
    const en = uruchom({ ...dobre(), jezyk: 'en' }).wyslane[0];
    expect(temat(en)).toMatch(/\[EN\]$/);
    expect(en.tresc).toContain('Język strony: EN');
    for (const j of ['pl', 'xx', undefined]) {
      const m = uruchom({ ...dobre(), jezyk: j }).wyslane[0];
      expect(temat(m)).not.toMatch(/\[EN\]/);
      expect(m.tresc).toContain('Język strony: PL');
    }
  });
  it('odpowiedzi błędów mają kod do tłumaczenia po stronie przeglądarki', () => {
    expect(uruchom(dobre(), { serwer: { ...SERWER, REQUEST_METHOD: 'PUT' } }).odp.kod).toBe('metoda');
    expect(uruchom(dobre(), { serwer: { ...SERWER, HTTP_ORIGIN: 'https://zly.pl' } }).odp.kod).toBe('zrodlo');
    expect(uruchom(dobre(), { wysylka_zawodzi: true }).odp.kod).toBe('wysylka');
    expect(uruchom({ ...dobre(), zgoda: false }).odp.kod).toBe('pola');
  });
  it('gdy mail() zawodzi, odpowiada 502 z komunikatem', () => {
    const r = uruchom(dobre(), { wysylka_zawodzi: true });
    expect(r.status).toBe(502);
    expect(r.odp.ok).toBe(false);
  });
  it('zbyt duże ciało i niepoprawny JSON: 413 i 400', () => {
    expect(uruchom({ ...dobre(), problem: 'a'.repeat(30000) }).status).toBe(413);
    const w = spawnSync('php', ['testy/php/harness.php'], { input: JSON.stringify({ body: '{zle', serwer: SERWER, ip: '1.1.1.1', teraz: TERAZ, katalog }), encoding: 'utf8' });
    expect(JSON.parse(w.stdout).status).toBe(400);
  });
});
