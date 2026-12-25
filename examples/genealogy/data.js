// A made-up family in the shape family-chart uses: two marriages, children
// who died young, emigrants, someone whose father is not known. Nobody here
// is a real person.
const PEOPLE = `
juraj    | Juraj Zorić      | M | 1770 | 1831 | farmer
manda    | Manda Jurić      | F | 1778 | 1840 |
ante0    | Ante Zorić       | M | 1801 | 1869 | winegrower
perina   | Perina Lučić     | F | 1808 | 1880 |
nikola0  | Nikola Petrić    | M | 1810 | 1875 | fisherman
kate0    | Kata Marić       | F | 1815 | 1890 |
luka     | Luka Zorić       | M | 1835 | 1902 | winegrower
mare     | Marija Petrić    | F | 1842 | 1919 |
sime     | Šime Zorić       | M | 1838 | 1911 | sailor
ivan     | Ivan Zorić       | M | 1865 | 1866 |
ante     | Ante Zorić       | M | 1868 | 1941 | winegrower
kata     | Kata Zorić       | F | 1871 | 1950 |
jure     | Jure Zorić       | M | 1874 | 1915 | emigrated in 1906
jela     | Jelena Božić     | F | 1872 | 1899 |
tona     | Antonija Karlić  | F | 1878 | 1962 |
bozo     | Božo Mardešić    | M | 1866 | 1931 | shipwright
luka2    | Luka Zorić       | M | 1894 | 1970 | teacher
mare2    | Marija Zorić     | F | 1896 | 1898 |
nikola   | Nikola Zorić     | M | 1898 | 1944 | emigrated in 1920
jela2    | Jelena Zorić     | F | 1903 | 1991 |
petar    | Petar Zorić      | M | 1906 | 1988 | fisherman
ante2    | Ante Zorić       | M | 1910 | 1977 | priest
vinko    | Vinko Mardešić   | M | 1897 | 1969 |
anka     | Anka Mardešić    | F | 1901 | 1983 |
ana      | Ana Milić        | F | 1899 | 1980 |
rosa     | Rosa Vidal       | F | 1901 | 1979 |
stipe    | Stipe Runjić     | M | 1900 | 1972 |
luce     | Luce Bačić       | F | 1912 | 2001 |
ivo      | Ivo Zorić        | M | 1921 | 2003 |
zorka    | Zorka Zorić      | F | 1924 | 2011 |
dinko    | Dinko Zorić      | M | 1928 | 1943 |
carlos   | Carlos Zorić Vidal | M | 1925 | 1999 |
elena    | Elena Zorić Vidal  | F | 1929 | 2015 |
marin    | Marin Runjić     | M | 1930 | 2008 |
tonci    | Tonči Zorić      | M | 1935 | 2019 |
vesna    | Vesna Zorić      | F | 1938 | 2020 |
nada     | Nada Perić       | F | 1926 | 2009 |
hernan   | Hernán Rojas     | M | 1924 | 2001 |
mirna    | Mirna Zorić      | F | 1950 |      | living
davorin  | Davorin Zorić    | M | 1953 |      | living
lucia    | Lucía Rojas Zorić | F | 1955 |     | living
`.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));

// parents (one or two), then their children
const FAMILIES = `
juraj manda : ante0
ante0 perina : luka sime
nikola0 kate0 : mare
luka mare : ivan ante kata jure
ante jela : luka2 mare2 nikola
ante tona : jela2 petar ante2
bozo kata : vinko anka
luka2 ana : ivo zorka dinko
nikola rosa : carlos elena
jela2 stipe : marin
petar luce : tonci vesna
ivo nada : mirna davorin
elena hernan : lucia
`.trim().split('\n').map((l) => l.split(':').map((x) => x.trim().split(/\s+/)));

export const CENTRE = 'ante';
export const people = PEOPLE.map(([id, name, gender, birth, death, note]) => {
  const rels = { parents: [], spouses: [], children: [] };
  for (const [parents, kids] of FAMILIES) {
    if (kids.includes(id)) rels.parents.push(...parents);
    if (parents.includes(id)) { rels.children.push(...kids); rels.spouses.push(...parents.filter((p) => p !== id)); }
  }
  return { id, data: { name, gender, birth, death: death || null, note }, rels };
});
