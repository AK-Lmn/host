// The free places a fleetd pod host can run, as checked from each vendor's public page and our own tries.
// 2026-11-13 first pass; 2026-12-01 a second pass read the vendor's own pricing and docs pages for Railway, Daytona, Deno Deploy, Vercel and Northflank.
// status: use = proven to work with no card (none yet); card = free but wants a card; paid = needs a paid plan;
//         limited = free but it stops or runs out; unchecked = not tested by us.
import data from './hosts.json';

export const CHECKED = '2026-12-01';

// The entries are data, in hosts.json (one object per host: id, name, status, size, card, why, catch, url).
export const HOSTS = data;

export const LABEL = {
  use: 'Use this',
  card: 'Needs a card',
  paid: 'Paid',
  limited: 'Limited',
  unchecked: 'Not tried',
};
