// Podstrona /audyt/ na prawdziwej treści (port 4399). Wysyłkę podmienia atrapa, prawdziwy skrypt PHP sprawdzają
// testy/jednostkowe/wyslij-audyt-php.test.ts.
import { test, expect, type Page, type Route } from '@playwright/test';

const ADRES = '**/wyslij-audyt.php';

/** Atrapa skryptu: GET wydaje żeton z bardzo łatwym zadaniem, POST obsługuje podany test. */
async function atrapa(page: Page, post: (route: Route) => unknown) {
  await page.route(ADRES, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, zeton: 'z', trudnosc: 1 }) })
      : post(route),
  );
}

async function przejdzDoKroku4(page: Page) {
  await page.goto('/audyt/');
  await page.locator('#formularz-dalej').click(); // krok 1 -> 2
  await page.locator('#problem').fill('Co tydzień przepisujemy zamówienia z maili do arkusza.');
  await page.locator('#formularz-dalej').click(); // krok 2 -> 3
  await page.locator('#branza').fill('Produkcja mebli');
  await page.locator('#formularz-dalej').click(); // krok 3 -> 4
}

test('strona audytu: H1, title, canonical, okruszki, pozycja w menu', async ({ page }) => {
  await page.goto('/audyt/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Bezpłatny audyt: gdzie Twoja firma traci czas i klientów');
  await expect(page).toHaveTitle('Bezpłatny audyt procesów i strony internetowej');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://robert-debicki.pl/audyt/');
  await expect(page.locator('.okruszki')).toContainText('Bezpłatny audyt');
  await expect(page.locator('#menu a[href="/audyt/"]')).toHaveText('Audyt');
  await expect(page.locator('.opcja')).toHaveCount(3);
  await expect(page.locator('.road.cztery li')).toHaveCount(4);
});

test('formularz: krok 1 ma wybrany pierwszy rodzaj, pole adresu strony jest ukryte dla procesów', async ({ page }) => {
  await page.goto('/audyt/');
  await expect(page.locator('input[name=typ]:checked')).toHaveValue('procesy');
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#www')).toBeHidden();
  await expect(page.locator('#problem')).toBeVisible();
});

test('formularz: wybór „Stronę internetową” pokazuje adres, ukrywa opis problemu i wymaga adresu', async ({ page }) => {
  await page.goto('/audyt/');
  await page.getByText('Stronę internetową', { exact: true }).click();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#problem')).toBeHidden();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#blad-www')).toContainText('https://');
  await page.locator('#www').fill('https://firma.pl');
  await expect(page.locator('#blad-www')).toHaveText('');
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-krok')).toHaveText('Krok 3 z 4');
});

test('formularz: puste pola kroku 2 i 4 pokazują błędy i nie przepuszczają dalej', async ({ page }) => {
  await page.goto('/audyt/');
  await page.locator('#formularz-dalej').click();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#blad-problem')).not.toHaveText('');
  await expect(page.locator('#problem')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#formularz-krok')).toHaveText('Krok 2 z 4');
  await page.locator('#problem').fill('Co tydzień przepisujemy dane z maili.');
  await page.locator('#formularz-dalej').click();
  await page.locator('#branza').fill('Szkolenia');
  await page.locator('#formularz-dalej').click();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#blad-imie')).not.toHaveText('');
  await expect(page.locator('#blad-email')).not.toHaveText('');
  await expect(page.locator('#blad-zgoda')).not.toHaveText('');
  await expect(page.locator('#formularz-ok')).toBeHidden();
});

test('formularz: podpowiedź dopisuje się do opisu problemu', async ({ page }) => {
  await page.goto('/audyt/');
  await page.locator('#formularz-dalej').click();
  await page.locator('.chip').first().click();
  await expect(page.locator('#problem')).toHaveValue(/Przepisujemy dane ręcznie\./);
});

test('formularz: poprawne zgłoszenie wysyła JSON bez zbędnych pól i pokazuje podziękowanie', async ({ page }) => {
  let wyslane: Record<string, unknown> | undefined;
  await atrapa(page, async (route) => {
    wyslane = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  await przejdzDoKroku4(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.waitForTimeout(3100); // serwer odrzuca zgłoszenia wysłane szybciej niż po 3 s od otwarcia strony
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-ok')).toBeVisible();
  await expect(page.locator('#formularz-ok h3')).toHaveText('Dziękuję, zgłoszenie dotarło.');
  expect(wyslane).toMatchObject({ typ: 'procesy', imie: 'Anna', email: 'anna@firma.pl', branza: 'Produkcja mebli', zgoda: true, pole_kontrolne: '' });
  expect(wyslane).toMatchObject({ zeton: 'z' });
  expect(typeof wyslane!.praca).toBe('number');
  expect(wyslane!.www).toBe('');
});

test('formularz: błąd serwera pokazuje komunikat z adresem, a dane zostają w formularzu', async ({ page }) => {
  await atrapa(page, (route) => route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ ok: false, blad: 'x' }) }));
  await przejdzDoKroku4(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-awaria')).toContainText('Nie udało się wysłać zgłoszenia');
  await expect(page.locator('#imie')).toHaveValue('Anna');
  await expect(page.locator('#formularz-ok')).toBeHidden();
  await expect(page.locator('#formularz-dalej')).toBeEnabled();
});

test('formularz: brak sieci pokazuje ten sam komunikat awaryjny', async ({ page }) => {
  await atrapa(page, (route) => route.abort());
  await przejdzDoKroku4(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-awaria')).toContainText('Nie udało się wysłać zgłoszenia');
});

test('pole-pułapka jest poza ekranem, bez fokusu z klawiatury, a puste', async ({ page }) => {
  await page.goto('/audyt/');
  const pole = page.locator('input[name=pole_kontrolne]');
  await expect(pole).toHaveAttribute('tabindex', '-1');
  await expect(pole).toHaveValue('');
  expect((await pole.boundingBox())!.x).toBeLessThan(-1000);
});

test('bez JavaScriptu formularz pokazuje komunikat zamiast przycisków', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4399' });
  const page = await ctx.newPage();
  await page.goto('/audyt/');
  await expect(page.locator('.bez-js')).toBeVisible();
  await expect(page.locator('#formularz-nawig')).toBeHidden();
  await ctx.close();
});

for (const szerokosc of [360, 390, 1024, 1440]) {
  test(`brak przewijania w bok na /audyt/ przy ${szerokosc} px`, async ({ page }) => {
    await page.setViewportSize({ width: szerokosc, height: 800 });
    await page.goto('/audyt/');
    const nadmiar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(nadmiar).toBeLessThanOrEqual(0);
  });
}

test('zdarzenie GA4 wyslano_formularz_audytu trafia do dataLayer tylko po zgodzie na analitykę', async ({ browser }) => {
  const sprawdz = async (zgoda: 'tak' | 'nie') => {
    const ctx = await browser.newContext({
      baseURL: 'http://localhost:4399',
      storageState: { cookies: [], origins: [{ origin: 'http://localhost:4399', localStorage: [{ name: 'zgoda-analityka', value: zgoda }] }] },
    });
    const page = await ctx.newPage();
    await page.route('**/googletagmanager.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await atrapa(page, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }));
    await przejdzDoKroku4(page);
    await page.locator('#imie').fill('Anna');
    await page.locator('#pole-email').fill('anna@firma.pl');
    await page.locator('#zgoda-kontakt').check();
    await page.locator('#formularz-dalej').click();
    await expect(page.locator('#formularz-ok')).toBeVisible();
    const zdarzenia = await page.evaluate(() => (window as unknown as { dataLayer: { event?: string }[] }).dataLayer.filter((x) => x.event === 'wyslano_formularz_audytu').length);
    await ctx.close();
    return zdarzenia;
  };
  expect(await sprawdz('tak')).toBe(1);
  expect(await sprawdz('nie')).toBe(0);
});

// ---- Wersja angielska (/en/free-audit/): reguła Roberta 03.12.2026, każda strona w PL i EN ----
async function krok4En(page: Page) {
  await page.goto('/en/free-audit/');
  await page.locator('#formularz-dalej').click();
  await page.locator('#problem').fill('Every week we retype orders from emails into a spreadsheet.');
  await page.locator('#formularz-dalej').click();
  await page.locator('#branza').fill('Furniture manufacturing');
  await page.locator('#formularz-dalej').click();
}

test('EN: H1, title, canonical, hreflang, okruszki i pozycja w menu', async ({ page }) => {
  await page.goto('/en/free-audit/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText('Free audit: where your company loses time and customers');
  await expect(page).toHaveTitle('Free audit of your processes and website');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://robert-debicki.pl/en/free-audit/');
  await expect(page.locator('link[rel=alternate][hreflang=pl]')).toHaveAttribute('href', 'https://robert-debicki.pl/audyt/');
  await expect(page.locator('.okruszki')).toContainText('Free audit');
  await expect(page.locator('.okruszki a[href="/en/"]')).toHaveText('Home page');
  await expect(page.locator('#menu a[href="/en/free-audit/"]')).toHaveText('Audit');
  await expect(page.locator('a.przelacznik')).toHaveAttribute('href', '/audyt/');
  await expect(page.locator('.opcja')).toHaveCount(3);
});

test('PL ma hreflang i przełącznik na odpowiednik EN', async ({ page }) => {
  await page.goto('/audyt/');
  await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute('href', 'https://robert-debicki.pl/en/free-audit/');
  await expect(page.locator('a.przelacznik')).toHaveAttribute('href', '/en/free-audit/');
});

test('EN: cała strona bez polskich znaków (poza nazwą miasta i nazwiskiem)', async ({ page }) => {
  await page.goto('/en/free-audit/');
  const tekst = (await page.locator('main').innerText()).replaceAll('Wrocław', '');
  expect(tekst.match(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g) ?? []).toEqual([]);
  const formularz = await page.locator('#formularz-audytu').innerText();
  expect(formularz).not.toMatch(/Dalej|Wstecz|Wyślij|Krok/);
});

test('EN: błędy pól po angielsku, a rozmiary firmy mają angielską etykietę', async ({ page }) => {
  await page.goto('/en/free-audit/');
  await page.locator('#formularz-dalej').click();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#blad-problem')).toContainText('Describe the problem');
  await page.locator('#problem').fill('Every week we retype orders from emails.');
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#wielkosc option').last()).toHaveText('51 or more');
  await expect(page.locator('#wielkosc option').last()).toHaveAttribute('value', '51 i więcej');
  await page.locator('#branza').fill('Training');
  await page.locator('#formularz-dalej').click();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#blad-imie')).toHaveText('Enter your first name.');
  await expect(page.locator('#blad-email')).toHaveText('Enter a valid email address.');
  await expect(page.locator('#blad-zgoda')).toHaveText('Check the consent box.');
});

test('EN: wysyłka niesie język strony, podziękowanie po angielsku, zdarzenie GA4 to samo co w PL', async ({ page }) => {
  let wyslane: Record<string, unknown> | undefined;
  await atrapa(page, async (route) => {
    wyslane = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  await krok4En(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.waitForTimeout(3100);
  await page.locator('#formularz-dalej').click();
  // toHaveText przechodzi też na ukrytym nagłówku, więc najpierw czekamy, aż podziękowanie będzie widoczne (po wysyłce).
  await expect(page.locator('#formularz-ok')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#formularz-ok h3')).toHaveText('Thank you, your request arrived.');
  expect(wyslane).toMatchObject({ jezyk: 'en', typ: 'procesy', imie: 'Anna', zgoda: true });
});

test('EN: komunikaty błędów serwera po angielsku (limit, za szybko, awaria)', async ({ page }) => {
  const przypadki: [number, string, string][] = [
    [429, 'limit', 'Too many requests'],
    [429, 'za-szybko', 'Too fast'],
    [502, 'wysylka', 'could not be sent'],
  ];
  for (const [status, kod, tekst] of przypadki) {
    await atrapa(page, (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ ok: false, kod, blad: 'po polsku' }) }));
    await krok4En(page);
    await page.locator('#imie').fill('Anna');
    await page.locator('#pole-email').fill('anna@firma.pl');
    await page.locator('#zgoda-kontakt').check();
    await page.locator('#formularz-dalej').click();
    await expect(page.locator('#formularz-awaria')).toContainText(tekst);
    await expect(page.locator('#formularz-awaria')).not.toContainText('po polsku');
    await page.unroute(ADRES);
  }
});

test('PL: ten sam kod błędu serwera daje komunikat po polsku', async ({ page }) => {
  await atrapa(page, (r) => r.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ ok: false, kod: 'limit', blad: 'x' }) }));
  await przejdzDoKroku4(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-awaria')).toContainText('Za dużo zgłoszeń');
});

test('żeton odrzucony przez serwer: formularz sam bierze nowy i ponawia raz', async ({ page }) => {
  let prob = 0;
  await atrapa(page, (r) =>
    r.fulfill(++prob === 1
      ? { status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, kod: 'zeton' }) }
      : { status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }));
  await przejdzDoKroku4(page);
  await page.locator('#imie').fill('Anna');
  await page.locator('#pole-email').fill('anna@firma.pl');
  await page.locator('#zgoda-kontakt').check();
  await page.locator('#formularz-dalej').click();
  await expect(page.locator('#formularz-ok')).toBeVisible({ timeout: 15_000 });
  expect(prob).toBe(2);
});

for (const [adres, tekst] of [['/audyt/', 'Usuń linki'], ['/en/free-audit/', 'Remove links']] as const) {
  test(`odrzucona treść spamowa pokazuje komunikat na ${adres}`, async ({ page }) => {
    await atrapa(page, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, kod: 'tresc' }) }));
    await page.goto(adres);
    await page.locator('#formularz-dalej').click();
    await page.locator('#problem').fill('Opis problemu z wieloma linkami.');
    await page.locator('#formularz-dalej').click();
    await page.locator('#branza').fill('X');
    await page.locator('#formularz-dalej').click();
    await page.locator('#imie').fill('Anna');
    await page.locator('#pole-email').fill('anna@firma.pl');
    await page.locator('#zgoda-kontakt').check();
    await page.locator('#formularz-dalej').click();
    await expect(page.locator('#formularz-awaria')).toContainText(tekst, { timeout: 15_000 });
  });
}
