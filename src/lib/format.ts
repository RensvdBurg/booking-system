// Opmaak-functies die zowel op de server als in de browser gebruikt worden.

export const formatPrice = (cents: number) =>
  cents === 0
    ? "Gratis"
    : new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(cents / 100);

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
