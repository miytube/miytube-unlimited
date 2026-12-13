/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTS_RETAILERS, TIRE_RETAILERS, carYears, displayMake, formatRecallDate, isValidVin, isValidZip,
  parseCarTab, parseCarTopic, parseVehicleParams, pickRepairVideos, shopFinderLinks, uniqueModelNames, vehiclePath,
} from './carVehicleInfo';

const m45 = { year: 2007, make: 'Infiniti', model: 'M45' };

describe('CarVehicleInfo rules', () => {
  test('mechanical searches keep the original ZIP query and shop directories', () => {
    const links = shopFinderLinks(' 90210 ');
    assert.equal(new URL(links[0].url).searchParams.get('query'), 'auto repair shop near 90210');
    assert.deepEqual(links.map(link => link.name), ['Google Maps', 'AAA Approved Auto Repair', 'RepairPal Certified shops']);
    assert.deepEqual(shopFinderLinks('90210', 'mechanical'), shopFinderLinks('90210'));
  });

  test('collision searches use the requested certified body-shop query without mechanical directories', () => {
    const links = shopFinderLinks(' 10001 ', 'collision');
    const google = links.find(link => link.name === 'Google Maps')!;
    assert.equal(new URL(google.url).searchParams.get('query'), 'certified auto body collision repair shop near 10001');
    assert.equal(new URL(google.url).searchParams.get('api'), '1');
    assert.deepEqual(links.map(link => link.name), ['Caliber Collision locations', 'CARSTAR body shops', 'Gerber Collision & Glass locations', 'Google Maps']);
    assert.deepEqual(links.slice(0, 3).map(link => new URL(link.url).hostname), ['www.caliber.com', 'www.carstar.com', 'www.gerbercollision.com']);
  });

  test('offers model years 1990 through at least 2026, newest first', () => {
    const years = carYears();
    assert.equal(years.at(-1), 1990);
    assert.ok(years[0] >= 2026);
    assert.ok(years.includes(2026));
  });

  test('accepts only 17-character VINs without I, O or Q', () => {
    assert.equal(isValidVin('JNKBY01E07M401643'), true);
    assert.equal(isValidVin(' jnkby01e07m401643 '), true);
    assert.equal(isValidVin('JNKBY01E07M40164'), false);
    assert.equal(isValidVin('JNKBY01E07M40164O'), false);
  });

  test('builds and reads back a vehicle address', () => {
    assert.equal(vehiclePath({ year: 2007, make: 'INFINITI', model: 'M45' }, 'JNKBY01E07M401643'), '/car-vehicle-info/2007/infiniti/M45?vin=JNKBY01E07M401643');
    assert.deepEqual(parseVehicleParams('2007', 'infiniti', 'M45'), m45);
    assert.deepEqual(parseVehicleParams('2019', 'ford', 'F-150'), { year: 2019, make: 'Ford', model: 'F-150' });
  });

  test('rejects addresses outside the supported years or with unsafe text', () => {
    assert.equal(parseVehicleParams('1989', 'ford', 'Mustang'), null);
    assert.equal(parseVehicleParams('20x7', 'ford', 'Mustang'), null);
    assert.equal(parseVehicleParams('2007', '<script>', 'M45'), null);
    assert.equal(parseVehicleParams('2007', 'ford', ''), null);
  });

  test('shows makes in their usual spelling', () => {
    assert.equal(displayMake('MERCEDES-BENZ'), 'Mercedes-Benz');
    assert.equal(displayMake('bmw'), 'BMW');
    assert.equal(displayMake('some maker'), 'Some Maker');
  });

  test('lists each model once', () => {
    assert.deepEqual(uniqueModelNames(['Q45', 'Q45', 'M45', ' G35 ', 'M45']), ['G35', 'M45', 'Q45']);
  });

  test('reads NHTSA recall dates as day/month/year', () => {
    assert.equal(formatRecallDate('28/05/2020'), 'May 28, 2020');
    assert.equal(formatRecallDate(''), '');
  });

  test('offers the seven parts stores and seven tire stores the owner chose', () => {
    assert.deepEqual(PARTS_RETAILERS.map(r => r.name), ['AutoZone', "O'Reilly Auto Parts", 'NAPA Auto Parts', 'Advance Auto Parts', 'Pronto', 'RockAuto', 'PartsGeek']);
    assert.deepEqual(TIRE_RETAILERS.map(r => r.name), ['American Tire Depot', 'Discount Tire', 'Les Schwab Tire Centers', 'Costco', 'Mavis Tire', "America's Tire", 'Big Brand Tire & Service']);
    assert.equal(PARTS_RETAILERS[0].url(m45, 'engine oil'), 'https://www.autozone.com/searchresult?searchText=2007%20Infiniti%20M45%20engine%20oil');
    assert.equal(PARTS_RETAILERS[5].url({ year: 2019, make: 'Land Rover', model: 'Range Rover' }, 'x'), 'https://www.rockauto.com/en/catalog/land+rover,2019,range+rover');
    for (const retailer of [...PARTS_RETAILERS, ...TIRE_RETAILERS]) assert.match(retailer.url(m45, 'oil'), /^https:\/\//);
  });

  test('puts videos naming the model ahead of videos naming only the make', () => {
    const videos = [
      { title: 'How to change a tire' },
      { title: 'Infiniti G35 brake job' },
      { title: 'Infiniti M45 oil change' },
      { title: 'Infinitive verbs explained' },
    ];
    const picked = pickRepairVideos(videos, m45);
    assert.equal(picked.matched, true);
    assert.deepEqual(picked.videos.map(v => v.title), ['Infiniti M45 oil change', 'Infiniti G35 brake job']);
    assert.deepEqual(pickRepairVideos(videos, { year: 2020, make: 'Kia', model: 'Soul' }), { videos, matched: false });
  });

  test('opens the guide on the topic the visitor picked', () => {
    assert.equal(vehiclePath(m45, undefined, 'fluids'), '/car-vehicle-info/2007/infiniti/M45?tab=fluids');
    assert.equal(vehiclePath(m45, 'JNKBY01E07M401643', 'shops'), '/car-vehicle-info/2007/infiniti/M45?vin=JNKBY01E07M401643&tab=shops');
    assert.equal(vehiclePath(m45, undefined, null), '/car-vehicle-info/2007/infiniti/M45');
    for (const topic of ['specs', 'fluids', 'repair', 'shops']) assert.equal(parseCarTopic(topic), topic);
    assert.equal(parseCarTopic('nope'), null);
    assert.equal(parseCarTopic(null), null);
  });

  test('falls back to the default tab and checks ZIP codes', () => {
    assert.equal(parseCarTab('tires'), 'tires');
    assert.equal(parseCarTab('specs'), 'specs');
    assert.equal(parseCarTab('nope'), 'repair');
    assert.equal(parseCarTab(null, 'specs'), 'specs');
    assert.equal(isValidZip('90210'), true);
    assert.equal(isValidZip('9021'), false);
  });
});
