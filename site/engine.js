export const properties = {
  active: { label: 'Active content', unit: 'wt%', min: 0, max: 100 },
  viscosity: { label: 'Viscosity', unit: 'mPa·s', min: 0, max: 10000000 },
  performance: { label: 'Bench performance', unit: '%', min: 0, max: 100 }
};
export const types = {
  coa: 'CoA · lot result', tds: 'TDS/PDS · typical', sds: 'SDS · disclosure',
  lab: 'Lab · measured', spec: 'Supplier specification'
};
export const prefixes = ['A','B','C','D'];
const required = (value, label, limit = 180) => {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error('Check ' + label + '.');
};
function number(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error('Check ' + label + '.');
}
function oneOf(value, options, label) {
  if (!options.includes(value)) throw new Error('Check ' + label + '.');
}
const record = (id, grade, property, type, low, high, condition, file, locator, quote, lot = '') => (
  { id, grade, property, type, low, high, condition, file, revision: 'R1', locator, quote, lot, checked: true }
);
export const sample = {
  version: 1,
  title: 'Silicone defoamer substitution',
  application: 'Waterborne industrial formulation',
  limits: { active: 25, viscosity: 900, performance: 85 },
  conditions: { active: 'Supplier active assay A-01', viscosity: 'Brookfield 25 °C · V-01', performance: 'Foam reduction · F-01' },
  grades: [
    { id: 'A', name: 'DF-30', supplier: 'Aster Materials', lot: 'A2407', price: 3.60 },
    { id: 'B', name: 'DF-28', supplier: 'Bracken Additives', lot: 'B2811', price: 3.05 },
    { id: 'C', name: 'DF-Blend', supplier: 'Cedar Specialties', lot: 'C905', price: 2.28 }
  ],
  evidence: [
    record('E01','A','active','coa',30,30,'Supplier active assay A-01','DF-30 CoA','p. 1 · assay','Active content 30.0 wt% by supplier active assay A-01.','A2407'),
    record('E02','A','viscosity','coa',640,640,'Brookfield 25 °C · V-01','DF-30 CoA','p. 1 · viscosity','Viscosity 640 mPa·s, Brookfield at 25 °C under V-01.','A2407'),
    record('E03','A','performance','lab',92,92,'Foam reduction · F-01','Lab record F-01','row 4','DF-30 lot A2407 achieved 92% foam reduction under protocol F-01.','A2407'),
    record('E04','B','active','tds',28,28,'Supplier active assay A-01','DF-28 TDS','p. 2 · typical properties','Typical active content 28 wt% by supplier active assay A-01.'),
    record('E05','B','viscosity','coa',720,720,'Brookfield 25 °C · V-01','DF-28 CoA','p. 1 · viscosity','Viscosity 720 mPa·s, Brookfield at 25 °C under V-01.','B2811'),
    record('E06','B','performance','lab',88,88,'Foam reduction · F-01','Lab record F-01','row 5','DF-28 lot B2811 achieved 88% foam reduction under protocol F-01.','B2811'),
    record('E07','C','active','sds',15,40,'','DF-Blend SDS','§3 · ingredients','Declared organosilicone ingredient, 15–40 wt%.'),
    record('E08','C','viscosity','coa',820,820,'Brookfield 25 °C · V-01','DF-Blend CoA','p. 1 · viscosity','Viscosity 820 mPa·s, Brookfield at 25 °C under V-01.','C905'),
    record('E09','C','performance','lab',89,89,'Foam reduction · F-02','Lab record F-02','row 3','DF-Blend lot C905 achieved 89% foam reduction under protocol F-02.','C905')
  ]
};

export function validate(data) {
  if (!data || data.version !== 1) throw new Error('Use a version 1 workbench file.');
  required(data.title, 'case name');
  required(data.application, 'application');
  if (!Array.isArray(data.grades) || data.grades.length < 2 || data.grades.length > 4) throw new Error('Use one incumbent and one to three candidates.');
  const ids = data.grades.map(g => g.id);
  if (ids[0] !== 'A' || new Set(ids).size !== ids.length || ids.some(id => !prefixes.includes(id))) throw new Error('Check grade IDs.');
  for (const [key, p] of Object.entries(properties)) {
    number(data.limits?.[key], p.min, p.max, p.label + ' limit');
    required(data.conditions?.[key], p.label + ' method');
  }
  for (const grade of data.grades) {
    required(grade.name, 'grade name');
    required(grade.supplier, 'supplier');
    required(grade.lot, 'selected lot');
    if (grade.price !== null) number(grade.price, 0, 1e6, 'delivered price');
  }
  if (!Array.isArray(data.evidence) || data.evidence.length > 150) throw new Error('Use up to 150 evidence records.');
  const seen = new Set();
  for (const e of data.evidence) {
    required(e.id, 'source ID');
    if (!/^E[0-9]{2,5}$/.test(e.id) || seen.has(e.id)) throw new Error('Evidence IDs must be unique.');
    seen.add(e.id);
    oneOf(e.grade, ids, 'associated grade');
    oneOf(e.property, Object.keys(properties), 'property');
    oneOf(e.type, Object.keys(types), 'source type');
    const p = properties[e.property];
    number(e.low, p.min, p.max, e.id + ' minimum');
    number(e.high, e.low, p.max, e.id + ' maximum');
    if (typeof e.checked !== 'boolean') throw new Error('Check ' + e.id + ' review state.');
    for (const field of ['file','revision','locator','quote']) required(e[field], e.id + ' ' + field, field === 'quote' ? 3000 : 180);
    if (typeof e.condition !== 'string' || e.condition.length > 180 || typeof e.lot !== 'string' || e.lot.length > 180) throw new Error('Check ' + e.id + ' metadata.');
    if (['coa','lab'].includes(e.type)) required(e.lot, e.id + ' lot');
  }
  return data;
}

const normalize = value => value.trim().replace(/\s+/g,' ').toLowerCase();

function assess(data, grade, key) {
  const items = data.evidence.filter(e => e.grade === grade.id && e.property === key);
  const measured = items.filter(e => e.checked && ['coa','lab'].includes(e.type) && e.lot.trim() === grade.lot.trim()
    && normalize(e.condition) === normalize(data.conditions[key]) && e.low === e.high);
  const values = new Set(measured.map(e => e.low));
  if (values.size > 1) return { state: 'Conflict', items, measured };
  if (measured.length) {
    const value = measured[0].low;
    const pass = key === 'viscosity' ? value <= data.limits[key] : value >= data.limits[key];
    return { state: pass ? 'Meets gate' : 'Outside gate', items, measured, value };
  }
  if (items.some(e => e.checked && ['tds','spec'].includes(e.type))) return { state: 'Indicative', items, measured };
  return { state: items.length ? 'Needs verification' : 'Missing', items, measured };
}

export function compare(data) {
  validate(data);
  return data.grades.map(grade => {
    const results = Object.fromEntries(Object.keys(properties).map(key => [key, assess(data, grade, key)]));
    const states = Object.values(results).map(r => r.state);
    const verdict = states.includes('Outside gate') ? 'Outside criteria' : states.every(s => s === 'Meets gate') ? 'Meets screening criteria' : 'Evidence gaps';
    const active = results.active.value;
    const rawCost = active > 0 && grade.price !== null ? grade.price / (active / 100) : null;
    const cost = Number.isFinite(rawCost) ? rawCost : null;
    return { grade, results, verdict, cost };
  });
}

export function trialPlan(data, gradeId) {
  const row = compare(data).find(item => item.grade.id === gradeId);
  if (!row) throw new Error('Choose a grade.');
  const actions = {
    active: 'Obtain a lot-specific active-content result or run the agreed active assay.',
    viscosity: 'Measure viscosity using the specified method and temperature.',
    performance: 'Run the bench performance test against the incumbent under matched conditions.'
  };
  return Object.entries(row.results).filter(([,r]) => r.state !== 'Meets gate').map(([key,r]) => ({
    property: properties[key].label,
    state: r.state,
    method: data.conditions[key],
    gate: (key === 'viscosity' ? '≤' : '≥') + data.limits[key] + ' ' + properties[key].unit,
    action: r.state === 'Conflict' ? 'Reconcile conflicting same-lot results before applying the screening gate.' :
      r.state === 'Outside gate' ? 'Investigate the result and document the disposition before advancing.' : actions[key],
    evidence: r.items.map(e => e.id)
  }));
}

export function reviewPacket(data) {
  const comparisons = compare(data);
  const packet = {
    criteria: Object.fromEntries(Object.keys(properties).map(key => [key,{ limit: data.limits[key], direction: key === 'viscosity' ? 'max' : 'min', unit: properties[key].unit }])),
    candidates: comparisons.filter(row => row.grade.id !== 'A').map(row => ({
      grade_id: row.grade.id,
      properties: Object.fromEntries(Object.entries(row.results).map(([key, r]) => [key, { state: r.state, evidence: r.items.map(e => ({ id: e.id, type: e.type, low: e.low, high: e.high, reviewed: e.checked, qualifies: r.measured.includes(e) })) }]))
    }))
  };
  return 'Review this specialty chemical raw-material screening packet. Use the supplied labels and evidence IDs. Identify unresolved properties and suggest a measurement or supplier question. Do not invent measurements, identify suppliers, infer active content from an SDS ingredient range, resolve conflicting results, or declare equivalence. Return JSON with candidate_id, property, evidence_ids, observation and next_step for each finding.\n\n' + JSON.stringify(packet, null, 2);
}

function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[\s\uFEFF]*[=+\-@\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"','""') + '"';
}
export function comparisonCsv(data) {
  return [['Grade','Supplier','Lot','Property','Method','Gate','Status','Measured value','Unit','Evidence IDs','USD/kg product','USD/kg active','Screen'],
    ...compare(data).flatMap(row => Object.entries(row.results).map(([key, r]) => [
      row.grade.name, row.grade.supplier, row.grade.lot, properties[key].label, data.conditions[key], (key === 'viscosity' ? '≤' : '≥') + data.limits[key], r.state, r.value,
      properties[key].unit, r.items.map(e => e.id).join(' '), row.grade.price, row.cost?.toFixed(2), row.verdict
    ]))].map(row => row.map(csvCell).join(',')).join('\r\n');
}
