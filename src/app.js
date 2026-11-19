import {simulate} from './engine.js';
import {validateScenario, parseScenario, exampleScenario, nextArrivalId, decimalHundredths, minutes, MAX_FILE_BYTES} from './scenario.js';

const byId = (id) => document.getElementById(id);
const elements = Object.fromEntries([
  'scenario-form', 'servers', 'arrivals-body', 'arrival-count', 'empty-arrivals', 'add-arrival',
  'simulate-button', 'notice', 'error', 'result-heading', 'result-caption', 'result-state',
  'result-placeholder', 'results', 'average-wait', 'max-wait', 'waited', 'utilization',
  'timeline', 'results-body', 'details-caption', 'compare-servers', 'compare-button',
  'comparison-result', 'import-file', 'import-button', 'export-button', 'reset-button',
  'print-button', 'export-report', 'detail-panel'
].map((id) => [id, byId(id)]));
let currentScenario = null;
let currentResult = null;
let comparison = null;
let dirty = false;
let importEpoch = 0;
let rowSequence = 0;

function text(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function message(target, content) {
  const element = elements[target];
  if (element.textContent !== content) element.textContent = content;
  element.hidden = !content;
}

function clearMessages() { message('error', ''); message('notice', ''); }

function friendlyError(error) {
  if (error instanceof TypeError || error instanceof RangeError) return error.message.slice(0, 450);
  return 'O motor de simulação não conseguiu calcular este cenário. Nenhum resultado foi criado. Confira a instalação e tente novamente.';
}

function inputFor(rowKey, field, value, options) {
  const cell = document.createElement('td');
  const id = `${rowKey}-${field}`;
  const label = text('label', `${options.label} do atendimento ${value.id}`, 'visually-hidden');
  label.htmlFor = id;
  const input = document.createElement('input');
  input.id = id;
  input.dataset.field = field;
  input.name = id;
  input.type = options.type;
  input.value = value[field];
  input.required = true;
  if (field === 'id') {
    input.maxLength = 48;
    input.pattern = '[A-Za-z0-9][A-Za-z0-9_-]{0,47}';
    input.autocomplete = 'off';
    input.spellcheck = false;
  } else {
    input.min = options.min;
    input.max = options.max;
    input.step = '1';
    input.inputMode = 'numeric';
  }
  cell.append(label, input);
  return cell;
}

function makeRow(value) {
  const row = document.createElement('tr');
  const rowKey = `arrival-${rowSequence++}`;
  row.append(
    inputFor(rowKey, 'id', value, {label: 'Identificador', type: 'text'}),
    inputFor(rowKey, 'arrival', value, {label: 'Chegada em minutos', type: 'number', min: '0', max: '100000'}),
    inputFor(rowKey, 'duration', value, {label: 'Duração em minutos', type: 'number', min: '1', max: '10000'})
  );
  const action = document.createElement('td');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'remove-button';
  remove.dataset.action = 'remove';
  remove.setAttribute('aria-label', `Remover atendimento ${value.id}`);
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 20 20');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M5 5l10 10M15 5L5 15');
  icon.append(path);
  remove.append(icon);
  action.append(remove);
  row.append(action);
  return row;
}

function updateCount() {
  const count = elements['arrivals-body'].children.length;
  elements['arrival-count'].textContent = `${count} de 200`;
  elements['empty-arrivals'].hidden = count !== 0;
  elements['add-arrival'].disabled = count >= 200;
}

function renderScenario(value) {
  const fragment = document.createDocumentFragment();
  for (const arrival of value.arrivals) fragment.append(makeRow(arrival));
  elements['arrivals-body'].replaceChildren(fragment);
  elements.servers.value = value.servers;
  updateCount();
}

function readScenario() {
  const arrivals = [...elements['arrivals-body'].children].map((row) => ({
    id: row.querySelector('[data-field="id"]').value,
    arrival: row.querySelector('[data-field="arrival"]').valueAsNumber,
    duration: row.querySelector('[data-field="duration"]').valueAsNumber
  }));
  return validateScenario({schemaVersion: 1, servers: elements.servers.valueAsNumber, arrivals});
}

function markDirty() {
  dirty = true;
  importEpoch += 1;
  comparison = null;
  elements['comparison-result'].replaceChildren();
  elements['comparison-result'].hidden = true;
  elements['compare-button'].disabled = true;
  elements['print-button'].disabled = true;
  elements['export-report'].disabled = true;
  if (currentResult) {
    elements['result-state'].textContent = 'Atualize a simulação';
    elements['result-state'].className = 'state-tag stale';
    elements['result-caption'].textContent = 'Resultado anterior. Selecione Simular para aplicar as alterações.';
  }
}

function svgElement(tag, attributes = {}, content) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (content !== undefined) element.textContent = String(content);
  return element;
}

function drawTimeline(result) {
  const width = 760;
  const left = 92;
  const right = 25;
  const top = 38;
  const laneHeight = 43;
  const height = top + result.servers * laneHeight + 35;
  const horizon = Math.max(result.summary.elapsedMinutes, 1);
  const availableWidth = width - left - right;
  const position = (minute) => left + (minute / horizon) * availableWidth;
  const svg = svgElement('svg', {viewBox: `0 0 ${width} ${height}`, class: 'timeline', role: 'img', 'aria-labelledby': 'timeline-title timeline-description'});
  svg.append(svgElement('title', {id: 'timeline-title'}, 'Linha do tempo dos atendimentos'));
  svg.append(svgElement('desc', {id: 'timeline-description'}, `${result.jobs.length} atendimentos em ${result.servers} atendentes. Observação do minuto zero ao minuto ${result.summary.elapsedMinutes}. A tabela abaixo contém todos os horários e tempos de espera.`));
  if (result.jobs.length === 0) {
    svg.setAttribute('viewBox', `0 0 ${width} 90`);
    svg.append(svgElement('text', {x: 24, y: 48}, 'Sem atendimentos neste cenário. Nenhum intervalo de tempo foi simulado.'));
    elements.timeline.replaceChildren(svg);
    return;
  }
  for (let tick = 0; tick <= 6; tick += 1) {
    const minute = Math.round((horizon * tick) / 6);
    const x = position(minute);
    svg.append(svgElement('line', {x1: x, x2: x, y1: 27, y2: height - 25, class: 'gridline'}));
    svg.append(svgElement('text', {x, y: 17, 'text-anchor': 'middle'}, minute));
  }
  for (let server = 1; server <= result.servers; server += 1) {
    const y = top + (server - 1) * laneHeight;
    svg.append(svgElement('text', {x: left - 11, y: y + 19, 'text-anchor': 'end', class: 'server-label'}, `Atend. ${server}`));
    svg.append(svgElement('rect', {x: left, y, width: availableWidth, height: 28, rx: 4, class: 'lane'}));
  }
  for (const job of result.jobs) {
    const y = top + (job.server - 1) * laneHeight;
    const x = position(job.start);
    const blockWidth = Math.max(1, position(job.end) - x);
    const group = svgElement('g');
    group.append(svgElement('title', {}, `${job.id}: atendente ${job.server}, chegada ${job.arrival}, início ${job.start}, fim ${job.end}, espera ${job.wait} minutos.`));
    if (job.wait > 0) group.append(svgElement('line', {x1: position(job.arrival), x2: x, y1: y + 14, y2: y + 14, class: 'wait-line'}));
    group.append(svgElement('rect', {x, y, width: blockWidth, height: 28, rx: 4, class: `timeline-job job-${(job.server - 1) % 6}`}));
    if (blockWidth > 27) {
      const maxChars = Math.max(1, Math.floor((blockWidth - 9) / 7));
      const label = job.id.length <= maxChars ? job.id : `${job.id.slice(0, Math.max(1, maxChars - 1))}…`;
      group.append(svgElement('text', {x: x + blockWidth / 2, y: y + 18, 'text-anchor': 'middle', class: 'job-label'}, label));
    }
    svg.append(group);
  }
  svg.append(svgElement('text', {x: width - right, y: height - 5, 'text-anchor': 'end'}, 'minutos desde o início'));
  elements.timeline.replaceChildren(svg);
}

function renderDetails(result) {
  const fragment = document.createDocumentFragment();
  for (const job of result.jobs) {
    const row = document.createElement('tr');
    for (const value of [job.id, job.arrival, job.server, job.start, job.end, `${job.wait} min`]) row.append(text('td', value));
    fragment.append(row);
  }
  elements['results-body'].replaceChildren(fragment);
  elements['details-caption'].textContent = result.jobs.length === 0 ? 'Cenário vazio, sem atendimentos.' : `${result.jobs.length} atendimentos, por chegada e ordem original em caso de empate.`;
}

function renderResult(scenario, result) {
  currentScenario = scenario;
  currentResult = result;
  dirty = false;
  comparison = null;
  elements['comparison-result'].replaceChildren();
  elements['comparison-result'].hidden = true;
  elements['result-placeholder'].hidden = true;
  elements.results.hidden = false;
  elements['result-state'].textContent = 'Cenário simulado';
  elements['result-state'].className = 'state-tag ready';
  elements['result-caption'].textContent = `${result.jobs.length} atendimentos · ${result.servers} ${result.servers === 1 ? 'atendente' : 'atendentes'} · ${result.summary.elapsedMinutes} minutos de observação`;
  elements['average-wait'].textContent = `${decimalHundredths(result.summary.meanWaitHundredths)} min`;
  elements['max-wait'].textContent = minutes(result.summary.maxWait);
  elements.waited.textContent = `${result.summary.waited} de ${result.summary.arrivals}`;
  elements.utilization.textContent = `${decimalHundredths(result.summary.utilizationBasisPoints)}%`;
  elements['compare-button'].disabled = false;
  elements['print-button'].disabled = false;
  elements['export-report'].disabled = false;
  drawTimeline(result);
  renderDetails(result);
}

function clearResult() {
  currentScenario = null;
  currentResult = null;
  comparison = null;
  elements.results.hidden = true;
  elements['result-placeholder'].hidden = false;
  elements['result-state'].className = 'state-tag';
  elements['result-state'].textContent = 'Sem resultado';
  elements['result-caption'].textContent = 'A simulação não foi concluída. Nenhum resultado foi substituído por dados genéricos.';
}

function calculate(value) {
  const scenario = validateScenario(value);
  const result = simulate(scenario);
  if (!result || result.schemaVersion !== 1 || result.status !== 'complete' || result.servers !== scenario.servers || !Array.isArray(result.jobs) || result.jobs.length !== scenario.arrivals.length || !result.summary) {
    throw new Error('INVALID_SIMULATION_RESULT');
  }
  return {scenario, result};
}

function simulateForm(focus = false) {
  clearMessages();
  if (!elements['scenario-form'].reportValidity()) return;
  try {
    const {scenario, result} = calculate(readScenario());
    renderResult(scenario, result);
    message('notice', 'Simulação concluída. Explore a linha do tempo e compare outra capacidade.');
    if (focus) elements['result-heading'].focus();
  } catch (error) {
    clearResult();
    message('error', friendlyError(error));
  }
}

function downloadJSON(filename, value) {
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

elements['scenario-form'].addEventListener('submit', (event) => { event.preventDefault(); simulateForm(true); });
elements['scenario-form'].addEventListener('input', (event) => {
  if (event.target === elements['import-file']) return;
  markDirty();
  const row = event.target.closest('tr');
  if (row && event.target.dataset.field === 'id') {
    const id = event.target.value || 'sem identificador';
    row.querySelector('button').setAttribute('aria-label', `Remover atendimento ${id}`);
    for (const label of row.querySelectorAll('label')) {
      const input = document.getElementById(label.htmlFor);
      const name = {id: 'Identificador', arrival: 'Chegada em minutos', duration: 'Duração em minutos'}[input.dataset.field];
      label.textContent = `${name} do atendimento ${id}`;
    }
  }
});

elements['add-arrival'].addEventListener('click', () => {
  if (elements['arrivals-body'].children.length >= 200) return;
  const values = [...elements['arrivals-body'].querySelectorAll('[data-field="id"]')].map((input) => ({id: input.value}));
  const row = makeRow({id: nextArrivalId(values), arrival: 0, duration: 5});
  elements['arrivals-body'].append(row);
  updateCount();
  markDirty();
  row.querySelector('input').focus();
});

elements['arrivals-body'].addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="remove"]');
  if (!button) return;
  const row = button.closest('tr');
  const focus = row.nextElementSibling?.querySelector('input') ?? row.previousElementSibling?.querySelector('input') ?? elements['add-arrival'];
  row.remove();
  updateCount();
  markDirty();
  focus.focus();
});

elements['compare-button'].addEventListener('click', () => {
  if (!currentResult || dirty) return;
  clearMessages();
  if (!elements['compare-servers'].reportValidity()) return;
  try {
    const {scenario, result} = calculate({...currentScenario, servers: elements['compare-servers'].valueAsNumber});
    comparison = {scenario, result};
    const difference = currentResult.summary.meanWaitHundredths - result.summary.meanWaitHundredths;
    const delta = difference > 0 ? `${decimalHundredths(difference)} min a menos` : difference < 0 ? `${decimalHundredths(-difference)} min a mais` : 'o mesmo tempo';
    const first = document.createElement('p');
    first.append(text('strong', `${scenario.servers} ${scenario.servers === 1 ? 'atendente' : 'atendentes'}: `), document.createTextNode(`espera média de ${decimalHundredths(result.summary.meanWaitHundredths)} min (${delta}).`));
    const second = text('p', `Maior espera: ${result.summary.maxWait} min. Ocupação: ${decimalHundredths(result.summary.utilizationBasisPoints)}%. Fim do cenário: minuto ${result.summary.elapsedMinutes}.`);
    elements['comparison-result'].replaceChildren(first, second);
    elements['comparison-result'].hidden = false;
  } catch (error) { message('error', friendlyError(error)); }
});

elements['import-button'].addEventListener('click', () => elements['import-file'].click());
elements['import-file'].addEventListener('change', async () => {
  const file = elements['import-file'].files[0];
  elements['import-file'].value = '';
  if (!file) return;
  const epoch = ++importEpoch;
  clearMessages();
  try {
    if (file.size > MAX_FILE_BYTES) throw new RangeError('O arquivo deve ter no máximo 256 KiB.');
    const buffer = await file.arrayBuffer();
    let content;
    try { content = new TextDecoder('utf-8', {fatal: true}).decode(buffer); }
    catch { throw new TypeError('O arquivo precisa usar texto UTF-8 válido.'); }
    const value = parseScenario(content, buffer.byteLength);
    const {scenario, result} = calculate(value);
    if (epoch !== importEpoch) {
      message('notice', 'A importação foi cancelada porque o cenário mudou. Selecione o arquivo novamente para importar.');
      return;
    }
    renderScenario(scenario);
    renderResult(scenario, result);
    message('notice', 'Cenário importado e simulado. O arquivo original não foi alterado.');
    elements['result-heading'].focus();
  } catch (error) { message('error', `${friendlyError(error)} Seu cenário foi preservado.`); }
});

elements['export-button'].addEventListener('click', () => {
  clearMessages();
  if (!elements['scenario-form'].reportValidity()) return;
  try { downloadJSON('cenario-atendimento.json', readScenario()); message('notice', 'Cenário exportado em JSON. Guarde o arquivo para abri-lo depois.'); }
  catch (error) { message('error', friendlyError(error)); }
});

elements['reset-button'].addEventListener('click', () => {
  importEpoch += 1;
  const example = exampleScenario();
  renderScenario(example);
  simulateForm();
  elements['reset-button'].closest('details').open = false;
  if (currentResult) message('notice', 'Exemplo fictício restaurado e simulado.');
});

elements['print-button'].addEventListener('click', () => {
  if (!currentResult || dirty) return;
  elements['detail-panel'].open = true;
  window.print();
});

elements['export-report'].addEventListener('click', () => {
  if (!currentResult || dirty) return;
  downloadJSON('relatorio-atendimento.json', {schemaVersion: 1, kind: 'simulation-report', simulationOnly: true, scenario: currentScenario, result: currentResult, comparison});
  message('notice', 'Relatório exportado. Inclui o cenário, o resultado e a comparação exibida, quando houver.');
});

renderScenario(exampleScenario());
simulateForm();
