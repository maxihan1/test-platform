// fun QA 싱크 측정 — 시뮬 작전을 kit 따라가기로 CAT 맵 하나(모델의 맵 · 없으면 1스테이지 소심한 눈사람) 1P 실제 플레이하고 행동 · 세계수 · 고기 · 적 · 식물 표본을 남긴다(run.sh 가 부른다)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Game } from 'control-cli';
import { gameLink } from '@platform/kit/game';
import { 격자읽기, 길내기, 곧게펴기, 따라가기, 새기록, 손읽기 } from '@platform/kit/gameplay';

import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 위치 } from '../../tests/cat/helpers/move.helper.js';
import { 악마주소들 } from '../../tests/cat/helpers/observe.helper.js';
import { 근접기록, 심기기록, 이동기록 } from './fast-move.helper.js';
import { 판손 } from './fast.helper.js';

type 점 = [number, number];
const [모델파일, 작전파일, 캐릭터, 카드글, 손초, 속도, 결과파일 = '/artifacts/funqa-sync/real-out.json'] = process.argv.slice(2);
mkdirSync(dirname(결과파일), { recursive: true });
const f = JSON.parse(readFileSync(모델파일!, 'utf8'));
const b = JSON.parse(readFileSync(작전파일!, 'utf8'));
const game = new Game(await gameLink(process.env));
const t0 = Date.now();
const 알림들: string[] = [];
// 맵은 모델이 정한다(build-stages.ts 가 넣는 맵 · 1스테이지 보정 모델 rules_code2_lumi.json 에는 없다)
const 맵: { 이름: string; 장면: string } = f.모델.맵 ?? { 이름: '소심한 눈사람', 장면: 'BossRoom3' };
const g0 = 장면격자[맵.장면];
if (g0 === undefined) throw new Error(`${맵.장면} 격자가 tests/cat/helpers/grid.helper.ts 에 없다`);
const 준 = await 판손(game as never, 맵.이름, true, Number(캐릭터), 카드글!.split(','));
if ('못들어감' in 준) throw new Error(String(준.못들어감));
await game.watch('/Lumikantle', 'Lumikantle.LumikantleHP.Value').catch(() => undefined);
await game.watch("//*[@name='MonsterSpawner']", 'MonsterSpawner.MonsterNumber.Value').catch(() => undefined);
// 고기 수가 바뀐 시각 — 실제 수입이 걷는 중 · 줍기 · 웨이브 끝 가운데 언제 들어오나 가른다(12-11 실제 수입 약 170 vs 재현 시뮬 30~44)
await game.watch('/Player(Clone)', 'PlayerStatus.MeatNum.Value').catch(() => undefined);
// 인원수별 웨이브 사이 쉬는 시간 — 게임은 BreakTimes[인원수 - 1] 을 쓴다(MonsterSpawner.TimerUpdateServerRPC). 계산 파일에는 1인 값 하나뿐이라 플레이마다 읽어 남긴다
const 출현기 = "//*[@name='MonsterSpawner']";
// 배열이면 Length, List 면 Count 로 길이를 읽는다(authoring-game-bundles 와 같은 순서). 못 읽으면 이유를 알림에 남긴다
const 쉬는길이 = async (): Promise<number> => {
  for (const 칸 of ['Length', 'Count']) {
    const n = Number(await game.get(출현기, `MonsterSpawner.BreakTimes.${칸}`).catch(() => 'NaN'));
    if (Number.isInteger(n)) return n;
  }
  return Number.NaN;
};
const 쉬는수 = await 쉬는길이();
const 쉬는시간 = Number.isInteger(쉬는수) ? await Promise.all(Array.from({ length: 쉬는수 }, (_, i) => game.get(출현기, `MonsterSpawner.BreakTimes[${i}]`).then(Number).catch(() => null))) : null;
if (쉬는시간 === null) 알림들.push('0 [쉬는시간] MonsterSpawner.BreakTimes 길이를 Length · Count 둘 다 못 읽었다');
const 손 = 손읽기(준, [b.정책]);
if (typeof 손 === 'string') throw new Error(손);
// 막힌 칸을 한 칸 부풀린 격자로 길을 낸다 — 길이 장애물 모서리를 스치면 캐릭터 몸이 걸린다
const 부푼 = (() => {
  const { 너비, 높이, 칸 } = g0;
  const 새 = 칸.split('');
  for (let j = 0; j < 높이; j++) for (let i = 0; i < 너비; i++) {
    if (칸[j * 너비 + i] !== '2') continue;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < 너비 && b < 높이 && 새[b * 너비 + a] === '1') 새[b * 너비 + a] = '2';
    }
  }
  return { ...g0, 칸: 새.join('') };
})();
const g = 격자읽기(부푼);
const g원 = 격자읽기(g0);
// 부푼 격자는 세계수와 가운데 구조물 사이 통로(z 36~38)를 막는다 — 부푼 길이 없거나 원래 격자 길보다 3 넘게 길면 원래 격자 길로 간다
const 갈길 = (a: 점, c: 점): 점[] | null => {
  const r = 길내기(g, a, c) as { 점들?: 점[]; 길이?: number };
  const r0 = 길내기(g원, a, c) as { 점들?: 점[]; 길이?: number };
  if (r.점들 && !(r0.점들 && (r.길이 ?? 0) > (r0.길이 ?? 0) + 3)) return 곧게펴기(g, r.점들) as 점[];
  return r0.점들 ? (곧게펴기(g원, r0.점들) as 점[]) : null;
};
const 갈 = {
  모델: { ...f.모델, 손: { 행동초: Number(손초) }, 캐릭터: { ...f.모델.캐릭터, 걷기속도: Number(속도) }, 정책들: [b.정책] },
  정책: b.정책,
  버금: [],
  길: 갈길,
  // 걸은 거리도 실제로 걷는 격자 길 길이로 남긴다 — 직선거리로 남기면 손셈 걷기속도가 우회만큼 낮게 잡히고(12-11 3.12 vs 격자 길 3.33),
  // 시뮬은 그 속도로 다시 격자 길을 걸어 우회가 두 번 들어간다(FQS-F2-01)
  걷기: (a: 점, c: 점) => {
    const 줄 = [a, ...(갈길(a, c) ?? []), c];
    return 줄.slice(1).reduce((합, p, i) => 합 + Math.hypot(p[0] - 줄[i]![0], p[1] - 줄[i]![1]), 0);
  },
};
const 기록 = 새기록();
// SDK 는 변화를 500건까지만 들고 있어 긴 플레이는 앞이 밀려난다 — 받은 번호 뒤만 받아 이어 붙인다
const 변화: { seq: number }[] = [];
const 남기기 = async () => {
  const 새 = ((await game.changes(변화.at(-1)?.seq ?? 0).catch(() => ({ changes: [] }))) as { changes: { seq: number }[] }).changes;
  변화.push(...새);
  writeFileSync(결과파일, JSON.stringify({ 시작: t0, 맵, 쉬는시간, 기록, 알림들, 이동기록, 근접기록, 심기기록, 표본, 변화, 나자리 }));
};
// 적 · 식물 자리 표본(4초마다) — 시뮬과 적이 어디서 막히고 죽는지 비교한다(12-11 실제 2웨이브 적 27마리가 살아 있어도 세계수가 안 깎임)
const 표본: { 초: number; 적: [number, number, number][]; 식물: [string, number, number, number, number?][] }[] = [];
let 표본중 = false;
const 표본뜨기 = async (): Promise<void> => {
  if (표본중) return;
  표본중 = true;
  try {
    const 적: [number, number, number][] = [];
    for (const a of await 악마주소들(game as never)) {
      const hp = Number(await game.get(a, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
      if (!(hp > 0)) continue;
      const p = await 위치(game as never, a).catch(() => null);
      if (p) 적.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, hp]);
    }
    const 식물 = ((await 준.설치물()) as { 종류: string; 레벨: number; 자리: 점; 유지?: number }[]).map((t) => [t.종류, t.레벨, Math.round(t.자리[0] * 10) / 10, Math.round(t.자리[1] * 10) / 10, ...(t.유지 === undefined ? [] : [Math.round(t.유지 * 100) / 100])] as [string, number, number, number, number?]);
    표본.push({ 초: Math.round((Date.now() - t0) / 100) / 10, 적, 식물 });
  } finally { 표본중 = false; }
};
const 표본타이머 = setInterval(() => void 표본뜨기(), 4000);
// 캐릭터 자리 1초마다 — 걷는 길이 고기 떨어진 자리를 지나가나 본다
const 나자리: [number, number, number][] = [];
const 나타이머 = setInterval(() => void 위치(game as never).then((p) => 나자리.push([Math.round((Date.now() - t0) / 100) / 10, Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10])).catch(() => undefined), 1000);
const 타이머 = setInterval(() => void 남기기(), 20000);
const r = await 따라가기(손 as never, 갈 as never, 기록, { 알림: (글: string) => { 알림들.push(`${Math.round((Date.now() - t0) / 100) / 10} ${글}`); } });
clearInterval(타이머);
clearInterval(표본타이머);
clearInterval(나타이머);
await 남기기();
console.log(`플레이 완료 · ${JSON.stringify(r)} · 행동 ${기록.행동기록.length} · 다시 계산 ${기록.다시계산.length} · ${Math.round((Date.now() - t0) / 1000)}초 · 기록 ${결과파일}`);
process.exit(0);
