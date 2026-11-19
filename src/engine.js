/** Pure FCFS simulation. See CONTRACT.json. No I/O or input mutation. */

const SCHEMA_VERSION = 1;
const MIN_SERVERS = 1;
const MAX_SERVERS = 16;
const MAX_ARRIVALS = 200;
const MIN_ARRIVAL = 0;
const MAX_ARRIVAL = 100000;
const MIN_DURATION = 1;
const MAX_DURATION = 10000;
const MAX_ID_LENGTH = 48;

function isPlainRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAsciiAlnum(code) {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isValidId(id) {
  const len = id.length;
  if (len < 1 || len > MAX_ID_LENGTH) {
    return false;
  }
  const first = id.charCodeAt(0);
  if (!isAsciiAlnum(first)) {
    return false;
  }
  for (let i = 1; i < len; i++) {
    const code = id.charCodeAt(i);
    if (!isAsciiAlnum(code) && code !== 45 && code !== 95) {
      return false;
    }
  }
  return true;
}

function validateBoundedInt(value, minVal, maxVal) {
  if (typeof value !== 'number') {
    throw new TypeError('Expected integer field');
  }
  if (!Number.isSafeInteger(value) || value < minVal || value > maxVal) {
    throw new RangeError('Integer field out of range');
  }
  return value === 0 ? 0 : value;
}

function compareQueueItems(a, b) {
  if (a.arrival !== b.arrival) {
    return a.arrival - b.arrival;
  }
  return a.index - b.index;
}

function roundHalfUp(numerator, denominator) {
  if (denominator === 0) {
    return 0;
  }
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

function parseAndValidate(document) {
  if (!isPlainRecord(document)) {
    throw new TypeError('Document must be a plain object');
  }
  const docKeys = Object.keys(document);
  if (
    docKeys.length !== 3 ||
    !docKeys.includes('schemaVersion') ||
    !docKeys.includes('servers') ||
    !docKeys.includes('arrivals')
  ) {
    throw new TypeError('Document must have exact schema keys');
  }

  const rawVersion = document.schemaVersion;
  if (typeof rawVersion !== 'number') {
    throw new TypeError('schemaVersion must be a number');
  }
  if (!Number.isSafeInteger(rawVersion) || rawVersion !== SCHEMA_VERSION) {
    throw new RangeError('Unsupported schemaVersion');
  }

  const servers = validateBoundedInt(document.servers, MIN_SERVERS, MAX_SERVERS);

  const rawArrivals = document.arrivals;
  if (!Array.isArray(rawArrivals)) {
    throw new TypeError('arrivals must be an array');
  }
  const arrivalCount = rawArrivals.length;
  if (arrivalCount > MAX_ARRIVALS) {
    throw new RangeError('Too many arrivals');
  }
  const arrKeys = Object.keys(rawArrivals);
  if (arrKeys.length !== arrivalCount) {
    throw new TypeError('Arrivals array must be dense');
  }

  const seenIds = new Set();
  const queue = [];

  for (let i = 0; i < arrivalCount; i++) {
    if (arrKeys[+i] !== String(i) || !Object.hasOwn(rawArrivals, i)) {
      throw new TypeError('Arrivals array must be dense');
    }
    const rawItem = rawArrivals[+i];
    if (!isPlainRecord(rawItem)) {
      throw new TypeError('Each arrival must be a plain object');
    }
    const itemKeys = Object.keys(rawItem);
    if (
      itemKeys.length !== 3 ||
      !itemKeys.includes('id') ||
      !itemKeys.includes('arrival') ||
      !itemKeys.includes('duration')
    ) {
      throw new TypeError('Each arrival must have exact keys');
    }

    const id = rawItem.id;
    if (typeof id !== 'string') {
      throw new TypeError('Arrival id must be a string');
    }
    if (!isValidId(id)) {
      throw new RangeError('Invalid arrival id format');
    }
    if (seenIds.has(id)) {
      throw new RangeError('Duplicate arrival id');
    }
    seenIds.add(id);

    const arrival = validateBoundedInt(rawItem.arrival, MIN_ARRIVAL, MAX_ARRIVAL);
    const duration = validateBoundedInt(rawItem.duration, MIN_DURATION, MAX_DURATION);

    queue.push({
      id: id,
      arrival: arrival,
      duration: duration,
      index: i
    });
  }

  return {
    servers: servers,
    queue: queue
  };
}

export function simulate(document) {
  const parsed = parseAndValidate(document);
  const servers = parsed.servers;
  const queue = parsed.queue;
  const count = queue.length;

  queue.sort(compareQueueItems);

  const serverAvailable = [];
  for (let s = 0; s < servers; s++) {
    serverAvailable.push(0);
  }

  const jobs = [];
  let totalWait = 0;
  let maxWait = 0;
  let waited = 0;
  let serviceMinutes = 0;
  let elapsedMinutes = 0;

  for (let i = 0; i < count; i++) {
    const item = queue[+i];
    const arrival = item.arrival;
    const duration = item.duration;

    let chosenIndex = -1;
    for (let s = 0; s < servers; s++) {
      if (serverAvailable[+s] <= arrival) {
        chosenIndex = s;
        break;
      }
    }

    if (chosenIndex === -1) {
      chosenIndex = 0;
      let earliestAvailable = serverAvailable[0];
      for (let s = 1; s < servers; s++) {
        const candidateAvailable = serverAvailable[+s];
        if (candidateAvailable < earliestAvailable) {
          earliestAvailable = candidateAvailable;
          chosenIndex = s;
        }
      }
    }

    const availableAt = serverAvailable[+chosenIndex];
    const start = arrival >= availableAt ? arrival : availableAt;
    const end = start + duration;
    const wait = start - arrival;

    serverAvailable[+chosenIndex] = end;

    totalWait += wait;
    if (wait > maxWait) {
      maxWait = wait;
    }
    if (wait > 0) {
      waited += 1;
    }
    serviceMinutes += duration;
    if (end > elapsedMinutes) {
      elapsedMinutes = end;
    }

    jobs.push({
      id: item.id,
      arrival: arrival,
      duration: duration,
      server: chosenIndex + 1,
      start: start,
      end: end,
      wait: wait
    });
  }

  const capacity = servers * elapsedMinutes;
  const idleMinutes = capacity - serviceMinutes;
  const utilizationBasisPoints = roundHalfUp(serviceMinutes * 10000, capacity);
  const meanWaitHundredths = roundHalfUp(totalWait * 100, count);

  return {
    schemaVersion: SCHEMA_VERSION,
    status: 'complete',
    servers: servers,
    jobs: jobs,
    summary: {
      arrivals: count,
      totalWait: totalWait,
      maxWait: maxWait,
      waited: waited,
      serviceMinutes: serviceMinutes,
      elapsedMinutes: elapsedMinutes,
      idleMinutes: idleMinutes,
      utilizationBasisPoints: utilizationBasisPoints,
      meanWaitHundredths: meanWaitHundredths
    }
  };
}
