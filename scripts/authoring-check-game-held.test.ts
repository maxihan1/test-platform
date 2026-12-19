// 게임 규칙 보류 확인 검사 — 이번 케이스 세션의 판 기록을 댄 보류만 통과 · 환경 보류는 그대로 · 학습 때 기록 · 지켜보기 기록은 안 받음 (tpx-author game.md §6)
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 경로빠진보류, 안해본보류 } from './authoring-check-game-held.js';
import { 넘긴근거이름 } from './authoring-held-carried.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
});

const 표 = (...출처들: string[]): string =>
  ['## 요구사항', '', '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|', ...출처들.map((x, i) => `| ${i + 1} | 정상 | 전 | 조 | 결 | ${x} | \`CGP-FN-${i + 1}\` | 2026-11-26 |`)].join('\n');

function 자료(케이스시작?: Date): string {
  const d = mkdtempSync(join(tmpdir(), 'held-'));
  자리들.push(d);
  mkdirSync(join(d, 'game-play'));
  if (케이스시작 !== undefined) {
    writeFileSync(join(d, 'game-cases.start'), '1');
    utimesSync(join(d, 'game-cases.start'), 케이스시작, 케이스시작);
  }
  return d;
}
const 기록 = (d: string, 이름: string, 때: Date): void => {
  writeFileSync(join(d, 'game-play', 이름), '{}');
  utimesSync(join(d, 'game-play', 이름), 때, 때);
};

describe('게임 규칙 보류에 해 본 기록', () => {
  const 학습끝 = new Date('2026-11-26T03:00:00Z');
  const 뒤 = new Date('2026-11-26T04:00:00Z');
  const 앞 = new Date('2026-11-26T02:00:00Z');

  it('해 본 기록 없이 적은 게임 규칙 보류는 걸리고, 보류 아닌 줄 · 환경 보류는 안 걸린다', () => {
    const d = 자료(학습끝);
    const 줄 = 안해본보류(표('CGP-REQ-1', 'CGP-REQ-13 · 보류 — 기절 상태를 읽는 주소를 모른다', 'CGP-REQ-5 · 보류 — 창을 못 엶(강화 창)', 'CGP-REQ-6 · 보류 — 게임 글과 잰 값이 다름', 'CGP-REQ-7 · 보류 — 계정 레벨이 오르는 조건을 모른다'), d);
    expect(줄.map((x) => x.split(' — ')[0])).toEqual(['요구 2(CGP-FN-2)', '요구 5(CGP-FN-5)']);
    expect(줄[0]).toMatch(/「기절 상태를 읽는 주소를 모른다」 보류에 이번 케이스 세션의 판 기록이 없다/);
    expect(안해본보류(표('CGP-REQ-1 · 보류 — 지원 패드가 없다'), d)).toEqual([]);
  });

  it('케이스 시작 뒤 남은 판 기록을 대면 통과(함수를 돌리며 지켜본 기록도) — 학습 때 기록 · 가만히 지켜본 기록 · 없는 기록 · 「해 본 것」 없이 이름만은 안 받는다', () => {
    const d = 자료(학습끝);
    기록(d, '20261126040000000-기절시키기.json', 뒤);
    기록(d, '20261126020000000-배울때.json', 앞);
    기록(d, '20261126040100000-지켜보기.json', 뒤);
    기록(d, '20261126040200000-지켜보기-기절시키기.json', 뒤);
    expect(안해본보류(표('CGP-REQ-1 · 보류 — 기절이 안 보임(해 본 것: 20261126040200000-지켜보기-기절시키기.json)'), d)).toEqual([]);
    const 줄 = 안해본보류(
      표(
        'CGP-REQ-13 · 보류 — 기절이 안 보임(해 본 것: 20261126040000000-기절시키기.json 3번)',
        'CGP-REQ-14 · 보류 — 기절이 안 보임(해 본 것: 20261126020000000-배울때.json)',
        'CGP-REQ-15 · 보류 — 기절이 안 보임(해 본 것: 20261126040100000-지켜보기.json)',
        'CGP-REQ-16 · 보류 — 기절이 안 보임(해 본 것: 20261126050000000-없음.json)',
        'CGP-REQ-17 · 보류 — 기절이 안 보임 20261126040000000-기절시키기.json',
      ),
      d,
    );
    expect(줄.map((x) => x.split(' — ')[0])).toEqual(['요구 2(CGP-FN-2)', '요구 3(CGP-FN-3)', '요구 4(CGP-FN-4)', '요구 5(CGP-FN-5)']);
  });

  it('바뀐 케이스 밖의 줄은 「해 본 것」을 이미 적은 줄만 넘어가고, 표시가 없으면 기록은 다 이번 것이다. 디바이스를 못 잡음은 이번 기록이 0 일 때만 환경이다', () => {
    const d = 자료();
    expect(안해본보류(표('CGP-REQ-1 · 보류 — 작전이 없다(해 본 것: 20261101000000000-옛판.json)', 'CGP-REQ-3 · 보류 — 주소를 모른다'), d, new Set(['CGP-FN-9'])).map((x) => x.split(' — ')[0])).toEqual(['요구 2(CGP-FN-2)']);
    const 보류표 = 표('CGP-REQ-1 · 보류 — 작전이 없다', 'CGP-REQ-2 · 보류 — 디바이스를 못 잡음');
    expect(안해본보류(보류표, d).map((x) => x.split(' — ')[0])).toEqual(['요구 1(CGP-FN-1)']);
    기록(d, '20261126010000000-판.json', 앞);
    expect(안해본보류(보류표, d)).toHaveLength(2);
    expect(안해본보류(표('CGP-REQ-1 · 보류 — 작전이 없다(해 본 것: 20261126010000000-판.json 1번)'), d)).toEqual([]);
  });

  it('앞 작성에서 이어받은 판 기록은 같은 요구사항의 보류 줄에서만 받는다. 케이스 시작 표시가 없어도 이번 기록으로 세지 않는다', () => {
    for (const d of [자료(학습끝), 자료()]) {
      기록(d, '20261125010000000-앞작성.json', new Date(0));
      writeFileSync(join(d, 넘긴근거이름), JSON.stringify([{ 요구: ['CGP-REQ-013'], 기록: ['20261125010000000-앞작성.json'], 사유: '기절이 안 보임' }]));
      const 줄 = 안해본보류(표('CGP-REQ-013 · 보류 — 기절이 안 보임(해 본 것: 20261125010000000-앞작성.json 3번)', 'CGP-REQ-014 · 보류 — 기절이 안 보임(해 본 것: 20261125010000000-앞작성.json 3번)'), d);
      expect(줄.map((x) => x.split(' — ')[0])).toEqual(['요구 2(CGP-FN-2)']);
    }
  });
});

describe('게임 규칙 보류의 네 경로', () => {
  const 학습끝 = new Date('2026-12-03T03:00:00Z');
  const 다채움 = '다른 칸: 미니맵 아이콘 색 · 행동 뒤 결과: 해당 없음(행동 없음) · 같은 순간 계산: 해당 없음(한 값) · 다른 장면: 해당 없음(이 장면에 있음)';

  it('이번 판 기록을 댄 보류에서 네 경로 이름이 빠지거나 비었으면 짚고, 빠진 경로를 알려 준다', () => {
    const d = 자료(학습끝);
    기록(d, '20261203040000000-판.json', new Date('2026-12-03T04:00:00Z'));
    const 줄 = 경로빠진보류(
      표(
        `CGP-REQ-1 · 보류 — 색이 안 보임(해 본 것: 20261203040000000-판.json 2번 · ${다채움})`,
        'CGP-REQ-2 · 보류 — 색이 안 보임(해 본 것: 20261203040000000-판.json · /Menu/Start Image.color 2번)',
        'CGP-REQ-3 · 보류 — 색이 안 보임(해 본 것: 20261203040000000-판.json · 다른 칸: 글자 색 · 다른 장면: 해당 없음(이 장면에 있음))',
        'CGP-REQ-4 · 보류 — 색이 안 보임(해 본 것: 20261203040000000-판.json · `다른 칸`: 글자 색 · 행동 뒤 결과：놓은 수 · 같은 순간 계산: 해당 없음(한 값) · 다른 장면: · 끝)',
        'CGP-REQ-5 · 보류 — 창을 못 엶(강화 창)',
        'CGP-REQ-6 · 보류 — 디바이스를 못 잡음(해 본 것: 20261203040000000-판.json)',
        'CGP-REQ-7',
      ),
      d,
    );
    expect(줄.map((x) => x.split(' — ')[0])).toEqual(['요구 2(CGP-FN-2)', '요구 3(CGP-FN-3)', '요구 4(CGP-FN-4)']);
    expect(줄[1]).toMatch(/없는 경로: 행동 뒤 결과 · 같은 순간 계산\./);
    expect(줄[2]).toMatch(/없는 경로: 다른 장면\./);
  });

  it('목록 줄만 다시 쓴 보류도 보고, 앞 작성의 판 기록만 댄 옛 보류는 안 본다', () => {
    const d = 자료(학습끝);
    기록(d, '20261203040000000-판.json', new Date('2026-12-03T04:00:00Z'));
    기록(d, '20261203020000000-옛판.json', new Date('2026-12-03T02:00:00Z'));
    const 보류표 = 표('CGP-REQ-1 · 보류 — 색이 안 보임(해 본 것: 20261203040000000-판.json)', 'CGP-REQ-2 · 보류 — 색이 안 보임(해 본 것: 20261203020000000-옛판.json)');
    expect(경로빠진보류(보류표, d).map((x) => x.split(' — ')[0])).toEqual(['요구 1(CGP-FN-1)']);
  });
});

