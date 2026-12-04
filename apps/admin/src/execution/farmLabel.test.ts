// Device VISION 사용 시작 본문에 요청한 사람 · 용도를 싣는지 본다 (러너 §5.2 "요청한 사람 · 용도")

import { describe, expect, it } from 'vitest';

import { 요청한사람 } from './farmToken.js';
import { 잡는다, 팜폰으로, 폰Chrome으로, 표시본문 } from './farm.js';

const 팜 = 'http://farm.test';

function 가짜팜() {
  const 본문: unknown[] = [];
  const 부르기 = (async (주소: string | URL | Request, 설정?: RequestInit) => {
    const 경로 = String(주소).replace(팜, '');
    if (설정?.method === 'POST' && 설정.body !== undefined) 본문.push({ 경로, ...(JSON.parse(String(설정.body)) as object) });
    if (경로 === '/api/devices') return Response.json({ value: { devices: [{ serial: 'R3CR10TCVCD', state: 'IDLE' }] } });
    if (경로.endsWith('/chrome')) return Response.json({ value: { cdpUrl: 'ws://farm.test/cdp' } });
    return Response.json({ value: { held: {} } });
  }) as typeof fetch;
  return { 본문, 부르기 };
}

describe('표시본문', () => {
  it('요청한 사람은 앞뒤 공백을 지우고 40자까지 보낸다 — VISION 처럼 글자(코드포인트)로 센다', () => {
    expect(표시본문('  김QA  ', 'run')).toEqual({ requestedBy: '김QA', purpose: 'run' });
    const 긴이름 = '가'.repeat(39) + '😀😀';
    expect(표시본문(긴이름, 'authoring').requestedBy).toBe('가'.repeat(39) + '😀');
  });

  it('줄바꿈 · 제어 · 보이지 않는 문자가 있거나 비면 이름만 빼고 용도는 보낸다 — VISION 이 400 으로 사용 시작을 거절한다', () => {
    for (const 이름 of ['김\nQA', '김\tQA', '김​QA', '김 QA', '   ', '', null, undefined]) {
      expect(표시본문(이름, 'run'), JSON.stringify(이름)).toEqual({ purpose: 'run' });
    }
  });

  it('용도는 run · authoring 만 보낸다 — 그 밖은 VISION 이 400 이다', () => {
    expect(표시본문('김QA', 'authoring')).toEqual({ requestedBy: '김QA', purpose: 'authoring' });
    expect(표시본문('김QA', 'perf')).toEqual({ requestedBy: '김QA' });
    expect(표시본문('김QA', undefined)).toEqual({ requestedBy: '김QA' });
  });
});

describe('요청한사람', () => {
  it('사람이 누른 실행은 누를 때의 이름, 정기 · 빌드 실행은 그 말이다 (2026-12-01 사용자)', () => {
    expect(요청한사람('MANUAL', '김QA', 'kim')).toBe('김QA');
    expect(요청한사람('RERUN', null, 'kim')).toBe('kim');
    expect(요청한사람('SINGLE', '', 'kim')).toBe('kim');
    expect(요청한사람('SCHEDULED', '스케줄러', 'schedule')).toBe('정기 실행');
    expect(요청한사람('BUILD', null, 'ci')).toBe('빌드 실행');
  });
});

describe('사용 시작 본문', () => {
  it('잡는다 · 팜폰으로 · 폰Chrome으로 가 표시를 본문에 싣는다', async () => {
    const 표시 = 표시본문('김QA', 'run');
    const { 본문, 부르기 } = 가짜팜();

    await 잡는다(팜, 'R3CR10TCVCD', 부르기, 30, undefined, 't-1', 표시);
    await 팜폰으로(팜, async () => '돌림', (까닭) => 까닭, 부르기, async () => {}, 30, undefined, undefined, 표시);
    await 폰Chrome으로(팜, async () => '돌림', (까닭) => 까닭, undefined, 30, 부르기, 표시);

    const 잡기 = { 경로: '/api/devices/R3CR10TCVCD/hold', minutes: 30, exclusive: true, ticket: expect.any(String), requestedBy: '김QA', purpose: 'run' };
    expect(본문.filter((b) => (b as { 경로: string }).경로.endsWith('/hold'))).toEqual([잡기, 잡기, 잡기]);
  });

  it('표시를 안 넘기면 본문은 사용 시간 · exclusive · 번호표뿐이다', async () => {
    const { 본문, 부르기 } = 가짜팜();
    await 잡는다(팜, 'R3CR10TCVCD', 부르기, 30, undefined, 't-1');
    expect(본문).toEqual([{ 경로: '/api/devices/R3CR10TCVCD/hold', minutes: 30, exclusive: true, ticket: 't-1' }]);
  });
});
