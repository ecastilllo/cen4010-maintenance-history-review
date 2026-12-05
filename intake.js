/* Browser-only sample intake. The classifier is trained on fictional examples. */
const MaintenanceIntake = (() => {
  const training = {
    request: [
      'Please send a technician to inspect a leaking valve. Request a work order for the repair.',
      'Maintenance request. Can someone investigate repeated rattling and troubleshoot the fan?',
      'Please assign a technician to fix the drive. The operator reports a fault and requests help.',
      'New work request. The pump is making noise. Please inspect the coupling and respond.',
      'Operator reports intermittent airflow and asks maintenance to investigate. Please open a ticket.',
      'Please arrange repair and investigate unusual vibration. Maintenance help requested.',
    ],
    service: [
      'Completed maintenance report. Technician replaced the filter, inspected housing, and verified operation.',
      'Service visit completed. Contractor cleaned the assembly and recorded normal test results.',
      'Work performed: repaired a guard, secured fasteners, and verified the equipment after service.',
      'Field service report. Inspection completed and the technician returned the asset to operation.',
      'Closed work order. Replaced a worn seal and confirmed the leak stopped during the test.',
      'Maintenance work completed. The technician inspected the cooling loop and verified normal flow.',
    ],
    schedule: [
      'Upcoming annual inspection. The next scheduled visit is due. Add the inspection deadline to the calendar.',
      'Preventive maintenance schedule. Next calibration appointment confirmed. Please record the due date.',
      'Reminder: the annual inspection is coming due next month. The appointment is booked.',
      'Calendar update. The next inspection deadline is confirmed. Schedule the upcoming visit.',
      'Calibration schedule notice. The next planned verification has a due date this month.',
      'Inspection schedule revision. Next scheduled calibration appointment and due date confirmed.',
    ],
    other: [
      'Team lunch invitation. Please RSVP and confirm your meal choice by Friday.',
      'The office newsletter includes a welcome announcement and holiday hours.',
      'Training roster update. Please RSVP for the staff town hall and book a seat.',
      'Cafeteria menu for Friday. Lunch orders are due by noon.',
      'Invoice and payment receipt for office supplies and stationery.',
      'Company holiday party invitation, team photos, RSVP and catering details.',
    ],
  };

  const examples = [
    { title: 'air-handler-request.eml', kind: 'Email', text: 'Subject: Please investigate air-handler rattling\nAsset: AH-101\nReported date: 2026-12-03\nSummary: The operator reports intermittent airflow and rattling. Please assign a maintenance technician to inspect the fan and open a work order.' },
    { title: 'cooling-loop-service.txt', kind: 'Shared-drive file', text: 'Cooling unit contractor service report\nAsset: CW-420\nService date: 2026-11-30\nWork performed: Technician completed the cooling loop inspection, cleared the logged alarm, and verified normal flow.' },
    { title: 'gauge-inspection-schedule.txt', kind: 'Shared-drive file', text: 'Upcoming calibration schedule\nAsset: PS-410\nDue date: 2026-12-18\nSummary: The laboratory confirmed the next scheduled calibration appointment. Add the inspection deadline to the calendar.' },
    { title: 'team-lunch.eml', kind: 'Email', text: 'Subject: Friday team lunch invitation\nPlease RSVP and confirm your meal choice for the company lunch. Catering needs a headcount.' },
    { title: 'incomplete-work-request.eml', kind: 'Email', text: 'Subject: Request to repair drive\nReported date: 2026-12-03\nSummary: The operator reports unusual vibration and requests maintenance help. Please assign a technician to inspect the drive.' },
  ];

  const ignored = new Set(['the','a','an','to','and','of','in','for','is','on','by','at','with','from','your','it','was','are','has','next','please']);
  const words = (text) => (text.toLowerCase().match(/[a-z]{2,}/g) || []).filter(word => !ignored.has(word));
  const vocabulary = new Set();
  const classes = Object.entries(training).map(([label, snippets]) => {
    const counts = new Map();
    const tokens = snippets.flatMap(words);
    for (const word of tokens) {
      vocabulary.add(word);
      counts.set(word, (counts.get(word) || 0) + 1);
    }
    return { label, counts, total: tokens.length };
  });

  function classify(text) {
    const narrative = text.split(/\r?\n/).filter(line => !/^\s*(asset|reported date|service date|due date|from|to):/i.test(line)).join(' ');
    const tokens = [...new Set(words(narrative).filter(word => vocabulary.has(word)))];
    if (tokens.length < 3) return { label: 'uncertain', score: 0 };
    const ranking = classes.map(model => ({
      label: model.label,
      log: tokens.reduce((sum, word) => sum + Math.log(((model.counts.get(word) || 0) + 1) / (model.total + vocabulary.size)), 0),
    })).sort((a,b) => b.log - a.log);
    const best = ranking[0];
    const score = 1 / ranking.reduce((sum, candidate) => sum + Math.exp(candidate.log - best.log), 0);
    return { label: score >= 0.72 ? best.label : 'uncertain', score };
  }

  const dateField = { request:'Reported date', service:'Service date', schedule:'Due date' };
  const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;

  function inspect(source, assets) {
    const text = source.text.replace(/\r\n/g,'\n').trim();
    const classification = classify(text);
    const lines = text.split('\n');
    const assetLines = lines.filter(line => /^\s*Asset:\s*/i.test(line));
    const assetIds = [...new Set(assetLines.map(line => line.replace(/^\s*Asset:\s*/i,'').trim().toUpperCase()))];
    const asset = assetIds.length === 1 ? assets.find(item => item.id.toUpperCase() === assetIds[0]) : undefined;
    const field = dateField[classification.label];
    const dateLines = field ? lines.filter(line => line.trimStart().toLowerCase().startsWith(field.toLowerCase()+':')) : [];
    const dates = [...new Set(dateLines.map(line => line.slice(line.indexOf(':')+1).trim()))];
    const date = dates.length === 1 && validDate(dates[0]) ? dates[0] : '';
    const summaryLine = lines.find(line => /^\s*(Summary|Work performed):\s*\S/i.test(line));
    const summary = summaryLine ? summaryLine.slice(summaryLine.indexOf(':')+1).trim().slice(0,500) : '';
    let reason = '';
    if (classification.label === 'other') reason = 'The source appears unrelated to maintenance.';
    else if (classification.label === 'uncertain') reason = 'The model could not confidently classify this source.';
    else if (!asset) reason = 'One recognized asset ID is required.';
    else if (classification.label === 'schedule' && asset.type !== 'equipment') reason = 'Import inspection deadlines for facility equipment only.';
    else if (classification.label === 'request' && asset.type !== 'equipment') reason = 'Import service requests for facility equipment only.';
    else if (!date) reason = `One valid ${field.toLowerCase()} in YYYY-MM-DD format is required.`;
    else if (!summary) reason = 'Include a Summary or Work performed line for the reviewer.';
    return { ...source, ...classification, asset, date, summary, reason, evidence:[...assetLines,...dateLines,summaryLine].filter(Boolean).map(line=>line.slice(0,520)) };
  }

  async function fingerprint(text) {
    const body = new TextEncoder().encode(text.replace(/\r\n/g,'\n').trim());
    const digest = await crypto.subtle.digest('SHA-256',body);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
  }

  return { examples, classify, inspect, fingerprint };
})();
