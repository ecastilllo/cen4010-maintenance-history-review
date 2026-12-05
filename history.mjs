// Fictional issue records with the same core fields as the workplace workflow.
export const equipment = [
  { id: 'AH-01', name: 'Air Handler A' },
  { id: 'PU-02', name: 'Water Circulation Pump' },
  { id: 'FN-03', name: 'Exhaust Fan' },
];

export const incidents = [
  { id: 'ISS-101', asset: 'AH-01', date: '2026-08-18', symptom: 'Intermittent airflow and rattling near the intake.', finding: 'The intake filter frame was loose.', action: 'A technician secured the filter frame and recorded normal airflow.' },
  { id: 'ISS-102', asset: 'AH-01', date: '2026-09-08', symptom: 'Low airflow and a dirty filter indicator.', finding: 'The filter was loaded with dust.', action: 'A technician replaced the filter and recorded the pressure reading.' },
  { id: 'ISS-103', asset: 'AH-01', date: '2026-10-11', symptom: 'Temperature display blank at startup.', finding: 'The display connector was disconnected.', action: 'A technician reseated the connector and verified the display.' },
  { id: 'ISS-201', asset: 'PU-02', date: '2026-09-15', symptom: 'Rattling and intermittent flow during startup.', finding: 'Air was documented in the circuit.', action: 'A technician followed the equipment procedure and recorded stable flow.' },
  { id: 'ISS-202', asset: 'PU-02', date: '2026-10-13', symptom: 'Leak near the coupling and low delivery pressure.', finding: 'The shaft seal showed wear.', action: 'A technician replaced the seal and recorded a leak check.' },
];

const ignored = new Set(['a', 'an', 'and', 'at', 'during', 'for', 'in', 'is', 'near', 'of', 'on', 'the', 'to', 'with']);
const tokenize = (value) => (value.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((term) => !ignored.has(term));

function frequencies(terms) {
  const counts = new Map();
  for (const term of terms) counts.set(term, (counts.get(term) ?? 0) + 1);
  return counts;
}

// Fit inverse document frequency to the demo corpus, then rank by cosine similarity.
export function createHistorySearch(assets, records) {
  const documents = records.map((record) => ({ record, terms: frequencies(tokenize(record.symptom)) }));
  const documentCounts = frequencies(documents.flatMap(({ terms }) => [...terms.keys()]));

  function vector(terms) {
    return new Map([...terms].map(([term, count]) => [
      term, (1 + Math.log(count)) * (1 + Math.log((1 + documents.length) / (1 + (documentCounts.get(term) ?? 0)))),
    ]));
  }

  const magnitude = (weights) => Math.hypot(...weights.values());
  const indexed = documents.map(({ record, terms }) => ({ record, weights: vector(terms) }));

  return (asset, symptom) => {
    if (!assets.some(({ id }) => id === asset)) return { kind: 'invalid', matches: [] };
    if (typeof symptom !== 'string' || symptom.length > 300) return { kind: 'invalid', matches: [] };
    const query = vector(frequencies(tokenize(symptom)));
    if (!query.size) return { kind: 'invalid', matches: [] };
    const relevant = indexed.filter(({ record }) => record.asset === asset);
    if (!relevant.length) return { kind: 'no-history', matches: [] };

    const matches = relevant.map(({ record, weights }) => {
      const terms = [...weights.keys()].filter((term) => query.has(term));
      const dot = terms.reduce((sum, term) => sum + weights.get(term) * query.get(term), 0);
      const score = dot ? dot / (magnitude(weights) * magnitude(query)) : 0;
      return { record, terms, score };
    }).filter(({ terms, score }) => terms.length >= 2 && score >= 0.25)
      .sort((a, b) => b.score - a.score || b.record.date.localeCompare(a.record.date) || a.record.id.localeCompare(b.record.id))
      .slice(0, 3);

    return { kind: matches.length ? 'matches' : 'weak-evidence', matches };
  };
}

export function reviewMatch(result, recordId, decision) {
  if (!['relevant', 'dismissed'].includes(decision)) throw new Error('Invalid review decision');
  if (result.kind !== 'matches' || !result.matches.some(({ record }) => record.id === recordId)) {
    throw new Error('Review requires a displayed source record');
  }
  return { recordId, decision };
}
