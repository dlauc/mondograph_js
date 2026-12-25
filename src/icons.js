// Small line icons on a 24 × 24 grid, as SVG path data. They say what a card
// or a button is without relying on colour.

export const ICONS = {
  parcel:      'M4 8 13 4 20 9 17 19 7 20ZM13 4 11 13 4 8M11 13 17 19',
  person:      'M12 4.2a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2ZM5 20c0-3.9 3.1-6.2 7-6.2s7 2.3 7 6.2',
  company:     'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 12.5h3M8 16h3',
  institution: 'M4 9.5 12 4l8 5.5ZM6.5 9.5V17M12 9.5V17M17.5 9.5V17M4 20h16M5 17h14',
  charge:      'M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.6v2',
  plus:        'M12 5v14M5 12h14',
  minus:       'M5 12h14',
  fit:         'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  expand:      'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',
  shrink:      'M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6',
  back:        'M10 6l-6 6 6 6M4 12h16',
};

/** Icon of a node type; aliases cover common names in registers. */
const TYPE_ICON = {
  parcel: 'parcel', land: 'parcel', building: 'parcel', unit: 'parcel',
  person: 'person', owner: 'person', individual: 'person',
  company: 'company', organisation: 'company', organization: 'company', bank: 'company',
  institution: 'institution', municipality: 'institution', state: 'institution', city: 'institution',
  charge: 'charge', lien: 'charge', mortgage: 'charge', easement: 'charge',
};
export const typeIcon = (type) => TYPE_ICON[type] ?? null;
