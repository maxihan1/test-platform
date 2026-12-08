// 난이도 곡선 그림 · 시뮬 리포트 요약 줄 단위 테스트

import { describe, expect, it } from 'vitest';

import { 곡선요약, 곡선있음, 난이도곡선 } from './difficultyCurve.js';
import { 펀QA글, 펀QA셈 } from './qaReportWords.js';

const 칸 = (key: string, name: string, power: number | null | undefined, cleared = 0, level?: string) => ({ key, name, plays: 50, cleared, ...(level === undefined ? {} : { level }), ...(power === undefined ? {} : { power }) });

describe('난이도곡선', () => {
  it('power 가 하나도 없는 옛 리포트는 곡선이 없다', () => {
    expect(곡선있음([{ power: undefined }])).toBe(false);
    expect(곡선요약([칸('stage:A', 'A', undefined)])).toBeNull();
  });

  it('맵 이름 · 난이도의 HTML 글자는 escape 한다', () => {
    const svg = 난이도곡선([칸('stage:X@1P', '<script>x</script> 1P', 2, 0, '"지옥"')]);
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(svg).toContain('&quot;지옥&quot;');
  });

  it('클리어 칸은 채운 원, 실패는 빈 원, 128× 로도 실패는 세모이고 건너뛴 칸(power 없음)은 점이 없다', () => {
    const svg = 난이도곡선([
      칸('stage:A@1P', 'A 1P', 0.5, 40, '쉬움'),
      칸('stage:B@1P', 'B 1P', 3, 0, '보통'),
      칸('stage:C@1P', 'C 1P', null, 0, '지옥'),
      칸('stage:C@2P', 'C 2P', undefined, 0, '지옥'),
    ]);
    expect(svg).toContain('<title>A 1P · 0.5× · 클리어</title>');
    expect(svg).toMatch(/fill="none"[^>]*><title>B 1P · 3× · 실패<\/title>/);
    expect(svg).toMatch(/<path d="M[^"]+Z"[^>]*><title>C 1P · 128× 초과 · 실패<\/title>/);
    expect(svg).not.toContain('C 2P');
  });

  it('요약 한 줄은 맵 수 · 인원 범위 · 시뮬 횟수 · 클리어 칸이고 첫 장 글이 셈 글 대신 그것을 쓴다', () => {
    const stages = [칸('stage:A@1P', 'A 1P', 0.5, 40), 칸('stage:A@4P', 'A 4P', 2), 칸('stage:B@1P', 'B 1P', null)];
    expect(곡선요약(stages)).toBe('맵 2곳 · 1P~4P · 시뮬 150회 · 클리어 칸 1/3');
    expect(곡선요약([...stages, { key: 'stage:A@2P', name: 'A 2P', plays: 0, cleared: 0 }])).toBe('맵 2곳 · 1P~4P · 시뮬 150회 · 클리어 칸 2/4');
    expect(펀QA글({ requestId: 1, finishedAt: null, ...펀QA셈(stages, 12) })).toBe('맵 2곳 · 1P~4P · 시뮬 150회 · 클리어 칸 1/3');
    expect(펀QA글({ requestId: 1, finishedAt: null, ...펀QA셈([{ plays: 3, cleared: 1 }], 2) })).toBe('스테이지 1개 중 클리어 1 · 실패 0 · 미플레이 0 · 플레이 3회 · 지표 2개');
  });
});
