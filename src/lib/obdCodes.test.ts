/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMON_OBD_CODES, SEVERITY_META, isValidObdCode, normalizeObdCode, obdCodePath, parseObdSteps, parseObdVehicleSlug,
  parseUploadTag, partsStoreLinks, pickCodeVideos,
} from './obdCodes';

describe('Check Engine Codes rules', () => {
  test('accepts five-character OBD-II codes in any case, and nothing else', () => {
    for (const code of ['P0300', 'P0420', 'P0171', 'P0455', ' p0420 ', 'U0100', 'P0A80']) assert.equal(isValidObdCode(code), true, code);
    for (const code of ['P042', 'P04200', 'X0420', 'P4420', 'P0G20', '']) assert.equal(isValidObdCode(code), false, code);
    assert.equal(normalizeObdCode(' p0420 '), 'P0420');
  });

  test('offers the ten most common codes, each valid and listed once', () => {
    assert.equal(COMMON_OBD_CODES.length, 10);
    assert.equal(new Set(COMMON_OBD_CODES.map(entry => entry.code)).size, 10);
    assert.ok(COMMON_OBD_CODES.every(entry => isValidObdCode(entry.code)));
    for (const code of ['P0300', 'P0420', 'P0171', 'P0455']) assert.ok(COMMON_OBD_CODES.some(entry => entry.code === code));
  });

  test('labels severity green safe, amber soon, red stop', () => {
    assert.deepEqual([SEVERITY_META.Low.label, SEVERITY_META.Low.tone], ['Safe to Drive', 'safe']);
    assert.deepEqual([SEVERITY_META.Moderate.label, SEVERITY_META.Moderate.tone], ['Service Soon', 'soon']);
    assert.deepEqual([SEVERITY_META.Critical.label, SEVERITY_META.Critical.tone], ['Stop Driving', 'stop']);
  });

  test('builds /codes/[code] and /codes/[code]/[year]-[make]-[model]', () => {
    assert.equal(obdCodePath('p0420'), '/codes/P0420');
    assert.equal(obdCodePath('P0420', { year: 2017, make: 'Honda', model: 'Accord' }), '/codes/P0420/2017-honda-accord');
    assert.equal(obdCodePath('P0300', { year: 2020, make: 'Land Rover', model: 'Range Rover Sport' }), '/codes/P0300/2020-land-rover-range-rover-sport');
  });

  test('reads the vehicle back from the address, and rejects unknown makes and years', () => {
    assert.deepEqual(parseObdVehicleSlug('2017-honda-accord'), { year: 2017, make: 'Honda', modelSlug: 'accord', slug: '2017-honda-accord' });
    assert.deepEqual(parseObdVehicleSlug('2020-land-rover-range-rover-sport')?.make, 'Land Rover');
    assert.equal(parseObdVehicleSlug('2020-land-rover-range-rover-sport')?.modelSlug, 'range-rover-sport');
    assert.equal(parseObdVehicleSlug('2019-mercedes-benz-c-class')?.make, 'Mercedes-Benz');
    assert.equal(parseObdVehicleSlug('1980-honda-accord'), null);
    assert.equal(parseObdVehicleSlug('2017-notamake-thing'), null);
    assert.equal(parseObdVehicleSlug('2017-honda'), null);
    assert.equal(parseObdVehicleSlug(undefined), null);
  });

  test('matches videos that name the code first, then repair videos that name the part', () => {
    const tagged = { title: 'Fixing my check engine light', tags: ['p0420'] };
    const titled = { title: 'P0420 fix on a Honda Accord', tags: [] };
    const described = { title: 'Cat converter job', description: 'Clears code P0420 for good', tags: [] };
    const lookalike = { title: 'Part number P04200 unboxing', tags: [] };
    const partVideo = { title: 'How to replace a catalytic converter', tags: [] };
    const cooking = { title: 'Catalytic converter theft news report', tags: [] };
    const all = [lookalike, tagged, titled, described, partVideo, cooking];
    assert.deepEqual(pickCodeVideos(all, [partVideo], 'P0420', 'catalytic converter'), [tagged, titled, described, partVideo]);
    assert.deepEqual(pickCodeVideos([lookalike, cooking], [], 'P0420', 'catalytic converter'), []);
  });

  test('lists the parts stores in the set order, without Amazon', () => {
    const withCar = partsStoreLinks('OBD2 scanner', { year: 2017, make: 'Honda', model: 'Accord' }).map(link => link.name);
    assert.deepEqual(withCar, ['AutoZone', "O'Reilly Auto Parts", 'NAPA Auto Parts', 'Advance Auto Parts', 'Pronto', 'RockAuto', 'PartsGeek']);
    const generic = partsStoreLinks('OBD2 scanner');
    assert.deepEqual(generic.map(link => link.name), ['AutoZone', "O'Reilly Auto Parts", 'NAPA Auto Parts', 'Advance Auto Parts', 'Pronto', 'PartsGeek']);
    assert.equal(generic[0].url, 'https://www.autozone.com/searchresult?searchText=OBD2%20scanner');
    assert.ok(generic.every(link => !/amazon/i.test(link.url)));
  });

  test('turns saved steps into a list and accepts only simple upload tags', () => {
    assert.deepEqual(parseObdSteps('1. Check the gas cap\n2. Smoke test the EVAP lines\n'), ['Check the gas cap', 'Smoke test the EVAP lines']);
    assert.equal(parseUploadTag('P0420'), 'P0420');
    assert.equal(parseUploadTag('<script>'), null);
    assert.equal(parseUploadTag(null), null);
  });
});
