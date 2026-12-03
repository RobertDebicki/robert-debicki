/**
 * Napisy interfejsu podstrony /audyt/ i formularza (etykiety pól, przyciski, tytuły kroków), jak etykiety w `jezyki.ts`.
 * Teksty marketingowe strony są w ustawieniach (blok `audyt`) i edytuje się je w panelu.
 */
export const AUDYT_ETYKIETY = {
  sekcje: { rodzaje: 'Co mogę sprawdzić', wynik: 'Tak wygląda wynik', kroki: 'Jak to działa', formularz: 'Zamów audyt' },
  okruszek: 'Bezpłatny audyt',
  krok: 'Krok',
  przyklad: 'przykład',
  zapytanieKarta: 'Karta audytu',
  priorytety: { pilne: 'Pilne', wazne: 'Ważne', pozniej: 'Później' },
  formularz: {
    tytulPaska: 'Bezpłatny audyt',
    krokZ: (n: number) => `Krok ${n} z 4`,
    dalej: 'Dalej',
    wstecz: 'Wstecz',
    wyslij: 'Wyślij zgłoszenie',
    wysylanie: 'Wysyłanie',
    bezJs: 'Ten formularz wymaga JavaScriptu. Jeśli go nie masz, napisz do mnie na adres e-mail z sekcji Kontakt.',
    kroki: [
      { tytul: 'Co chcesz sprawdzić?', pod: 'Możesz wybrać jedną rzecz albo obie.' },
      { tytul: 'Opisz swoimi słowami, co Wam przeszkadza', pod: 'Co robicie ręcznie, co się powtarza, gdzie ucieka czas lub klienci? Dopytam na rozmowie.' },
      { tytul: 'Kilka słów o firmie', pod: 'Dzięki temu wiem, o co pytać, zanim zadzwonię.' },
      { tytul: 'Jak się z Tobą skontaktować?', pod: 'Odpiszę na podany adres e-mail.' },
    ],
    typy: [
      { wartosc: 'procesy', nazwa: 'Procesy i powtarzalną pracę', opis: 'Gdzie zespół robi ręcznie to, co można uprościć lub zautomatyzować.' },
      { wartosc: 'strona', nazwa: 'Stronę internetową', opis: 'Widoczność w Google, szybkość, treść, formularz, podstawowe zabezpieczenia.' },
      { wartosc: 'oba', nazwa: 'Jedno i drugie', opis: 'Dostaniesz dwie listy w jednym wyniku.' },
    ],
    pola: {
      problem: { etykieta: 'Problem', placeholder: 'Np. co tydzień przepisujemy dane z maili do arkusza i często coś się gubi.' },
      podpowiedzi: 'Podpowiedzi, kliknij, żeby dodać do opisu',
      www: { etykieta: 'Adres strony', podpowiedz: 'Sprawdzę tylko to, co widać publicznie.', placeholder: 'https://' },
      cel: { etykieta: 'Co by się zmieniło, gdyby problem zniknął?', placeholder: 'Np. odzyskamy kilka godzin tygodniowo albo dostaniemy więcej zapytań.' },
      branza: { etykieta: 'Czym zajmuje się firma?', placeholder: 'Np. produkcja mebli, szkolenia, transport' },
      wielkosc: { etykieta: 'Ile osób pracuje w firmie?' },
      narzedzia: { etykieta: 'Z jakich programów korzystacie na co dzień?', placeholder: 'Np. Excel, Gmail, program do faktur, sklep internetowy' },
      imie: { etykieta: 'Imię' },
      email: { etykieta: 'Adres e-mail' },
      telefon: { etykieta: 'Telefon (jeśli wolisz rozmowę)' },
    },
    zgoda: 'Zgadzam się na kontakt w sprawie audytu. Dane posłużą tylko do odpowiedzi na to zgłoszenie.',
    polityka: 'Polityka prywatności',
    pulapka: 'Nie wypełniaj tego pola',
  },
} as const;
