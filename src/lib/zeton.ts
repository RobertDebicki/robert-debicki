/**
 * Zadanie dla przeglądarki przed wysłaniem formularza (ochrona przed spambotami, bez usług zewnętrznych):
 * znaleźć n, dla którego SHA-256 z „żeton:n” zaczyna się od `trudnosc` zerowych bitów. Serwer sprawdza to samo w PHP.
 */
export async function rozwiazZadanie(zeton: string, trudnosc: number): Promise<number> {
  const koder = new TextEncoder();
  const paczka = 256;
  for (let od = 0; ; od += paczka) {
    const skroty = await Promise.all(Array.from({ length: paczka }, (_, i) => crypto.subtle.digest('SHA-256', koder.encode(`${zeton}:${od + i}`))));
    const i = skroty.findIndex((s) => new DataView(s).getUint32(0) >>> (32 - trudnosc) === 0);
    if (i >= 0) return od + i;
  }
}
