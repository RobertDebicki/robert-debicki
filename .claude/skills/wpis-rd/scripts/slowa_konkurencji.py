"""Słowa i długość tekstów konkurencji zamiast zakładki „Słowa” w panelu DNK.

Użycie: python3 -I .claude/skills/wpis-rd/scripts/slowa_konkurencji.py <adres> <adres> ...
Pobiera strony, liczy słowa w treści (bez skryptów, menu i stopki) i wypisuje słowa, które występują
co najmniej na 3 stronach, ze średnią liczbą wystąpień na stronę.
"""
import collections
import re
import sys
import urllib.request
from html.parser import HTMLParser

POMIN = {"script", "style", "nav", "footer", "header", "noscript", "svg", "form"}
STOP = set(
    "i w z na do się że to nie jest o a od po za jak dla lub oraz są czy by co ich go tak też jego jej który która "
    "które może można przez przy aby już tylko gdy będzie mogą więcej tym ten tej te tego jako kiedy także ze we "
    "twój twoja twoje swoje swoich swoją jeśli the and of to in for with".split()
)


class Tekst(HTMLParser):
    def __init__(self):
        super().__init__()
        self.glebokosc = 0
        self.czesci = []

    def handle_starttag(self, tag, attrs):
        if tag in POMIN:
            self.glebokosc += 1

    def handle_endtag(self, tag):
        if tag in POMIN and self.glebokosc:
            self.glebokosc -= 1

    def handle_data(self, data):
        if not self.glebokosc:
            self.czesci.append(data)


def pobierz(adres):
    zapytanie = urllib.request.Request(adres, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(zapytanie, timeout=20) as odp:
        return odp.read().decode("utf-8", errors="replace")


razem = collections.Counter()
strony = collections.Counter()
dlugosci = []
for adres in sys.argv[1:]:
    try:
        parser = Tekst()
        parser.feed(pobierz(adres))
    except Exception as blad:  # strona nie odpowiada albo blokuje: pomijamy ją i mówimy o tym
        print(f"POMINIĘTA {adres}: {blad}")
        continue
    tekst = " ".join(parser.czesci)
    slowa = [s.lower() for s in re.findall(r"[^\W\d_]{4,}", tekst)]
    liczba = len(re.findall(r"\S+", tekst))
    if liczba < 150:
        print(f"POMINIĘTA {adres}: tylko {liczba} słów, pewnie strona blokuje pobieranie")
        continue
    dlugosci.append(liczba)
    print(f"{liczba:6} słów  {adres}")
    licznik = collections.Counter(s for s in slowa if s not in STOP)
    razem.update(licznik)
    strony.update(set(licznik))

if dlugosci:
    print(f"\nDługość: {min(dlugosci)}-{max(dlugosci)} słów (z resztkami menu, więc zawyżona)")
    print("Słowa z co najmniej 3 stron (słowo, stron, średnio na stronę):")
    for slowo, _ in razem.most_common(300):
        if strony[slowo] >= 3:
            print(f"  {slowo:24} {strony[slowo]}  {razem[slowo] / strony[slowo]:.1f}")
