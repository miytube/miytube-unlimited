/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalHowToCategory } from './howToCategory';

describe('one main How To category', () => {
  test('legacy main names resolve to the main sidebar category', () => {
    for (const value of ['How To', 'How-to & Style', 'how-to-and-style', 'how-to', 'how-to-style']) {
      assert.equal(canonicalHowToCategory(value), 'how-to-style');
    }
  });
  test('child pages and unrelated categories remain distinct', () => {
    assert.equal(canonicalHowToCategory('home-building-house-home-how-to'), 'home-building-house-home-how-to');
    assert.equal(canonicalHowToCategory('home-electrical'), 'home-electrical');
  });
});