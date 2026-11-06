// whole-number ids that fit the bigint `id` columns in Supabase.
// Date.now() alone collides when several items are made in the same ms
// (e.g. sorting a brain dump), so bump past the last id handed out.
let last = 0;

export function newId() {
  last = Math.max(Date.now(), last + 1);
  return last;
}
