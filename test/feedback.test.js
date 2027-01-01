const test = require('node:test');
const assert = require('node:assert');

test('feedback module exports a function returning the feedback form URL', () => {
  let getFeedbackUrl;
  try {
    getFeedbackUrl = require('../src/lib/feedback');
  } catch {
    getFeedbackUrl = null;
  }

  assert.strictEqual(typeof getFeedbackUrl, 'function');
  const expectedUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSelVq7RR2cvFw06kFtNe7pUvoGRJqYlQ6C0TjcxQQQxOmAgNg/viewform?usp=pp_url&hl=iw&entry.1082034994=ParkWiz';
  assert.strictEqual(getFeedbackUrl(), expectedUrl);
});
