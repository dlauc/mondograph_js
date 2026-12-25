import { rings }      from './rings.js';
import { sectors }    from './sectors.js';
import { layered }    from './layered.js';
import { similarity } from './similarity.js';
import { family }     from './family.js';
import { ownership }  from './ownership.js';

/** Built-in layout plug-ins: `(graph, {W,H,centerId,...}) → Map<id,{x,y}>`. */
export const layouts = { rings, sectors, layered, similarity, family, ownership };

const OWN = Object.entries(layouts);

/** Name of the library's own layout that `layout` (a name or a function) stands for, or null: a page may register another one under the same name. */
export function builtIn(layout) {
  const fn = typeof layout === 'function' ? layout : layouts[layout];
  return OWN.find(([, f]) => f === fn)?.[0] ?? null;
}

/** Register a custom layout under `name` (it becomes usable in setLayout). */
export function registerLayout(name, fn) {
  if (typeof fn !== 'function') throw new TypeError('layout must be a function');
  layouts[name] = fn;
}

export { rings, sectors, layered, similarity, family, ownership };
export { placeAround } from './place.js';
