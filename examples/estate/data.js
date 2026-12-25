// A made-up land register extract. Shares belong on the links between owner
// and parcel, and those of each parcel add up to one.
export const CENTRE = 'p1';

export const parcels = [
  { id: 'p1', number: '1204/3', place: 'Primjerovo', area: 1840 },
  { id: 'p2', number: '1204/4', place: 'Primjerovo', area: 620 },
  { id: 'p3', number: '1198',   place: 'Primjerovo', area: 2310 },
  { id: 'p4', number: '877/2',  place: 'Donje Selo', area: 940 },
  { id: 'p5', number: '31/1',   place: 'Donje Selo', area: 5120 },
  { id: 'p6', number: '1210',   place: 'Primjerovo', area: 410 },
  { id: 'p7', number: '2044/9', place: 'Gornje Polje', area: 780 },
  { id: 'p8', number: '65',     place: 'Gornje Polje', area: 12400 },
];

export const owners = [
  { id: 'o1', name: 'Marija Horvatić', type: 'person' },
  { id: 'o2', name: 'Josip Horvatić', type: 'person' },
  { id: 'o3', name: 'Ana Perković', type: 'person' },
  { id: 'o4', name: 'Ivan Perković', type: 'person', late: true },
  { id: 'o5', name: 'Primjer Gradnja d.o.o.', type: 'company' },
  { id: 'o6', name: 'Općina Primjerovo', type: 'institution' },
  { id: 'o7', name: 'Stjepan Kos', type: 'person' },
  { id: 'o8', name: 'Dragica Kos', type: 'person' },
];

/** [owner, parcel, share] */
export const shares = [
  ['o1', 'p1', '1/4'], ['o2', 'p1', '1/4'], ['o3', 'p1', '1/8'], ['o4', 'p1', '1/8'],
  ['o5', 'p1', '1/8'], ['o6', 'p1', '1/16'], ['o7', 'p1', '1/32'], ['o8', 'p1', '1/32'],
  ['o1', 'p2', '1/2'], ['o2', 'p2', '1/2'],
  ['o2', 'p3', '1/1'],
  ['o3', 'p4', '1/2'], ['o4', 'p4', '1/2'],
  ['o5', 'p5', '1/1'],
  ['o5', 'p6', '2/3'], ['o6', 'p6', '1/3'],
  ['o7', 'p7', '1/2'], ['o8', 'p7', '1/2'],
  ['o6', 'p8', '1/1'],
];

/** Mortgages: [bank, parcel, amount in euros] */
export const banks = [{ id: 'b1', name: 'Primjer Banka d.d.' }];
export const charges = [['b1', 'p1', 85000], ['b1', 'p5', 240000]];

/** Leads, not facts: who might inherit from an owner who has died. */
export const heirs = [
  { id: 'h1', name: 'Petra Perković', of: 'o4' },
  { id: 'h2', name: 'Luka Perković', of: 'o4' },
];
