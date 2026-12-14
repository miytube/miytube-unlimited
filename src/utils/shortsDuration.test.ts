/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWithinShortsDuration } from './shortsDuration';

test('Shorts accepts exactly 60 seconds', () => {
  assert.equal(isWithinShortsDuration(60), true);
});

test('Shorts accepts the 60.000363-second container padding from the reported clip', () => {
  assert.equal(isWithinShortsDuration(60.000363), true);
});

test('Shorts accepts values below 60.5 seconds that still round to one minute', () => {
  assert.equal(isWithinShortsDuration(60.499), true);
});

test('Shorts rejects 60.5 seconds because it rounds to 61 seconds', () => {
  assert.equal(isWithinShortsDuration(60.5), false);
});

test('Shorts rejects genuinely longer videos', () => {
  assert.equal(isWithinShortsDuration(61), false);
});

test('Shorts rejects missing or invalid metadata instead of guessing', () => {
  assert.equal(isWithinShortsDuration(0), false);
  assert.equal(isWithinShortsDuration(Number.NaN), false);
  assert.equal(isWithinShortsDuration(Number.POSITIVE_INFINITY), false);
});
