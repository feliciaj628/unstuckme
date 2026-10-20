const pad = (n) => String(n).padStart(2, "0");

// local calendar date as YYYY-MM-DD. toISOString() gives the UTC date, which
// is already tomorrow on US evenings
export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// local date of the Monday starting the week that contains `date`
export function getWeekKey(date = new Date()) {
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return localDateKey(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + diffToMonday),
  );
}
