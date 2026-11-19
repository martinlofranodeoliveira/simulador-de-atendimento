/** Browser-side scenario boundary. No DOM, engine, network or storage access. */
export const MAX_FILE_BYTES = 262144;
// JavaScript's `$` also matches before a final newline; require the actual end.
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}(?![\s\S])/;

function closedObject(value, keys, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label}: informe um objeto JSON.`);
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError(`${label}: objeto inválido.`);
  }
  const entries = Object.getOwnPropertyDescriptors(value);
  const ownKeys = Reflect.ownKeys(entries);
  if (ownKeys.length !== keys.length || ownKeys.some((key) => typeof key !== 'string' || !keys.includes(key))) {
    throw new TypeError(`${label}: campos diferentes do formato esperado.`);
  }
  for (const key of keys) {
    if (!Object.hasOwn(entries, key) || !Object.hasOwn(entries[key], 'value')) {
      throw new TypeError(`${label}: campo ausente ou accessor não permitido.`);
    }
  }
}

function integer(value, minimum, maximum, label) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${label}: use um número inteiro entre ${minimum} e ${maximum}.`);
  }
}

export function validateScenario(value) {
  closedObject(value, ['schemaVersion', 'servers', 'arrivals'], 'Cenário');
  if (value.schemaVersion !== 1) throw new RangeError('Versão do cenário não suportada. Use schemaVersion 1.');
  integer(value.servers, 1, 16, 'Atendentes');
  if (!Array.isArray(value.arrivals) || value.arrivals.length > 200) {
    throw new RangeError('Chegadas: use uma lista com até 200 atendimentos.');
  }
  const ids = new Set();
  const arrivals = [];
  for (let index = 0; index < value.arrivals.length; index += 1) {
    if (!Object.hasOwn(value.arrivals, index)) throw new TypeError('Chegadas: a lista não pode ter posições vazias.');
    const row = value.arrivals[index];
    closedObject(row, ['id', 'arrival', 'duration'], `Atendimento ${index + 1}`);
    if (typeof row.id !== 'string' || !ID.test(row.id)) {
      throw new TypeError(`Atendimento ${index + 1}: identificador inválido. Use de 1 a 48 letras sem acento, números, hífen ou sublinhado; comece com letra ou número.`);
    }
    if (ids.has(row.id)) throw new RangeError(`Identificador repetido: ${row.id}. Use um identificador único por atendimento.`);
    integer(row.arrival, 0, 100000, `Chegada de ${row.id}`);
    integer(row.duration, 1, 10000, `Duração de ${row.id}`);
    ids.add(row.id);
    arrivals.push({id: row.id, arrival: row.arrival, duration: row.duration});
  }
  return {schemaVersion: 1, servers: value.servers, arrivals};
}

export function parseScenario(text, bytes) {
  if (typeof text !== 'string') throw new TypeError('O arquivo precisa conter texto JSON.');
  const actualBytes = new TextEncoder().encode(text).byteLength;
  const measuredBytes = bytes === undefined ? actualBytes : bytes;
  if (!Number.isSafeInteger(measuredBytes) || measuredBytes < 0 || measuredBytes > MAX_FILE_BYTES || actualBytes > MAX_FILE_BYTES) {
    throw new RangeError('O arquivo deve ter no máximo 256 KiB.');
  }
  let value;
  try { value = JSON.parse(text); }
  catch { throw new TypeError('Não foi possível ler o JSON. Confira o formato do arquivo.'); }
  return validateScenario(value);
}

export function exampleScenario() {
  return {
    schemaVersion: 1,
    servers: 2,
    arrivals: [
      {id: 'P01', arrival: 0, duration: 8},
      {id: 'P02', arrival: 0, duration: 5},
      {id: 'P03', arrival: 2, duration: 7},
      {id: 'P04', arrival: 4, duration: 4},
      {id: 'P05', arrival: 6, duration: 10},
      {id: 'P06', arrival: 8, duration: 6},
      {id: 'P07', arrival: 8, duration: 5},
      {id: 'P08', arrival: 12, duration: 8}
    ]
  };
}

export function nextArrivalId(arrivals) {
  const used = new Set(arrivals.map((row) => row.id));
  for (let number = 1; number <= 201; number += 1) {
    const id = `P${String(number).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
  throw new RangeError('Não há espaço para outro atendimento.');
}

const numbers = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
export function decimalHundredths(value) { return numbers.format(value / 100); }
export function minutes(value) { return `${numbers.format(value)} min`; }
