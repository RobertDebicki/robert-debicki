import { etykietyAudytu } from '../lib/audyt-etykiety';
import { rozwiazZadanie } from '../lib/zeton';
import { blednePola, zgloszenieZFormularza, type Bledy, type Zgloszenie } from '../lib/formularz-audytu';

const KROKI: (keyof Zgloszenie)[][] = [['typ'], ['problem', 'www', 'cel'], ['branza', 'wielkosc', 'narzedzia'], ['imie', 'email', 'telefon', 'zgoda']];
const ADRES = '/wyslij-audyt.php';

const f = document.getElementById('formularz-audytu') as HTMLFormElement | null;
if (f) {
  f.dataset.js = '';
  const jez = f.dataset.jezyk === 'en' ? 'en' : 'pl';
  const E = etykietyAudytu(jez);
  const kroki = [...f.querySelectorAll<HTMLElement>('.krok')];
  const postep = [...f.querySelectorAll<HTMLElement>('.prog i')];
  const licznik = document.getElementById('formularz-krok')!;
  const dalej = document.getElementById('formularz-dalej') as HTMLButtonElement;
  const wstecz = document.getElementById('formularz-wstecz') as HTMLButtonElement;
  const awaria = document.getElementById('formularz-awaria')!;
  let i = 0;

  const rodzaj = () => (f.querySelector<HTMLInputElement>('input[name=typ]:checked')?.value ?? 'procesy');

  function pokaz() {
    kroki.forEach((k, n) => k.classList.toggle('akt', n === i));
    postep.forEach((p, n) => p.classList.toggle('on', n <= i));
    licznik.textContent = E.formularz.krokZ(i + 1);
    wstecz.style.visibility = i ? 'visible' : 'hidden';
    dalej.textContent = i === 3 ? dalej.dataset.wyslij! : dalej.dataset.dalej!;
    f!.querySelectorAll<HTMLElement>('[data-dla]').forEach((p) => {
      p.style.display = p.dataset.dla!.split(' ').includes(rodzaj()) ? '' : 'none';
    });
  }

  function pokazBledy(b: Bledy, tylko: (keyof Zgloszenie)[]): HTMLElement | null {
    let pierwszy: HTMLElement | null = null;
    for (const pole of KROKI.flat()) {
      const el = f!.querySelector<HTMLElement>(`[name=${pole}]`);
      const opis = document.getElementById(`blad-${pole}`);
      const msg = tylko.includes(pole) ? b[pole] : undefined;
      if (opis && tylko.includes(pole)) opis.textContent = msg ?? '';
      if (el && tylko.includes(pole)) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg && !pierwszy && el) pierwszy = el;
    }
    return pierwszy;
  }

  /** Błędy z całej walidacji, ale tylko dla pól widocznych w danym kroku. */
  function sprawdzKrok(n: number): boolean {
    const z = zgloszenieZFormularza(new FormData(f!));
    const b = blednePola(z, jez);
    const pola = KROKI[n].filter((p) => !(p === 'www' && rodzaj() === 'procesy') && !(p === 'problem' && rodzaj() === 'strona'));
    const pierwszy = pokazBledy(b, pola);
    if (pierwszy) pierwszy.focus();
    return !pola.some((p) => b[p]);
  }

  // Żeton pobieramy, gdy ktoś zaczyna wypełniać formularz, i rozwiązujemy zadanie w tle.
  type Zeton = { zeton: string; praca: number; od: number };
  let przygotowanie: Promise<Zeton> | null = null;
  function przygotuj(): Promise<Zeton> {
    przygotowanie ??= (async () => {
      const odp = await fetch(ADRES, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
      const od = Date.now();
      const z = (await odp.json()) as { zeton?: string; trudnosc?: number };
      if (!z.zeton || !z.trudnosc) throw new Error('brak żetonu');
      return { zeton: z.zeton, praca: await rozwiazZadanie(z.zeton, z.trudnosc), od };
    })();
    przygotowanie.catch(() => { przygotowanie = null; });
    return przygotowanie;
  }

  async function wyslij(ponowienie = false) {
    const z = zgloszenieZFormularza(new FormData(f!));
    // Pola ukryte dla wybranego rodzaju audytu nie jadą na serwer (zostałyby po zmianie wyboru w kroku 1).
    if (z.typ === 'procesy') z.www = '';
    if (z.typ === 'strona') z.problem = '';
    dalej.disabled = true;
    dalej.textContent = dalej.dataset.wysylanie!;
    awaria.textContent = '';
    try {
      const { zeton, praca, od } = await przygotuj();
      // Serwer odrzuca żeton młodszy niż 3 s (liczone w pełnych sekundach), więc w razie potrzeby czekamy.
      await new Promise((r) => setTimeout(r, Math.max(0, 4000 - (Date.now() - od))));
      const dane = { ...z, jezyk: jez, pole_kontrolne: String(new FormData(f!).get('pole_kontrolne') ?? ''), zeton, praca };
      const odp = await fetch(ADRES, { signal: AbortSignal.timeout(30_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) });
      const json = (await odp.json().catch(() => ({}))) as { ok?: boolean; kod?: string; pola?: string[] };
      if (odp.ok && json.ok) {
        kroki.forEach((k) => k.classList.remove('akt'));
        document.getElementById('formularz-nawig')!.style.display = 'none';
        const ok = document.getElementById('formularz-ok')!;
        ok.classList.add('akt');
        ok.focus();
        // Zdarzenie dla analityki; zgoda.ts przekaże je do dataLayer tylko po zgodzie na analitykę.
        document.dispatchEvent(new CustomEvent('zdarzenie-analityki', { detail: 'wyslano_formularz_audytu' }));
        return;
      }
      // Błąd w polach nie zużywa żetonu; w pozostałych przypadkach następna próba bierze nowy.
      if (json.kod !== 'pola' && json.kod !== 'tresc') przygotowanie = null;
      if (json.kod === 'zeton' && !ponowienie) return await wyslij(true);
      if (json.pola?.length) {
        const krok = KROKI.findIndex((k) => k.some((p) => json.pola!.includes(p)));
        if (krok >= 0) { i = krok; pokaz(); sprawdzKrok(krok); }
        // Błąd z serwera, którego przeglądarka nie wykryła: komunikat przy samym polu, żeby było wiadomo, co poprawić.
        for (const pole of json.pola) {
          const opis = document.getElementById(`blad-${pole}`);
          if (opis && !opis.textContent) opis.textContent = E.formularz.poleSerwer;
        }
        // Błąd pola, które nie ma miejsca na komunikat (np. rodzaj audytu): ogólny komunikat zamiast ciszy.
        if (!json.pola.some((p) => document.getElementById(`blad-${p}`))) awaria.textContent = f!.dataset.awaria!;
        return;
      }
      awaria.textContent = json.kod === 'tresc' ? E.formularz.spam : json.kod === 'za-szybko' ? E.formularz.zaSzybko : json.kod === 'limit' ? E.formularz.limit : f!.dataset.awaria!;
    } catch {
      awaria.textContent = f!.dataset.awaria!;
    } finally {
      dalej.disabled = false;
      dalej.textContent = i === 3 ? dalej.dataset.wyslij! : dalej.dataset.dalej!;
    }
  }

  dalej.addEventListener('click', () => {
    if (!sprawdzKrok(i)) return;
    if (i === 3) { void wyslij(); return; }
    i++;
    pokaz();
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    kroki[i].querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  });
  wstecz.addEventListener('click', () => { if (i) { i--; pokaz(); } });
  f.querySelectorAll<HTMLInputElement>('input[name=typ]').forEach((r) => r.addEventListener('change', pokaz));
  f.querySelectorAll<HTMLButtonElement>('.chip').forEach((c) => c.addEventListener('click', () => {
    const a = f.querySelector<HTMLTextAreaElement>('#problem')!;
    a.value += (a.value ? '\n' : '') + c.textContent + '.';
    a.focus();
  }));
  // Poprawienie pola od razu gasi jego błąd, żeby nie wisiał do kliknięcia „Dalej”.
  const czysc = (e: Event) => {
    const el = e.target as HTMLInputElement;
    if (!el.name) return;
    const opis = document.getElementById(`blad-${el.name}`);
    if (opis) opis.textContent = '';
    el.setAttribute('aria-invalid', 'false');
  };
  f.addEventListener('input', czysc);
  f.addEventListener('focusin', () => void przygotuj().catch(() => {}), { once: true });
  f.addEventListener('change', czysc);
  f.addEventListener('submit', (e) => e.preventDefault());
  pokaz();
}
