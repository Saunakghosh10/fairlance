const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrCompact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 });

export const formatINR = (n: number) => inr.format(Math.round(n));
export const formatINRCompact = (n: number) => inrCompact.format(n);

export function formatDate(iso: string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  if (!iso) return "No date";
  return new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString("en-IN", opts);
}

// Fairlance users are in India, so "today" is always the date in India (IST), whatever
// the server clock says. Vercel runs in UTC, which is 5h30m behind: using the server
// date would reject "today" as a future date between midnight and 5:30 AM IST.
const istDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
export const todayISO = (now = new Date()) => istDate.format(now); // YYYY-MM-DD
