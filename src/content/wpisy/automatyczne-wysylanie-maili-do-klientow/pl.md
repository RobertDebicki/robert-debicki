---
tytul: "Automatyczne wysyłanie maili do klientów"
data: 2026-12-09
zajawka: "Automatyczne wysyłanie maili do klientów: proforma, wpłata i faktura zaliczkowa bez przepisywania. Właściciel ocenia zysk na 30 h w miesiącu. Sprawdź."
miniatura:
  plik: "/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-miniatura.png"
  alt: "Napis 30 h miesięcznie według właściciela, trzy koperty i faktura zaliczkowa na pomarańczowym tle"
---
**Automatyczne wysyłanie maili do klientów** zbudowałem dla producenta mebli na zamówienie, który wcześniej sam pisał każdą wiadomość od zamówienia aż do produkcji. Pokazuję cały proces krok po kroku: formularz, proformę, sprawdzanie przelewu i fakturę zaliczkową. Jeśli w Twojej firmie ktoś też codziennie wysyła te same maile ręcznie, napisz do mnie.

## Jak działa automatyczne wysyłanie maili do klientów u producenta mebli

Klient wypełnia na stronie formularz zamówienia mebli i od tej chwili każdy kolejny krok ma swój mail. Właściciel firmy w całym procesie klika tylko jeden przycisk.

1. Klient wysyła formularz i od razu dostaje maila z podziękowaniem za zamówienie.
2. W tym samym mailu czyta, że w następnej wiadomości przyjdzie faktura proforma.
3. Właściciel klika przycisk w Airtable, a automat tworzy proformę w Fakturowni.
4. Proforma sama wychodzi do klienta razem z informacją, co wpisać w tytule przelewu.
5. Gdy przelew przyjdzie na konto, proforma zmienia się w fakturę zaliczkową i trafia do klienta.
6. Zamówienie przechodzi na produkcję, a klient dostaje kolejne maile o tym, co dzieje się z jego meblami.

![Schemat sześciu kroków: formularz, podziękowanie, przycisk, proforma, przelew, faktura zaliczkowa](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-1.png)

*Schemat procesu, nie zrzut z systemu klienta.*

Każda z trzech pierwszych wiadomości ma swój wyzwalacz, czyli zdarzenie, które ją uruchamia: wysłany formularz, kliknięty przycisk albo przelew na koncie. Dzięki temu mail wychodzi automatycznie w chwili, gdy klient czegoś potrzebuje, a nie wtedy, gdy ktoś w firmie o nim przypomni.

Całość zbudowałem w Make.com, który łączy Airtable z zamówieniami i Fakturownię, w której powstają faktury. Jeśli dopiero wybierasz narzędzie do takiego procesu, pomoże Ci moje porównanie [n8n, Make i Zapier](/wpisy/n8n-make-czy-zapier/).

## Trzy maile, które klient dostaje bez udziału właściciela

Pierwszy mail przychodzi zaraz po wysłaniu formularza, więc klient od razu wie, że zamówienie dotarło i co stanie się dalej. Nie musi dzwonić do firmy z pytaniem, czy ktoś je w ogóle widział.

Drugi mail niesie proformę i dokładny tytuł przelewu, który klient ma wpisać w banku. Ten tytuł jest ważny, bo po nim automat później rozpoznaje wpłatę wśród innych przelewów na koncie.

Trzeci mail przychodzi po wpłacie, razem z fakturą zaliczkową. Klient dostaje go bez czekania, aż ktoś w firmie znajdzie czas, żeby zajrzeć na konto i wystawić dokument.

![Trzy koperty: podziękowanie po formularzu, proforma z tytułem przelewu, faktura zaliczkowa po wpłacie](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-2.png)

*Treść maili w skrócie, bez danych klientów.*

## Fakturownia: faktura do proformy bez przepisywania danych

Proformę tworzy automatyzacja w Make.com w chwili, gdy właściciel kliknie przycisk przy zamówieniu w Airtable. Dane klienta i kwota biorą się prosto z zamówienia, więc nikt nie przepisuje ich ręcznie i nie myli się w numerze konta czy nazwisku.

Po wpłacie ta sama proforma staje się fakturą zaliczkową. W Fakturowni faktura do proformy powstaje z danych, które już tam są, a status zamówienia w Airtable zmienia się wtedy sam.

Właściciel zostawił sobie jedną decyzję, czyli moment wystawienia proformy. Wszystkie pozostałe kroki robi za niego automatyzacja wysyłki maili i faktur.

## Jak automat sprawdza, czy przelew przyszedł

Do Airtable podpiąłem Fintable, czyli usługę, która pokazuje w Airtable wszystkie przelewy wpływające na konto firmy, razem z kwotą i tytułem.

Osobna automatyzacja szuka wśród tych przelewów wpłaty za konkretną proformę. Gdy ją znajdzie, tworzy fakturę zaliczkową, wysyła ją klientowi i przekazuje zamówienie na produkcję.

![Airtable z zamówieniami, Make.com, Fakturownia i Fintable połączone strzałkami w jeden proces](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-3.png)

*Schemat połączeń między narzędziami, nie zrzut z systemu klienta.*

Właściciel ocenia, że ten proces oszczędza mu około 30 godzin w każdym miesiącu. To jego szacunek z codziennej pracy, a nie pomiar, i tak go tu podaję.

## Od czego zacząć u siebie

Zacznij od listy maili, które ktoś w Twojej firmie wysyła co tydzień według tego samego wzoru. Zwykle są to potwierdzenia zamówień, faktury, przypomnienia o płatności i informacje o stanie zlecenia.

Przy każdym mailu zapisz, co musi się stać, żeby wyszedł, i skąd biorą się dane do jego treści. Z takiej listy od razu widać, który krok da się zautomatyzować najpierw, a który wymaga decyzji człowieka.

Potem przygotuj szablon każdej wiadomości: stały temat, stałą treść i miejsca na dane z zamówienia, takie jak imię klienta, kwota czy numer proformy. Gdy masz już szablony, zostaje tylko wskazać wyzwalacz i połączyć narzędzia, z których firma już korzysta.

Na koniec sprawdź cały proces na jednym prawdziwym zamówieniu, zanim przełączysz na niego wszystkich klientów. Tak zobaczysz, czy każda wiadomość trafia do właściwej osoby i czy dane w treści się zgadzają.

## Najczęstsze pytania o automatyczne wysyłanie maili do klientów

### Czy muszę zmieniać program do faktur?
Nie, jeśli Twój program pozwala na połączenie z innymi narzędziami. Pracowałem z Fakturownią, wFirmą i inFaktem.

### Skąd automat wie, że klient zapłacił?
Z Fintable, czyli usługi, która przenosi do Airtable przelewy z konta firmy razem z kwotą i tytułem, a automatyzacja szuka wśród nich wpłaty za proformę.

### Czy właściciel traci kontrolę nad proformami?
Nie, bo proforma powstaje dopiero wtedy, gdy właściciel sam kliknie przycisk przy zamówieniu.

### Ile czasu oszczędza taka automatyzacja?
Według właściciela około 30 godzin w miesiącu. To jego ocena, nikt tego nie mierzył.

### Czy da się to zbudować w n8n zamiast w Make.com?
Tak, ten proces działa w Make.com, ale te same kroki można ułożyć również w n8n.

### Ile kosztuje automatyczne wysyłanie maili do klientów?
Prostą automatyzację robię od 500 zł netto. Proces z kilkoma narzędziami, jak ten, wyceniam po rozmowie w ramach usługi [automatyzacja procesów w firmie](/uslugi/ai-i-automatyzacja/).

**Napisz do mnie: office@robert-debicki.pl** i opisz, jakie maile Twoja firma wysyła ręcznie, a odpiszę, co da się zautomatyzować.
