// fun QA 싱크 — 맵 10개 모델에 같은 작전을 실측 손 시간 배율 여럿으로 시뮬해 결과 · 웨이브별 세계수 · 행동 수를 찍는다(보스 맵은 기절 씨앗 다섯 중 가장 나쁜 판)
// 실행: npx tsx scripts/funqa-sync/sim-stages.ts [작전 json(기본 data/best_upgrade_focus_lumi.json)] [맵 파일 이름들 쉼표(기본 전부)]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type 걷는거리, 격자읽기, 길내기, 돌리기, 설수있나 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵들 } from './build-stages.js';

type 점 = Parameters<걷는거리>[0];
const 자료 = join(dirname(fileURLToPath(import.meta.url)), 'data');
const 작전 = JSON.parse(readFileSync(process.argv[2] ?? join(자료, 'best_upgrade_focus_lumi.json'), 'utf8'));
const 고른 = process.argv[3]?.split(',');

// 12-11 새 엔진 실제 3판(1스테이지 · 루미 · 모두 클리어)의 kit 손셈 중앙쯤 — 손 배율 · 걷기 속도를 흔들어 버티는지 본다
const 손 = (k: number) => ({ 행동초: 2.6 * k, 종류별: { 키우기: 6.5 * k, 놓기: 4.5 * k, 먹이: 3.3 * k, 줍기: 2.3 * k, 이동: 1.7 * k, 아이템: 1.95 * k } });
const 조건들 = [[0.7, 3.6], [1, 3.6], [1.3, 3.6], [1, 3.1]] as const;

for (const [파일, 장면, 이름] of 맵들) {
  if (고른 !== undefined && !고른.includes(파일)) continue;
  const f = JSON.parse(readFileSync(join(자료, `stages/${파일}_lumi.json`), 'utf8'));
  const 격 = 격자읽기(장면격자[장면]!);
  const 표 = new Map<string, number>();
  const 걷기 = Object.assign((a: 점, c: 점) => {
    const k = `${a.map((x) => Math.round(x * 2)).join()}>${c.map((x) => Math.round(x * 2)).join()}`;
    let v = 표.get(k);
    if (v === undefined) { const r = 길내기(격, a, c); v = '길이' in r ? r.길이 : Math.hypot(a[0] - c[0], a[1] - c[1]); 표.set(k, v); }
    return v;
  }, { 설수: (p: 점) => 설수있나(격, p) });
  console.log(`== ${이름}(${파일})`);
  // 보스 식물 기절 대상은 무작위라 보스가 있는 맵은 씨앗 다섯으로 흘려 클리어 수와 가장 나쁜 결과를 본다
  const 씨앗들 = Object.values(f.모델.적종류 as Record<string, { 기절스킬?: unknown }>).some((e) => e.기절스킬 !== undefined) ? [0, 1, 2, 3, 4] : [0];
  for (const [k, v] of 조건들) {
    const 판들 = 씨앗들.map((씨) => 돌리기({ ...f.모델, 기절씨: 씨, 손: 손(k), 캐릭터: { ...f.모델.캐릭터, 걷기속도: v }, 정책들: [작전.정책] }, 작전.정책, 걷기));
    const 점 = (r: (typeof 판들)[number]) => (r.이김 ? 1000 + (r.웨이브.at(-1)?.끝지킬것 ?? 0) : (r.짐?.초 ?? 0) / 10);
    const r = 판들.reduce((a, b) => (점(b) < 점(a) ? b : a));
    const 수: Record<string, number> = {};
    for (const x of r.행동기록) if (x.됨 !== false) 수[x.행동] = (수[x.행동] ?? 0) + 1;
    const 결과 = r.이김 ? '클리어' : `짐(${r.짐?.웨이브} ${Math.round(r.짐?.초 ?? 0)}초)`;
    const 비율 = 씨앗들.length > 1 ? `클리어 ${판들.filter((x) => x.이김).length}/${씨앗들.length} · 가장 나쁜 ` : '';
    console.log(`  손 ${k}배 · 걷기 ${v} → ${비율}${결과} · 웨이브끝 세계수 ${r.웨이브.map((w) => w.끝지킬것).join('/')} · 키우기 ${수.키우기 ?? 0} · 심기 ${수.놓기 ?? 0} · 줍기 ${수.줍기 ?? 0}`);
  }
}
