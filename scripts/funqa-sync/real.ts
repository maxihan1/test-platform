// fun QA 싱크 측정 — 시뮬 작전을 kit 따라가기로 CAT 맵 하나(모델의 맵 · 없으면 1스테이지 소심한 눈사람) 1P 실제 플레이하고 행동 · 세계수 · 고기 · 적 · 식물 표본을 남긴다(run.sh 가 부른다)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Game } from 'control-cli';
import { gameLink } from '@platform/kit/game';
import { 따라가기, 새기록, 손읽기 } from '@platform/kit/gameplay';

import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 위치 } from '../../tests/cat/helpers/move.helper.js';
import { 악마주소들 } from '../../tests/cat/helpers/observe.helper.js';
import { 가까운길, 보스주소 } from './build-stages.js';
import { 근접기록, 손상태, 심기기록, 이동기록 } from './fast-move.helper.js';
import { 고양이 as 고양이값, 맵정책, 작전싣기, 팀작전 } from './montecarlo.js';
import { 패드게임 } from './pad-game.js';
import { 판손 } from './fast.helper.js';
import { 격자걷기 } from './walk.js';

type 점 = [number, number];
const [모델파일, 작전파일, 캐릭터, 카드글, 손초, 속도, 결과파일 = '/artifacts/funqa-sync/real-out.json'] = process.argv.slice(2);
mkdirSync(dirname(결과파일), { recursive: true });
const f = JSON.parse(readFileSync(모델파일!, 'utf8'));
const b = JSON.parse(readFileSync(작전파일!, 'utf8'));
// FUNQA_CAT=k 면 4인 실제 플레이의 k 번 고양이 — 로비는 enter4.ts 가 이미 지났고, 1P 판손이 k+1 번 패드로 [k] 고양이를 몬다(FQS-F4-03)
const 고양이번호 = process.env.FUNQA_CAT === undefined ? undefined : Number(process.env.FUNQA_CAT);
// 패드 버튼은 게임의 PlayerInputSender.SubscribeInput 연결대로 — 웨이브 사이 확인(Return)은 0 번 고양이만 누른다
// E(카드 넘기기)와 Q(폭탄)가 둘 다 RB 인 것은 게임 연결 그대로다. 카드가 열려 있으면 넘기기, 닫혀 있으면 폭탄이다
const 패드표 = { X: 'Pad.Y', E: 'Pad.RB', F: 'Pad.B', C: 'Pad.A', Z: 'Pad.X', Q: 'Pad.RB', Space: 'Pad.LB', Return: 고양이번호 === 0 ? 'Pad.A' : '' };
const 맨game = new Game(await gameLink(process.env));
const game = 고양이번호 === undefined ? 맨game : 패드게임(맨game, 고양이번호, 패드표);
if (고양이번호 !== undefined) 손상태.먹이누름ms = 1200;
const t0 = Date.now();
const 알림들: string[] = [];
// 맵은 모델이 정한다(build-stages.ts 가 넣는 맵 · 1스테이지 보정 모델 rules_code2_lumi.json 에는 없다)
const 맵: { 이름: string; 장면: string } = f.모델.맵 ?? { 이름: '소심한 눈사람', 장면: 'BossRoom3' };
const g0 = 장면격자[맵.장면];
if (g0 === undefined) throw new Error(`${맵.장면} 격자가 tests/cat/helpers/grid.helper.ts 에 없다`);
const 준 = await 판손(game as never, 맵.이름, 고양이번호 === undefined, Number(캐릭터), 카드글!.split(','));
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
const 정책 = 고양이번호 === undefined ? 맵정책(b, 모델파일!) : b.정책들[고양이번호];
// 4인이면 판 함수에 팀읽기 — 고양이 넷의 자리 · 고기를 번호 차례로(다시 계산이 팀 전체를 흘린다 · kit 따라갈 팀). [k] 를 붙인 주소라 패드 감싸기가 안 바꾼다
const 팀읽기 = async (): Promise<{ 자리: 점; 재화: number }[]> => Promise.all((b.팀 as string[]).map(async (_, j) => ({ 자리: await 위치(맨game as never, `/Player(Clone)[${j}]`), 재화: Number(await 맨game.get(`/Player(Clone)[${j}]`, 'PlayerStatus.MeatNum.Value')) })));
const 손 = 손읽기(고양이번호 === undefined ? 준 : { ...준, 팀읽기 }, [정책]);
if (typeof 손 === 'string') throw new Error(손);
// 걷는 길 · 거리는 시뮬(sim-stages)과 같은 함수(walk.ts) — 부푼 격자 우선 · 편 길 길이 · 못 가면 Infinity
const 걸음 = 격자걷기(g0);
const 갈 = {
  // 4인이면 다시 계산하는 1P 시뮬에 인원(적 체력) · 그 고양이 종류와 값배를 준다
  // 1P 는 작전이 정한 자리(심을 곳 · 설 곳)까지 싣는다
  모델: { ...(고양이번호 === undefined ? 작전싣기(f.모델, b, 모델파일!) : f.모델), 손: { 행동초: Number(손초) }, 캐릭터: { ...f.모델.캐릭터, 걷기속도: Number(속도) }, 정책들: [정책], ...(고양이번호 === undefined ? {} : { 인원: b.팀.length, 팀: [{ 종류: b.팀[고양이번호] }], ...(고양이값[b.팀[고양이번호]]?.값배 === undefined ? {} : { 값배: 고양이값[b.팀[고양이번호]]!.값배 }) }) },
  정책,
  버금: [],
  길: 걸음.길,
  // 걷기를 넘기면 따라가기가 걸은 거리를 실제로 걷는 격자 길 길이로 남긴다 — 직선으로 남기면 걷기 속도가 우회만큼 낮게 잡히고(12-11 3.12 vs 3.33)
  // 시뮬은 그 속도로 다시 격자 길을 걸어 우회가 두 번 들어간다(FQS-F2-01). 줍기 묶음 · 먹이 대상 · 반응 · 다시 계산의 거리도 같은 길이로 정해져
  // 시뮬과 같은 판단을 한다(일부러다 — 이 PR 전후 실측은 걷기 속도와 행동 선택이 같이 바뀐 것으로 본다)
  걷기: 걸음.걷기,
  // 팀 작전 — 몬테카를로 4인 평가(작전 파일을 만든 계산)와 같은 팀작전에 고양이마다 그 정책 · 실제 걷기 속도
  ...(고양이번호 === undefined ? {} : { 팀: { 작전들: (b.팀 as string[]).map((k, j) => ({ ...팀작전(f.모델, [k], b.정책들[j], Number(속도))[0]!, 걷기속도: Number(속도) })), 나: 고양이번호 } }),
};
const 기록 = 새기록();
// SDK 는 변화를 500건까지만 들고 있어 긴 플레이는 앞이 밀려난다 — 받은 번호 뒤만 받아 이어 붙인다
const 변화: { seq: number }[] = [];
const 남기기 = async () => {
  const 새 = ((await game.changes(변화.at(-1)?.seq ?? 0).catch(() => ({ changes: [] }))) as { changes: { seq: number }[] }).changes;
  변화.push(...새);
  // 걸음재기 — 행동기록 걸음이 walk.ts 격자 길 길이라는 표시. extract-hand 가 이 표시 없는 옛 기록만 다시 잰다
  writeFileSync(결과파일, JSON.stringify({ 시작: t0, 맵, 쉬는시간, 걸음재기: '격자', 보스길, 몸통, 기록, 알림들, 이동기록, 근접기록, 심기기록, 표본, 변화, 나자리 }));
};
// 적 · 식물 자리 표본(4초마다) — 시뮬과 적이 어디서 막히고 죽는지 비교한다(12-11 실제 2웨이브 적 27마리가 살아 있어도 세계수가 안 깎임)
const 표본: { 초: number; 적: [number, number, number][]; 식물: [string, number, number, number, number?][] }[] = [];
let 표본중 = false;
// 보스가 온 길 — 게임이 판마다 무작위로 고른다. 보스가 처음 보인 표본의 자리에서 가장 가까운 길이고, sync.ts 가 재현과 예측에 넣는다. 못 봤으면 기록에 없다(FQS-F4-02)
let 보스길: string | undefined;
// 적 몸통 크기 — 종류마다 처음 본 때 한 번 읽은 충돌체 크기 [x, y, z] 다(x 의 절반이 반지름). 화분은 적 몸통이 사거리에 닿기만 해도 쏘는데(PlantAI FindTargetServerRPC OverlapSphere)
// 엔진은 반지름을 0.5 로 보고 사거리에 더한다(build-stages.ts 몸통반지름). 그 값이 맞는지 보려고 남긴다. 못 읽으면 이유를 적고 플레이는 그대로 간다(FQS-F4-02)
const 몸통: Record<string, unknown> = {};
const 표본뜨기 = async (): Promise<void> => {
  if (표본중) return;
  표본중 = true;
  try {
    const 적: [number, number, number][] = [];
    // 보스를 먼저 읽는다. 악마주소들은 이름에 Monster 가 든 것만 찾아 B3_2_Boss 같은 보스를 못 보고, 적을 다 읽은 뒤면 보스가 그만큼 멀리 간다
    const 보스들 = (await game.findAll("/PooledObjectsRoot/*/*[contains(@name,'oss')]").catch(() => [])).map((x) => x.path).filter((a) => 보스주소.test(a));
    for (const a of new Set([...보스들, ...(await 악마주소들(game as never))])) {
      const hp = Number(await game.get(a, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
      if (!(hp > 0)) continue;
      const p = await 위치(game as never, a).catch(() => null);
      if (p) 적.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, hp]);
      if (p && 보스주소.test(a)) 보스길 ??= 가까운길(f.모델.길, p);
      몸통[a.split('/').at(-1)!.replace(/\(Clone\).*$/, '')] ??= await game.get(a, 'Collider.bounds.size').catch((e: unknown) => `못 읽음 ${String(e).slice(0, 200)}`);
    }
    const 식물 = ((await 준.설치물()) as { 종류: string; 레벨: number; 자리: 점; 유지?: number }[]).map((t) => [t.종류, t.레벨, Math.round(t.자리[0] * 10) / 10, Math.round(t.자리[1] * 10) / 10, ...(t.유지 === undefined ? [] : [Math.round(t.유지 * 100) / 100])] as [string, number, number, number, number?]);
    표본.push({ 초: Math.round((Date.now() - t0) / 100) / 10, 적, 식물 });
  } finally { 표본중 = false; }
};
// 표본 하나를 못 떠도 플레이는 이어 간다. 안 잡으면 적 목록이나 식물을 한 번 못 읽을 때 플레이 전체가 끊긴다
const 표본타이머 = setInterval(() => void 표본뜨기().catch((e: unknown) => 알림들.push(`${Math.round((Date.now() - t0) / 100) / 10} [표본] 못 떴다 ${String(e).slice(0, 200)}`)), 4000);
// 캐릭터 자리 1초마다 — 걷는 길이 고기 떨어진 자리를 지나가나 본다
const 나자리: [number, number, number][] = [];
const 나타이머 = setInterval(() => void 위치(game as never).then((p) => 나자리.push([Math.round((Date.now() - t0) / 100) / 10, Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10])).catch(() => undefined), 1000);
const 타이머 = setInterval(() => void 남기기(), 20000);
const r = await 따라가기(손 as never, 갈 as never, 기록, { 알림: (글: string) => { 알림들.push(`${Math.round((Date.now() - t0) / 100) / 10} ${글}`); } });
clearInterval(타이머);
clearInterval(표본타이머);
clearInterval(나타이머);
await 남기기();
console.log(`플레이 완료 · ${JSON.stringify(r)} · 행동 ${기록.행동기록.length} · 다시 계산 ${기록.다시계산.length} · ${Math.round((Date.now() - t0) / 1000)}초 · 보스 길 ${보스길 ?? '못 봄'} · 기록 ${결과파일}`);
process.exit(0);
