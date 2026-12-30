// Living Fields Light (Sam's rounds 198 and 202): a lighter version of the OpenFreeMap Positron basemap.
// It is built from the live Positron style when the map starts, so tiles, sources, label text and attribution stay
// exactly the provider's. What changes: no sprite atlas (road shields and the airport pictogram go, place dots go,
// their text labels stay), one font face (Noto Sans Regular) so the map asks for one set of glyph files, small place
// names wait for a closer zoom, and a quieter palette. Turned on with ?basemap=light until it has been checked on phones.
export const LIGHT_STYLE_SOURCE = 'https://tiles.openfreemap.org/styles/positron';
const DROP = new Set(['highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'airport']);
const MINZOOM = { label_town: 8, label_village: 10, label_other: 10, water_name_point_label: 10, water_name_line_label: 10 };
const FILL = { background: ['background-color', '#F4F4EF'], water: ['fill-color', '#E4EAEB'], park: ['fill-color', '#E9EDE4'], landuse_residential: ['fill-color', '#EFEEE9'] };
const SUBTLE = new Set(['tunnel_motorway_casing', 'highway_major_casing', 'highway_motorway_casing', 'highway_motorway_bridge_casing', 'highway_major_subtle', 'highway_motorway_subtle']);
const EMPHASIS = new Set(['label_city_capital', 'label_country_1', 'label_country_2', 'label_country_3']);

export function lightStyle(style) {
  const out = JSON.parse(JSON.stringify(style));
  delete out.sprite;
  out.layers = out.layers.filter(l => !DROP.has(l.id)).map(l => {
    if (FILL[l.id]) { const [k, v] = FILL[l.id]; l.paint = { ...l.paint, [k]: v }; }
    if (SUBTLE.has(l.id)) l.paint = { ...l.paint, 'line-color': '#D3D5CE' };
    if (l.type !== 'symbol') return l;
    l.layout = Object.fromEntries(Object.entries(l.layout || {}).filter(([k]) => !k.startsWith('icon-')));
    l.layout['text-font'] = ['Noto Sans Regular'];
    if (MINZOOM[l.id] != null) l.minzoom = Math.max(l.minzoom ?? 0, MINZOOM[l.id]);
    // Capitals and countries lost their bold face; a firmer halo and, for countries, a darker grey keep them apart.
    if (EMPHASIS.has(l.id)) l.paint = { ...l.paint, 'text-halo-width': 1.6, 'text-halo-blur': 0.5, ...(l.id.startsWith('label_country') ? { 'text-color': '#4A5A55' } : {}) };
    return l;
  });
  return out;
}

// The page asks for the light basemap only with ?basemap=light, so the current map stays the default until checked.
export const wantsLightBasemap = search => new URLSearchParams(search || '').get('basemap') === 'light';
