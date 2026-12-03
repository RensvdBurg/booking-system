# Booking App

Online afspraken maken voor een bedrijf, met een admin-dashboard om de boekingen te beheren.

Gebouwd met Next.js 16 (App Router, Cache Components), Tailwind CSS en SQLite (de ingebouwde `node:sqlite` van Node.js, dus geen losse database nodig).

## Starten

```bash
npm install
cp .env.example .env.local   # vul ADMIN_PASSWORD en SESSION_SECRET in
npm run dev
```

Open http://localhost:3000. De database (`data/booking.db`) wordt bij de eerste aanvraag automatisch aangemaakt, met drie voorbeeld-diensten.

Vereist Node.js 22.13 of nieuwer (voor `node:sqlite`).

## Functies

**Klant** (`/`, `/boeken`)
- Diensten en openingstijden bekijken
- In 4 stappen boeken: dienst → datum → vrij tijdslot → gegevens
- Alleen vrije tijden worden getoond; dubbel boeken wordt op de server tegengehouden
- Bevestigingspagina met reserveringsnummer

**Admin** (`/admin`, wachtwoord uit `ADMIN_PASSWORD`)
- Statistieken: afspraken vandaag, komende afspraken, annuleringen, verwachte omzet
- Boekingen filteren (komend / vandaag / verleden / geannuleerd / alles) en zoeken
- Boekingen afronden, annuleren, herstellen of verwijderen
- Diensten toevoegen en in-/uitschakelen (`/admin/diensten`)

## Structuur

| Bestand | Wat |
| --- | --- |
| `src/lib/db.ts` | Databaseverbinding, tabellen en voorbeelddata |
| `src/lib/bookings.ts` | Openingstijden, beschikbaarheid berekenen, queries |
| `src/lib/auth.ts` | Admin-login met ondertekende sessie-cookie |
| `src/app/boeken/` | Boekingsformulier + server actions |
| `src/app/admin/` | Dashboard, diensten beheren, login + server actions |

Openingstijden en de lengte van een tijdslot pas je aan bovenin `src/lib/bookings.ts`.
