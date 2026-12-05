import { createHistorySearch, equipment, incidents, reviewMatch } from './history.mjs';

const form = document.querySelector('#search');
const select = document.querySelector('#asset');
const symptom = document.querySelector('#symptom');
const results = document.querySelector('#results');
const search = createHistorySearch(equipment, incidents);

function append(parent, tag, words, className) {
  const element = document.createElement(tag);
  element.textContent = words;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

for (const asset of equipment) {
  const option = append(select, 'option', asset.name);
  option.value = asset.id;
}

const outcomes = {
  invalid: ['Check the symptom', 'Enter a symptom with descriptive words.'],
  'no-history': ['No incident history', 'Refer this report to the maintenance lead for review.'],
  'weak-evidence': ['No strong match', 'Add more detail or refer this report to the maintenance lead for review.'],
};

function showMatch(result, { record, terms }) {
  const card = append(results, 'article', '', 'panel result');
  append(card, 'h3', record.symptom);
  append(card, 'p', `${record.id} � ${record.date}`, 'meta');
  append(card, 'p', `Matching terms - ${terms.join(', ')}`, 'meta');
  append(card, 'p', `Recorded finding - ${record.finding}`);
  append(card, 'p', `Past response - ${record.action}`);

  const actions = append(card, 'div', '', 'actions');
  const status = append(card, 'p', 'Awaiting review', 'status');
  const options = [['relevant', 'Mark relevant'], ['dismissed', 'Dismiss']];
  for (const [decision, label] of options) {
    const button = append(actions, 'button', label, 'secondary');
    button.type = 'button';
    button.setAttribute('aria-label', `${label}, ${record.id}`);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const review = reviewMatch(result, record.id, decision);
      for (const choice of actions.children) choice.setAttribute('aria-pressed', String(choice === button));
      status.textContent = review.decision === 'relevant' ? 'Marked relevant for this review' : 'Dismissed for this review';
    });
  }
}

function clearReview() {
  results.replaceChildren();
}

select.addEventListener('change', clearReview);
symptom.addEventListener('input', clearReview);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const result = search(select.value, symptom.value);
  clearReview();
  if (result.kind === 'matches') {
    append(results, 'h2', 'Candidate incidents');
    append(results, 'p', 'Review the historical evidence for relevance. The maintenance lead owns the current diagnosis and work decision.');
    for (const match of result.matches) showMatch(result, match);
    return;
  }
  const [heading, body] = outcomes[result.kind];
  append(results, 'h2', heading);
  append(results, 'p', body);
});
