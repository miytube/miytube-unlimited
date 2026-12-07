export type RoomStance = 'agree' | 'disagree';
export interface RoomHandoff {
  topic: string;
  statement: string;
  stance: RoomStance;
}

export function readRoomHandoff(search: string): RoomHandoff | null {
  const params = new URLSearchParams(search);
  const topic = (params.get('topic') ?? '').trim();
  const statement = (params.get('statement') ?? '').trim();
  const stance = params.get('stance');
  if (!statement || statement.length > 1000 || topic.length > 120 ||
    (stance !== 'agree' && stance !== 'disagree')) return null;
  return { topic: topic || statement.slice(0, 120), statement, stance };
}

export function roomHandoffPath(handoff: RoomHandoff): string {
  const params = new URLSearchParams({ ...handoff, source: 'ibethinking' });
  return `/the-room?${params.toString()}`;
}

export function handoffOpening(handoff: RoomHandoff): string {
  return `On I Be Thinking, I read this statement: ${JSON.stringify(handoff.statement)}. I ${handoff.stance} with it. Let's discuss my viewpoint and the reasoning behind it.`;
}