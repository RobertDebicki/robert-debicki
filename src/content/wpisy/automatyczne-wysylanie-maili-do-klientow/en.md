---
tytul: "Automated emails to customers"
data: 2026-12-09
zajawka: "Automated emails to customers: pro forma, payment, and advance invoice with no retyping. The owner puts the gain at 30 hours a month. See how it works."
miniatura:
  plik: "/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-en-miniatura.png"
  alt: "Label 30 hours a month according to the owner, three envelopes, and an advance invoice on orange"
tlumaczenie: ai
zrodlo: 43b1d21ef29328adc2ecc893efe32643cf156a8f47d2dc2ff4317878b662388e
adresEn: "automated-emails-to-customers"
---
I built **automated emails to customers** for a custom furniture manufacturer whose owner used to write every message himself, from the order all the way to production. I walk through the whole process step by step: the form, the pro forma invoice, the payment check, and the advance invoice. If someone at your company also sends the same emails by hand every day, email me.

## How automated emails to customers work at a furniture manufacturer

The customer fills out a furniture order form on the website, and from that moment every next step has its own email. In the whole process, the owner clicks just one button.

1. The customer submits the form and immediately gets a thank-you email for the order.
2. In the same email, they read that the next message will bring a pro forma invoice.
3. The owner clicks a button in Airtable, and the automation creates the pro forma in Fakturownia.
4. The pro forma goes out to the customer on its own, along with what to put in the transfer title.
5. When the transfer reaches the account, the pro forma turns into an advance invoice and goes to the customer.
6. The order moves to production, and the customer gets more emails about what's happening with their furniture.

![Six-step diagram: form, thank-you, button, pro forma, transfer, advance invoice](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-en-1.png)

*Process diagram, not a screenshot from the client's system.*

Each of the first three messages has its own trigger, the event that starts it: a submitted form, a clicked button, or a transfer on the account. That way the email goes out automatically when the customer needs something, not when someone at the company remembers it.

I built the whole thing in Make.com, which connects Airtable with the orders and Fakturownia, where the invoices are created. If you're still choosing a tool for a process like this, my comparison of [n8n, Make, and Zapier](/en/posts/n8n-make-or-zapier/) will help.

## Three emails the customer gets without the owner

The first email arrives right after the form is submitted, so the customer knows at once that the order came through and what happens next. They don't have to call the company to ask whether anyone has even seen it.

The second email carries the pro forma and the exact transfer title the customer should enter at their bank. That title matters, because the automation later uses it to spot the payment among other transfers on the account.

The third email arrives after the payment, together with the advance invoice. The customer gets it without waiting until someone at the company finds time to check the account and issue the document.

![Three envelopes: thank-you after the form, pro forma with transfer title, advance invoice after payment](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-en-2.png)

*The emails in short, without customer data.*

## Fakturownia: an invoice from the pro forma with no retyping

An automation in Make.com creates the pro forma the moment the owner clicks the button next to the order in Airtable. The customer details and the amount come straight from the order, so nobody retypes them by hand or makes a mistake in an account number or a name.

After the payment, the same pro forma becomes an advance invoice. In Fakturownia, the invoice is created from the pro forma using data that's already there, and the order status in Airtable changes on its own.

The owner kept one decision for himself: when to issue the pro forma. All the other steps are handled by the automated emails and invoices.

## How the automation checks whether the transfer arrived

I connected Fintable to Airtable. It's a service that shows in Airtable every transfer coming into the company account, with the amount and the title.

A separate automation looks among those transfers for the payment for a specific pro forma. When it finds it, it creates the advance invoice, sends it to the customer, and passes the order to production.

![Airtable with orders, Make.com, Fakturownia, and Fintable connected by arrows into one process](/src/assets/wpisy/automatyczne-wysylanie-maili-do-klientow-en-3.png)

*Diagram of the connections between the tools, not a screenshot from the client's system.*

The owner estimates that this process saves him about 30 hours every month. That's his estimate from day-to-day work, not a measurement, and I'm reporting it as such.

## Where to start at your company

Start with a list of the emails someone at your company sends every week from the same template. Usually these are order confirmations, invoices, payment reminders, and job status updates.

For each email, write down what has to happen for it to go out and where the data for its content comes from. A list like that shows right away which step you can automate first and which one needs a human decision.

Then prepare a template for each message: a fixed subject, fixed body text, and placeholders for order data such as the customer's name, the amount, or the pro forma number. Once you have the templates, all that's left is to set the trigger and connect the tools your company already uses.

Finally, test the whole process on one real order before you switch all your customers to it. That way you'll see whether each message reaches the right person and whether the data in it is correct.

## Frequently asked questions about automated emails to customers

### Do I have to change my invoicing software?
No, as long as your software can connect with other tools. I've worked with Fakturownia, wFirma, and inFakt.

### How does the automation know the customer paid?
From Fintable, a service that brings transfers from the company account into Airtable with the amount and title, and the automation looks among them for the pro forma payment.

### Does the owner lose control over pro forma invoices?
No, because a pro forma is created only when the owner clicks the button next to the order himself.

### How much time does this automation save?
About 30 hours a month, according to the owner. That's his estimate, and nobody measured it.

### Can this be built in n8n instead of Make.com?
Yes, this process runs in Make.com, but the same steps can be set up in n8n as well.

### How much do automated emails to customers cost?
I do a simple automation from PLN 500 net. A process with several tools, like this one, I quote after a conversation as part of my [business process automation](/en/services/ai-automation/) service.

**Email me: office@robert-debicki.pl** and describe which emails your company sends by hand, and I'll reply with what can be automated.
