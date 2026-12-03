/**
 * Napisy interfejsu podstrony audytu i formularza (etykiety pól, przyciski, tytuły kroków, komunikaty), jak etykiety w `jezyki.ts`.
 * Teksty marketingowe strony są w ustawieniach (blok `audyt`) i edytuje się je w panelu. Każda strona ma wersję PL i EN (reguła Roberta 03.12.2026).
 */
import type { Jezyk } from './jezyki';

const PL = {
  menu: 'Audyt',
  sekcje: { rodzaje: 'Co mogę sprawdzić', wynik: 'Tak wygląda wynik', kroki: 'Jak to działa', formularz: 'Zamów audyt' },
  okruszek: 'Bezpłatny audyt',
  krok: 'Krok',
  przyklad: 'przykład',
  karta: 'Karta audytu',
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
    wielkosci: ['1-3', '4-10', '11-50', '51 i więcej'],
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
    zaSzybko: 'Za szybko. Odczekaj chwilę i wyślij ponownie.',
    limit: 'Za dużo zgłoszeń. Spróbuj za godzinę albo napisz mailem.',
    poleSerwer: 'Sprawdź to pole.',
    spam: 'Usuń linki i znaczniki z opisu i spróbuj ponownie.',
  },
};

const EN: typeof PL = {
  menu: 'Audit',
  sekcje: { rodzaje: 'What I can check', wynik: 'What the result looks like', kroki: 'How it works', formularz: 'Order an audit' },
  okruszek: 'Free audit',
  krok: 'Step',
  przyklad: 'example',
  karta: 'Audit card',
  priorytety: { pilne: 'Urgent', wazne: 'Important', pozniej: 'Later' },
  formularz: {
    tytulPaska: 'Free audit',
    krokZ: (n: number) => `Step ${n} of 4`,
    dalej: 'Next',
    wstecz: 'Back',
    wyslij: 'Send request',
    wysylanie: 'Sending',
    bezJs: 'This form needs JavaScript. If you do not have it, write to me at the email address in the Contact section.',
    kroki: [
      { tytul: 'What do you want me to check?', pod: 'Pick one or both.' },
      { tytul: 'Describe in your own words what gets in the way', pod: 'What do you do by hand, what repeats, where do you lose time or customers? I\'ll ask for details on the call.' },
      { tytul: 'A few words about the company', pod: 'So I know what to ask before I call.' },
      { tytul: 'How can I reach you?', pod: 'I\'ll reply to the email address you give.' },
    ],
    typy: [
      { wartosc: 'procesy', nazwa: 'Processes and repetitive work', opis: 'Where the team does by hand what could be simplified or automated.' },
      { wartosc: 'strona', nazwa: 'A website', opis: 'Google visibility, speed, content, the contact form, basic security.' },
      { wartosc: 'oba', nazwa: 'Both', opis: 'You get two lists in one result.' },
    ],
    wielkosci: ['1-3', '4-10', '11-50', '51 or more'],
    pola: {
      problem: { etykieta: 'Problem', placeholder: 'E.g. every week we retype data from emails into a spreadsheet and things get lost.' },
      podpowiedzi: 'Suggestions, click to add to your description',
      www: { etykieta: 'Website address', podpowiedz: 'I will only check what is publicly visible.', placeholder: 'https://' },
      cel: { etykieta: 'What would change if the problem went away?', placeholder: 'E.g. we would get back a few hours a week or get more inquiries.' },
      branza: { etykieta: 'What does the company do?', placeholder: 'E.g. furniture manufacturing, training, transport' },
      wielkosc: { etykieta: 'How many people work at the company?' },
      narzedzia: { etykieta: 'What software do you use every day?', placeholder: 'E.g. Excel, Gmail, invoicing software, an online store' },
      imie: { etykieta: 'First name' },
      email: { etykieta: 'Email address' },
      telefon: { etykieta: 'Phone (if you prefer a call)' },
    },
    zgoda: 'I agree to be contacted about the audit. My data will be used only to reply to this request.',
    polityka: 'Privacy policy',
    pulapka: 'Do not fill in this field',
    zaSzybko: 'Too fast. Wait a moment and send again.',
    limit: 'Too many requests. Try again in an hour or email me.',
    poleSerwer: 'Check this field.',
    spam: 'Remove links and markup from your description and try again.',
  },
};

export type EtykietyAudytu = typeof PL;
export const etykietyAudytu = (jezyk: Jezyk): EtykietyAudytu => (jezyk === 'pl' ? PL : EN);
