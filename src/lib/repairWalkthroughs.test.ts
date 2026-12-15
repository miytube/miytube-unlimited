import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRepairWalkthrough, repairWatchpageUrl, type RepairVideo } from './repairWalkthroughs';

const car = { year: 2014, make: 'Jaguar', model: 'XF' };
const video = (title: string, extra: Partial<RepairVideo> = {}): RepairVideo => ({ id: 'uuid', local_id: 'upload-local', title, tags: [], user_id: null, cloud_url: 'https://media.miytube.com/repair.mp4', video_url: null, thumbnail_url: null, is_youtube_embed: false, youtube_video_id: null, ...extra });
describe('DIY walkthrough matching', () => {
  test('engine videos open the dedicated engine watchpage', () => {
    assert.equal(repairWatchpageUrl('Engine air filter'), 'https://miytube.com/c/car-repairs/air-filters-engine-replacements');
  });
  test('cabin videos open the separate cabin watchpage', () => {
    assert.equal(repairWatchpageUrl('Cabin air filter'), 'https://miytube.com/c/car-repairs/air-filters-cabin-replacements');
  });
  test('wiper videos open the windshield wiper watchpage', () => {
    assert.equal(repairWatchpageUrl('Wiper blades'), 'https://miytube.com/c/car-repairs/windshield-wipers-how-to-replacements');
  });
  test('unmapped repairs do not invent a watchpage', () => {
    assert.equal(repairWatchpageUrl('Battery replacement'), null);
  });
  test('exact year/make/model/repair outranks a newer make-only clip', () => {
    const exact = video('2014 Jaguar XF oil change');
    assert.equal(pickRepairWalkthrough([video('Jaguar oil change'), exact], car, 'Oil and filter change')?.video, exact);
    assert.equal(pickRepairWalkthrough([exact], car, 'Oil and filter change')?.exact, true);
  });
  test('falls back to make and repair, labelled non-exact', () => {
    const found = pickRepairWalkthrough([video('2015 Jaguar XE oil change')], car, 'Oil and filter change');
    assert.ok(found);
    assert.equal(found.exact, false);
  });
  test('rejects wrong make, wrong repair, and partial make/model words', () => {
    assert.equal(pickRepairWalkthrough([video('2014 Ford XF oil change'), video('Jaguar battery replacement'), video('Jaguars oil change')], car, 'Oil and filter change'), null);
    assert.equal(pickRepairWalkthrough([video('2014 Jaguar XFR oil change')], car, 'Oil and filter change')?.exact, false);
  });
  test('uses exact tags and normalizes hyphens', () => {
    assert.equal(pickRepairWalkthrough([video('DIY guide', { tags: ['2014', 'Jaguar', 'XF', 'oil-change'] })], car, 'Oil and filter change')?.exact, true);
  });
  test('does not confuse cabin filters with engine filters', () => {
    assert.equal(pickRepairWalkthrough([video('Jaguar cabin air filter replacement')], car, 'Engine air filter'), null);
  });
  test('uses local id in MiyTube watch links and UUID when absent', () => {
    assert.equal(pickRepairWalkthrough([video('Jaguar oil change')], car, 'Oil and filter change')?.watchUrl, 'https://miytube.com/watch?v=upload-local');
    assert.equal(pickRepairWalkthrough([video('Jaguar oil change', { local_id: null })], car, 'Oil and filter change')?.watchUrl, 'https://miytube.com/watch?v=uuid');
  });
  test('rejects missing/unsafe media but accepts valid embeds', () => {
    assert.equal(pickRepairWalkthrough([video('Jaguar oil change', { cloud_url: 'javascript:alert(1)' })], car, 'Oil and filter change'), null);
    assert.ok(pickRepairWalkthrough([video('Jaguar oil change', { cloud_url: null, is_youtube_embed: true, youtube_video_id: 'abcdefghijk' })], car, 'Oil and filter change'));
  });
});