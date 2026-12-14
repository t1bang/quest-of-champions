import test from 'node:test';
import assert from 'node:assert/strict';
import { DONATE } from '../config.js';

test('the arcade has one voluntary donation link to the specified PayPal recipient', () => {
  assert.equal(DONATE.length, 1);
  const [[label, href]] = DONATE;
  const url = new URL(href);
  assert.match(label, /PayPal/i);
  assert.equal(url.origin + url.pathname, 'https://www.paypal.com/cgi-bin/webscr');
  assert.deepEqual([...url.searchParams], [
    ['cmd', '_donations'],
    ['business', 'chuckgptx@gmail.com'],
    ['item_name', 'Big Bang Arcade'],
    ['currency_code', 'USD'],
  ]);
});
