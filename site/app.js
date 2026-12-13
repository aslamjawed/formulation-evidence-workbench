import { sample, prefixes, properties, types, validate, compare, trialPlan, reviewPacket, comparisonCsv } from './engine.js';

const get = id => document.getElementById(id);
let project = structuredClone(sample);
let synthetic = true;
let saveEditor = null;
const formatMoney = value => value === null ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
const amount = e => e.low === e.high ? String(e.low) : e.low + '–' + e.high;

function el(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(text, action, className = 'button') {
  const item = el('button', text, className);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function pill(state) {
  const palette = ['Meets gate','Meets screening criteria'].includes(state) ? 'good' :
    ['Outside gate','Outside criteria'].includes(state) ? 'fail' : 'gap';
  return el('span', state, 'pill ' + palette);
}

function show(text) {
  get('message').textContent = text;
  get('message').hidden = !text;
}

function selectOptions(select, options, fallback = '') {
  const current = select.value;
  select.replaceChildren(...options.map(([value,label]) => {
    const option = el('option',label);
    option.value = value;
    return option;
  }));
  select.value = options.some(([value]) => value === current) ? current : fallback;
}

function showView(id) {
  for (const control of document.querySelectorAll('[data-view]')) {
    const selected = control.dataset.view === id;
    get(control.dataset.view).hidden = !selected;
    if (selected) control.setAttribute('aria-current','page');
    else control.removeAttribute('aria-current');
  }
}

function renderMatrix(rows) {
  const table = el('table');
  table.setAttribute('aria-label','Ingredient comparison');
  const head = el('thead');
  const heading = el('tr');
  const headers = [el('th','Property and gate'), ...rows.map(({ grade }) => {
    const th = el('th',grade.name);
    th.append(el('small',(grade.id === 'A' ? 'Incumbent · ' : 'Candidate · ') + grade.supplier), el('small','Selected lot ' + grade.lot));
    return th;
  })];
  headers.forEach(th => th.scope = 'col');
  heading.append(...headers);
  head.append(heading);
  const body = el('tbody');
  function addRow(name, description, cells) {
    const tr = el('tr');
    const label = el('th',name);
    label.scope = 'row';
    if (description) label.append(el('small',description));
    tr.append(label,...cells);
    body.append(tr);
  }
  for (const [key,p] of Object.entries(properties)) {
    const gate = (key === 'viscosity' ? '≤ ' : '≥ ') + project.limits[key] + ' ' + p.unit;
    addRow(p.label + ' · ' + gate, project.conditions[key], rows.map(row => {
      const result = row.results[key];
      const td = el('td');
      if (result.value !== undefined) td.append(el('strong',result.value + ' ' + p.unit),el('br'));
      td.append(pill(result.state));
      for (const item of result.items) {
        const line = el('small');
        line.append(button(item.id, () => openEvidence(item.id), 'source-link'),
          amount(item) + ' ' + p.unit + ' · ' + types[item.type] +
          (result.measured.includes(item) ? '' : item.checked ? ' · outside gate basis' : ' · pending review'));
        td.append(line);
      }
      return td;
    }));
  }
  addRow('Delivered price','USD/kg as supplied', rows.map(row => el('td',formatMoney(row.grade.price))));
  addRow('Active-equivalent cost','USD/kg active at reviewed assay', rows.map(row => el('td',formatMoney(row.cost))));
  addRow('Screening outcome',null,rows.map(row => {
    const cell = el('td');
    cell.append(pill(row.verdict));
    return cell;
  }));
  table.append(head,body);
  get('matrix').replaceChildren(table);
}

function renderSources() {
  const grade = get('grade-filter').value;
  const type = get('type-filter').value;
  const matching = project.evidence.filter(e => (!grade || e.grade === grade) && (!type || e.type === type));
  get('sources').replaceChildren(...matching.map(e => {
    const source = el('article',null,'source');
    const top = el('div',null,'section-title');
    top.append(el('b',e.id + ' · ' + e.file),button('Edit', () => openEvidence(e.id)));
    source.append(top,el('p',e.grade + ' · ' + types[e.type] + ' · ' + e.revision + ' · ' + e.locator,'label'),
      el('p',properties[e.property].label + ' · ' + amount(e) + ' ' + properties[e.property].unit),
      el('p',[e.lot && 'Lot ' + e.lot,e.condition].filter(Boolean).join(' · '),'label'),
      el('blockquote',e.quote),pill(e.checked ? 'Reviewed entry' : 'Pending review'));
    return source;
  }));
  if (!matching.length) get('sources').append(el('p','No evidence matches these filters.'));
}

function renderPlan() {
  const id = get('trial-grade').value;
  const steps = trialPlan(project,id);
  const grade = project.grades.find(g => g.id === id);
  get('plan').replaceChildren(el('h3',grade.name + ' · Lot ' + grade.lot));
  if (!steps.length) get('plan').append(el('p','All configured gates have qualifying evidence. Record the project-level decision before advancing.'));
  for (const step of steps) {
    const task = el('article',null,'task');
    task.append(el('strong',step.property + ' · ' + step.state),el('p', step.action),
      el('p',step.method + ' · ' + step.gate + (step.evidence.length ? ' · Sources ' + step.evidence.join(', ') : ' · No source')));
    get('plan').append(task);
  }
}

function render() {
  const rows = compare(project);
  get('title').textContent = project.title;
  get('application').textContent = project.application;
  get('dataset').textContent = synthetic ? 'SYNTHETIC CASE' : 'EDITED OR IMPORTED CASE';
  const candidates = rows.slice(1);
  const stats = [
    ['Grades compared', rows.length, 'Includes the incumbent'],
    ['Candidates meeting all gates', candidates.filter(row => row.verdict === 'Meets screening criteria').length + ' / ' + candidates.length, 'Uses reviewed lot evidence'],
    ['Source records', project.evidence.length, project.evidence.filter(e => e.checked).length + ' marked reviewed']
  ];
  get('summary').replaceChildren(...stats.map(([label,value,note]) => {
    const card = el('div',null,'stat');
    card.append(el('span',label),el('strong',value),el('small',note));
    return card;
  }));
  const grades = project.grades.map(g => [g.id,g.name]);
  selectOptions(get('grade-filter'),[['','All grades'],...grades]);
  selectOptions(get('type-filter'),[['','All source types'],...Object.entries(types)]);
  selectOptions(get('trial-grade'),grades.slice(1),grades[1][0]);
  get('prompt-box').hidden = true;
  get('prompt').value = '';
  renderMatrix(rows);
  renderSources();
  renderPlan();
}

function update(next, edited = true) {
  validate(next);
  project = next;
  if (edited) synthetic = false;
  render();
}

function field(name, label, value, options = {}) {
  const wrapper = el('label', label, options.wide ? 'wide' : null);
  let input;
  if (options.choices) {
    input = el('select');
    selectOptions(input,options.choices,value);
  } else if (options.multiline) {
    input = el('textarea');
    input.rows = 4;
    input.maxLength = 3000;
    input.value = value ?? '';
  } else {
    input = el('input');
    input.type = options.type ?? 'text';
    if (input.type === 'number') {
      input.step = 'any';
      input.min = 0;
    }
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value ?? '';
  }
  input.name = name;
  wrapper.append(input);
  return wrapper;
}

function openEditor(title, fields, apply, removeId) {
  get('dialog-title').textContent = title;
  get('editor-fields').replaceChildren(...fields);
  get('editor-error').hidden = true;
  get('remove').hidden = !removeId;
  get('remove').dataset.id = removeId ?? '';
  saveEditor = apply;
  get('dialog').showModal();
}

function grid(...fields) {
  const container = el('div',null,'fields three');
  container.append(...fields);
  return container;
}

function openEvidence(id) {
  const existing = project.evidence.find(item => item.id === id);
  const source = existing ?? { grade: project.grades[1].id, property: 'active',type: 'coa' };
  const fields = grid(
    field('grade','Grade',source.grade,{ choices: project.grades.map(g => [g.id,g.name]) }),
    field('property','Property',source.property,{ choices: Object.entries(properties).map(([k,p]) => [k,p.label + ' (' + p.unit + ')']) }),
    field('type','Document type',source.type,{ choices: Object.entries(types) }),
    field('low','Value or lower bound',source.low,{ type:'number' }),
    field('high','Upper bound (blank for single value)',existing && source.high !== source.low ? source.high : null,{ type:'number' }),
    field('lot','Lot (required for CoA/lab)',source.lot),
    field('condition','Method or conditions',source.condition),
    field('file','Source title',source.file),
    field('revision','Revision',source.revision),
    field('locator','Page, section or row',source.locator),
    field('quote','Source excerpt',source.quote,{ multiline:true,wide:true }),
    field('checked','Reviewed against source',source.checked,{ type:'checkbox' })
  );
  openEditor(existing ? 'Edit ' + id : 'Add source evidence',[fields],form => {
    const next = structuredClone(project);
    const fields = Object.fromEntries(form);
    const top = Number(fields.high === '' ? fields.low : fields.high);
    const entry = { ...fields, id: id ?? 'E' + String(1 + Math.max(0,...project.evidence.map(e => Number(e.id.slice(1))))).padStart(2,'0'),
      low: fields.low === '' ? NaN : Number(fields.low), high: top, checked: form.has('checked') };
    next.evidence = existing ? next.evidence.map(e => e.id === id ? entry : e) : [...next.evidence,entry];
    update(next);
  },id);
}

function openCase() {
  const caseFields = grid(field('title','Case name',project.title),field('application','Application',project.application));
  const gateFields = grid(...Object.entries(properties).flatMap(([key,p]) => [
    field(key,'Gate · ' + p.label + ' (' + p.unit + ')',project.limits[key],{type:'number'}),
    field(key + '-method','Method · ' + p.label,project.conditions[key])
  ]));
  const records = prefixes.map(id => {
    const grade = project.grades.find(g => g.id === id);
    const group = el('fieldset');
    group.append(el('legend',id === 'A' ? 'Incumbent' : 'Candidate ' + id + (grade ? '' : ' (optional)')),
      grid(field(id+'name','Grade',grade?.name),field(id+'supplier','Supplier',grade?.supplier),
        field(id+'lot','Selected lot',grade?.lot),field(id+'price','Delivered USD/kg',grade?.price,{type:'number'})));
    return group;
  });
  openEditor('Edit the screening case',[caseFields,gateFields,...records],form => {
    const next = structuredClone(project);
    next.title = form.get('title');
    next.application = form.get('application');
    for (const key of Object.keys(properties)) {
      next.limits[key] = form.get(key) === '' ? NaN : Number(form.get(key));
      next.conditions[key] = form.get(key + '-method');
    }
    next.grades = prefixes.flatMap(id => {
      const name = form.get(id+'name');
      const supplier = form.get(id+'supplier');
      const lot = form.get(id+'lot');
      const price = form.get(id+'price');
      if (id !== 'A' && [name,supplier,lot,price].every(value => value === '')) return [];
      return [{ id,name,supplier,lot,price:price === '' ? null : Number(price) }];
    });
    if (next.evidence.some(e => !next.grades.some(grade => grade.id === e.grade))) throw new Error('Remove evidence assigned to the grade before removing the grade.');
    update(next);
  });
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text],{ type }));
  const link = el('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

get('editor').addEventListener('submit',event => {
  event.preventDefault();
  try {
    saveEditor(new FormData(event.currentTarget));
    get('dialog').close();
    show('Changes saved in the workspace.');
  } catch (error) {
    get('editor-error').textContent = error.message;
    get('editor-error').hidden = false;
  }
});
get('remove').addEventListener('click',() => {
  update({...project,evidence:project.evidence.filter(e => e.id !== get('remove').dataset.id)});
  get('dialog').close();
  show('Evidence removed from the current workspace.');
});
get('close').addEventListener('click',() => get('dialog').close());
for (const control of document.querySelectorAll('[data-view]')) control.addEventListener('click', () => showView(control.dataset.view));
for (const id of ['grade-filter','type-filter']) get(id).addEventListener('change',renderSources);
get('trial-grade').addEventListener('change',renderPlan);
get('add').addEventListener('click',() => openEvidence());
get('settings').addEventListener('click',openCase);
get('reset').addEventListener('click',() => {
  if (!synthetic && !window.confirm('Replace the current workspace with the synthetic demo?')) return;
  synthetic = true;
  update(structuredClone(sample),false);
  show('Synthetic case reset.');
});
get('save').addEventListener('click',() => download('formulation-project.json',JSON.stringify(project,null,2),'application/json'));
get('csv').addEventListener('click',() => download('formulation-comparison.csv','\uFEFF'+comparisonCsv(project),'text/csv;charset=utf-8'));
get('load').addEventListener('click',() => get('import').click());
get('import').addEventListener('change', async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  try {
    if (file.size > 1500000) throw new Error('Project file exceeds 1.5 MB.');
    const next = validate(JSON.parse(await file.text()));
    if (!synthetic && !window.confirm('Replace the current workspace with the imported project?')) return;
    update(next);
    show('Project imported.');
  } catch (error) {
    show('Import unsuccessful. ' + error.message);
  } finally {
    input.value = '';
  }
});
get('brief-export').addEventListener('click',() => {
  const id = get('trial-grade').value;
  const grade = project.grades.find(g => g.id === id);
  const plan = trialPlan(project,id);
  const steps = plan.flatMap(step => ['- ' + step.property + ' · ' + step.state, '  ' + step.action,
    '  ' + step.method + ' · Gate ' + step.gate + ' · Evidence ' + (step.evidence.join(', ') || 'none')]);
  const ids = new Set(plan.flatMap(step => step.evidence));
  const sources = project.evidence.filter(e => ids.has(e.id)).map(e => '- ' + e.id + ' · ' + e.file + ' · ' + e.revision + ' · ' + e.locator + '\n  ' + e.quote);
  const brief = [project.title,project.application,synthetic ? 'Synthetic demo data' : 'User workspace data',
    'Candidate ' + grade.name + ' · ' + grade.supplier + ' · Lot ' + grade.lot,
    'Incumbent ' + project.grades[0].name + ' · Lot ' + project.grades[0].lot,
    '', 'Follow-up measurements',...(steps.length ? steps : ['All configured screening gates have qualifying evidence.']),
    '', 'Source references',...sources].join('\n');
  download('formulation-trial-brief.txt',brief,'text/plain;charset=utf-8');
});
get('make-prompt').addEventListener('click',() => {
  get('prompt').value = reviewPacket(project);
  get('prompt-box').hidden = false;
  get('prompt').focus();
});
get('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(get('prompt').value);
    show('Prompt copied.');
  } catch {
    get('prompt').select();
    show('Prompt selected. Use your device’s copy command.');
  }
});
render();
