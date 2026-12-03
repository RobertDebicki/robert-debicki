import { describe, expect, it } from 'vitest';
import { RODZAJE, WIELKOSCI, blednePola, zgloszenieZFormularza, type Zgloszenie } from '../../src/lib/formularz-audytu';

const dobre = (): Zgloszenie => ({
  typ: 'procesy',
  problem: 'Co tydzień przepisujemy zamówienia z maili do arkusza.',
  www: '',
  cel: '',
  branza: 'Produkcja mebli',
  wielkosc: '4-10',
  narzedzia: 'Excel, Gmail',
  imie: 'Anna',
  email: 'anna@firma.pl',
  telefon: '',
  zgoda: true,
});

describe('blednePola', () => {
  it('poprawne zgłoszenie nie ma błędów', () => {
    expect(blednePola(dobre())).toEqual({});
  });
  it('procesy wymagają opisu problemu, adres strony nie jest wtedy potrzebny', () => {
    expect(blednePola({ ...dobre(), problem: '' })).toHaveProperty('problem');
    expect(blednePola({ ...dobre(), problem: 'za krótko' })).toHaveProperty('problem');
    expect(blednePola({ ...dobre(), www: '' })).toEqual({});
  });
  it('strona wymaga adresu http lub https i nie wymaga opisu problemu', () => {
    const s = { ...dobre(), typ: 'strona' as const, problem: '' };
    expect(blednePola({ ...s, www: '' })).toHaveProperty('www');
    expect(blednePola({ ...s, www: 'javascript:alert(1)' })).toHaveProperty('www');
    expect(blednePola({ ...s, www: 'ftp://x.pl' })).toHaveProperty('www');
    expect(blednePola({ ...s, www: 'https://firma.pl' })).toEqual({});
  });
  it('oba wymagają opisu i adresu', () => {
    const o = { ...dobre(), typ: 'oba' as const };
    expect(Object.keys(blednePola(o)).sort()).toEqual(['www']);
    expect(blednePola({ ...o, www: 'https://firma.pl', problem: '' })).toHaveProperty('problem');
  });
  it('wymaga imienia, poprawnego e-maila i zgody', () => {
    expect(blednePola({ ...dobre(), imie: ' ' })).toHaveProperty('imie');
    for (const zly of ['', 'anna', 'anna@', 'a b@firma.pl', 'anna@firma', 'a@b.pl\nBcc: x@y.pl', 'a,b@x.pl', '"a"@x.pl', 'a@x.pl>']) {
      expect(blednePola({ ...dobre(), email: zly })).toHaveProperty('email');
    }
    expect(blednePola({ ...dobre(), zgoda: false })).toHaveProperty('zgoda');
  });
  it('przyjmuje adresy z polskimi znakami (zgodnie z serwerem)', () => {
    expect(blednePola({ ...dobre(), email: 'zażółć@domena.pl' })).toEqual({});
    expect(blednePola({ ...dobre(), typ: 'strona', problem: '', www: 'https://żółć.pl' })).toEqual({});
  });
  it('telefon jest opcjonalny, ale gdy jest, musi być numerem', () => {
    expect(blednePola({ ...dobre(), telefon: '+48 600 100 200' })).toEqual({});
    expect(blednePola({ ...dobre(), telefon: 'abc' })).toHaveProperty('telefon');
  });
  it('pilnuje długości pól', () => {
    expect(blednePola({ ...dobre(), problem: 'a'.repeat(2001) })).toHaveProperty('problem');
    expect(blednePola({ ...dobre(), branza: 'a'.repeat(121) })).toHaveProperty('branza');
    expect(blednePola({ ...dobre(), imie: 'a'.repeat(81) })).toHaveProperty('imie');
  });
  it('odrzuca nieznany rodzaj audytu i nieznaną wielkość firmy', () => {
    expect(blednePola({ ...dobre(), typ: 'x' as never })).toHaveProperty('typ');
    expect(blednePola({ ...dobre(), wielkosc: 'x' as never })).toHaveProperty('wielkosc');
    expect(RODZAJE).toEqual(['procesy', 'strona', 'oba']);
    expect(WIELKOSCI).toContain('4-10');
  });
});

describe('blednePola po angielsku', () => {
  it('te same pola są błędne, a komunikaty po angielsku', () => {
    const b = blednePola({ ...dobre(), problem: '', email: 'x', zgoda: false, imie: '' }, 'en');
    expect(Object.keys(b).sort()).toEqual(Object.keys(blednePola({ ...dobre(), problem: '', email: 'x', zgoda: false, imie: '' })).sort());
    expect(b.problem).toMatch(/Describe the problem/);
    expect(b.email).toBe('Enter a valid email address.');
    expect(b.zgoda).toBe('Check the consent box.');
    expect(b.imie).toBe('Enter your first name.');
  });
  it('limit znaków i adres strony po angielsku', () => {
    expect(blednePola({ ...dobre(), branza: 'a'.repeat(121) }, 'en').branza).toBe('At most 120 characters.');
    expect(blednePola({ ...dobre(), typ: 'strona', problem: '', www: 'ftp://x.pl' }, 'en').www).toMatch(/https:\/\//);
  });
  it('żaden komunikat angielski nie zawiera polskich znaków', () => {
    const wszystkie = blednePola({ typ: 'x' as never, problem: 'a', www: 'x', cel: 'a'.repeat(2000), branza: '', wielkosc: 'x' as never, narzedzia: 'a'.repeat(400), imie: '', email: 'x', telefon: 'abc', zgoda: false }, 'en');
    for (const m of Object.values(wszystkie)) expect(m).not.toMatch(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
  });
});

describe('zgloszenieZFormularza', () => {
  it('składa zgłoszenie z pól formularza i przycina spacje', () => {
    const dane = new FormData();
    dane.set('typ', 'strona');
    dane.set('www', '  https://firma.pl ');
    dane.set('imie', ' Anna ');
    dane.set('email', ' anna@firma.pl ');
    dane.set('zgoda', 'on');
    const z = zgloszenieZFormularza(dane);
    expect(z.www).toBe('https://firma.pl');
    expect(z.imie).toBe('Anna');
    expect(z.email).toBe('anna@firma.pl');
    expect(z.zgoda).toBe(true);
    expect(z.problem).toBe('');
  });
  it('brak zaznaczonej zgody daje false', () => {
    expect(zgloszenieZFormularza(new FormData()).zgoda).toBe(false);
  });
});
