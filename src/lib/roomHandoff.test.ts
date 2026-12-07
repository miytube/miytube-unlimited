import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRoomHandoff, roomHandoffPath, handoffOpening } from './roomHandoff';

test('each reaction preserves the exact topic, statement and stance', () => {
  for (const stance of ['agree', 'disagree'] as const) {
    const handoff = { topic: 'Music & culture', statement: 'Can “live” music & AI coexist? + Why?', stance };
    const path = roomHandoffPath(handoff);
    assert.equal(path.split('?')[0], '/the-room');
    assert.deepEqual(readRoomHandoff(path.slice(path.indexOf('?'))), handoff);
    assert.ok(handoffOpening(handoff).includes(JSON.stringify(handoff.statement)));
    assert.ok(handoffOpening(handoff).includes(`I ${stance} with it`));
  }
});

test('ordinary Room visits and invalid reactions do not launch a debate', () => {
  for (const query of ['', '?topic=Music', '?statement=test&stance=maybe', '?statement=%20&stance=agree']) {
    assert.equal(readRoomHandoff(query), null);
  }
});

test('oversized external parameters are rejected and topic-only fallback is bounded', () => {
  assert.equal(readRoomHandoff(`?statement=${'x'.repeat(1001)}&stance=agree`), null);
  assert.equal(readRoomHandoff(`?topic=${'x'.repeat(121)}&statement=test&stance=agree`), null);
  assert.equal(readRoomHandoff(`?statement=${'x'.repeat(150)}&stance=agree`)?.topic.length, 120);
});