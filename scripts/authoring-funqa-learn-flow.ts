// fun QA 규칙 확인 단계 — 측정 작전 → 규칙 확인 측정 세션(Windows PC) → 측정 기록 · 도우미 실력 → 엔진 싱크 → 문턱 미만이면 설계 세션에 두 번까지 되묻기 → 그래도 미만인 맵은 시뮬레이션에서 뺀다 (도메인/게임-플레이 "게임 규칙 배우기" 2 · 3 · 결정 48 · 51)
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { 맵선택지 } from '../apps/admin/src/authoring/funQaOptions.js';
import { 작전검사 } from '../apps/admin/src/authoring/funQaPlan.js';
import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 규칙확인값 } from './authoring-funqa-check.js';
import { type 싱크결과, 모자란글 } from './authoring-funqa-engine-sync.js';
import { type 선택, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { type 측정기록, 배움만들기, 손줄들, 손파일쓰기, 싱크파일, 작전파일, 측정기록읽기, 측정키, 측정파일, 측정폴더 } from './authoring-funqa-learn.js';
import { 기록파일, 따라갈쓰기, 실제프롬프트, 작전칸들 } from './authoring-funqa-real.js';
import type { 흐름손 } from './authoring-funqa.js';
import { 게임자리 } from './authoring-game.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export const 확인표지 = 'fun QA 규칙 확인';
/** 검사 명령(authoring-funqa.ts <자료> <무엇>)을 자식 계정으로 — 틀린 곳 글 목록 */
type 검사 = (무엇: '설계' | '측정작전' | '싱크') => Promise<string[]>;
type 싱크들 = Map<string, 싱크결과 | { 왜: string }>;
const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/**
 * 규칙 확인 — 배운 것(리포트 sim.learn)과 띄운 세션. 그침은 사람이 멈췄거나 세션이 그친 것(흐름을 그친다).
 * 측정하지 못한 측정(params.play false · Windows 가 아님 · PC 정보 없음)은 맵마다 그 이유를 남기고 지금처럼 시뮬레이션으로 간다
 */
export async function 규칙확인<R>(o: 흐름손<R>, 고른: 선택, 맵이름: readonly 맵선택지[], 검사: 검사): Promise<{ 배움: 시뮬배움; 띄움?: R } | { 그침: R } | { 실패: string; 띄움: R }> {
  // 앞 측정(이어서 작성 · 다시 실행)이 남긴 측정 기록 · 손 표본을 이번 측정에 쓰지 않게 폴더째 먼저 지운다 — 측정하지 못하면 시뮬은 도우미 실력 없이 간다.
  // 측정 기록도 지우는 것은 이번에 두 번째 측정을 못 한 맵의 엔진 싱크에 앞 측정의 두 번째 기록이 섞이지 않게 하려는 것이다
  rmSync(join(o.자료, 측정폴더), { recursive: true, force: true });
  const 모두 = (왜: string): 싱크들 => new Map(고른.maps.map((m) => [m, { 왜 }]));
  // 건너뛴 이유는 리포트 sim.learn 에만 남았다 — 측정이 실패하면 리포트째 사라져 감시 중에 못 봤다(#16824)
  const 못함 = (왜: string) => (o.알린다(`fun QA 규칙 확인 측정을 건너뛴다: ${왜}`), { 배움: 배움만들기(o.자료, 고른, 모두(왜), []) });
  if ((o.params as { play?: unknown }).play === false) return 못함('[측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다');
  if (typeof o.실제세션 === 'string') return 못함(o.실제세션);
  await o.표지(확인표지);
  const 작전걸림 = await 검사('측정작전');
  const 작전 = 작전걸림.length === 0 ? 작전검사(읽기(작전파일(o.자료)), Infinity) : null;
  if (작전 === null) return 못함(`측정 작전을 만들지 못했습니다${작전걸림.length > 0 ? `: ${작전걸림[0]}` : ''}`);
  let 해시들: Map<string, string>;
  try {
    // 측정 작전은 같은 설계면 같은 작전이라 앞 측정(이어서 측정)의 기록 묶음이 해시 검사를 통과한다 — 이번 측정 기록만 쓰게 지운다(끝 검사 지적)
    for (const 키 of Object.keys(작전.maps)) rmSync(기록파일(o.자료, 키, '확인'), { force: true });
    해시들 = 따라갈쓰기(o.자료, 작전, o.자식, '확인');
  } catch (e) {
    return 못함(`규칙 확인 측정을 준비하지 못했습니다: ${까닭(e)}`);
  }
  const 플레이 = await o.실제세션(실제프롬프트(o.폴더, o.자료, 작전칸들(작전), 맵이름, '확인'), 규칙확인값.마감ms);
  if (플레이.멈춤) return { 그침: 플레이.띄움 };
  let 띄움 = 플레이.띄움;
  // 기록을 읽기 전에 자식을 거둔다 — 마감으로 끊긴 세션이 띄운 조작 도우미가 읽은 뒤에 기록을 쓰지 않게
  if (!(await o.거두기())) return { 그침: 띄움 };
  // 맵마다 회수만큼 측정한다(규칙확인값.회수) — 시간 상한에 걸려 두 번째가 없으면 첫 번째 하나로 잰다. 하나도 없으면 첫 번째의 이유를 남긴다
  const 회들 = Array.from({ length: 규칙확인값.회수 }, (_, i) => i + 1);
  const 기록들 = new Map(고른.maps.map((맵) => {
    const 들 = 회들.map((회) => [회, 측정기록읽기(o.자료, 맵, 해시들.get(측정키(맵, 회)), 회)] as const);
    const 된 = 들.filter((x): x is readonly [number, 측정기록] => !('왜' in x[1]));
    return [맵, 된.length > 0 ? 된 : (들[0]![1] as { 왜: string })] as const;
  }));
  const 잰 = [...기록들.values()].flatMap((x) => ('왜' in x ? [] : x));
  mkdirSync(join(o.자료, 측정폴더), { recursive: true });
  for (const [회, x] of 잰) writeFileSync(측정파일(o.자료, x.맵.이름, 회), JSON.stringify(x));
  손파일쓰기(o.자료, 잰.map(([, x]) => x));
  const 싱크재기 = async (): Promise<싱크들> => {
    // 앞 결과(설계 세션이 스스로 실행한 것)가 남아 있으면 검사가 못 돌아도 읽힌다 — 지우고 실행한다
    rmSync(싱크파일(o.자료), { force: true });
    const 틀림 = await 검사('싱크');
    const 읽은 = 읽기<Record<string, 싱크결과 | { 왜: string }>>(싱크파일(o.자료)) ?? {};
    return new Map(고른.maps.map((맵) => {
      const 기록 = 기록들.get(맵)!;
      return [맵, '왜' in 기록 ? 기록 : (읽은[맵] ?? { 왜: `엔진 싱크를 계산하지 못했습니다(${틀림[0] ?? '결과 없음'})`.slice(0, 300) })];
    }));
  };
  let 싱크 = await 싱크재기();
  const 모자란맵들 = (): string[] => [...싱크].flatMap(([맵, x]) => 모자란글(맵, x));
  // 문턱 미만 맵이 남는 동안 되묻기 횟수까지 설계 세션에 되묻는다. 어긋난 자리(그 시각의 웨이브 · 실제 HP · 시뮬 HP · 남은 적)를 같이 싣는다(결정 51)
  for (let 번 = 1; 번 <= 규칙확인값.되묻기 && 모자란맵들().length > 0; 번 += 1) {
    // 같은 대화로 잇지 않는다 — 사이에 측정 세션이 있어 --continue 가 측정 대화를 잇는다. 설계 세션을 한 번 더 띄우고 할 일을 글에 다 싣는다
    const 앞설계 = 설계읽어두기(o.자료);
    띄움 = await o.설계세션(되묻는글(o.자료, 모자란맵들(), 번), false);
    if (o.그쳤나(띄움) || !(await o.거두기())) return { 그침: 띄움 };
    const 걸림 = await 검사('설계');
    if (걸림.length === 0) 싱크 = await 싱크재기();
    else {
      // 되묻기가 설계를 망가뜨렸으면 측정 전에 검사를 통과한 설계로 복원해 앞 싱크로 간다. 남은 되묻기가 있으면 그 설계로 다시 묻는다(끝 검사 지적)
      o.알린다(`fun QA 엔진 싱크를 되물은 뒤 설계 검사가 틀려 되묻기 전 설계로 복원한다: ${걸림.slice(0, 3).join(' / ')}`);
      const 복원 = 설계복원(o.자료, 앞설계);
      const 다시 = 복원 === null ? await 검사('설계') : [복원];
      if (다시.length > 0) return { 실패: `엔진 싱크를 되물은 뒤 설계 검사가 틀렸고 되묻기 전 설계로 복원하지 못했다 — ${다시.slice(0, 5).join(' / ')}`, 띄움 };
    }
  }
  const 남은 = 모자란맵들();
  if (남은.length > 0) o.알린다(`fun QA 엔진 싱크가 ${규칙확인값.문턱 * 100}% 미만이라 시뮬레이션 · 실제 플레이를 하지 않는 맵: ${남은.join(' · ')}`.slice(0, 2000));
  return { 배움: 배움만들기(o.자료, 고른, 싱크, 손줄들(잰.map(([, x]) => x))), 띄움 };
}

/** 설계 폴더 맨 위 파일(설계서 · 규칙 목록 · 세계 코드) — 자식 계정 폴더라 링크 · 하드 링크는 읽지 않는다 */
function 설계읽어두기(자료: string): Map<string, string> {
  const 폴더 = join(자료, 설계폴더);
  return new Map(readdirSync(폴더).flatMap((n) => {
    const 글 = 안전히읽기(폴더, n, 2_000_000);
    return 글 === null ? [] : [[n, 글] as const];
  }));
}
/** 읽어 둔 파일을 제자리에 다시 쓴다. 자식이 그 자리에 링크를 둬도 따라가지 않게 지우고 새로 만든다(wx). 못 하면 그 이유 */
function 설계복원(자료: string, 앞: ReadonlyMap<string, string>): string | null {
  try {
    for (const [n, 글] of 앞) {
      const 파일 = join(자료, 설계폴더, n);
      rmSync(파일, { force: true });
      writeFileSync(파일, 글, { flag: 'wx' });
    }
    return null;
  } catch (e) {
    return 까닭(e);
  }
}

/** 엔진 싱크 되묻기 글 — 새 대화라 맡은 일 · 파일 · 검사를 다 싣는다. 정본 지침은 funqa-author.md "엔진 싱크를 되물으면" */
export function 되묻는글(자료: string, 모자람: readonly string[], 번 = 1): string {
  return [
    `\`[단계] fun QA 엔진 설계\` 를 말하고 시작해라. 앞 엔진 설계 세션이 쓴 설계서 · 세계 코드 · 규칙 목록으로 규칙 확인 측정 기록을 재현했더니 엔진 싱크가 ${규칙확인값.문턱 * 100}% 미만인 맵이 있다: ${모자람.join(' · ')}.`,
    `어긋난 자리는 어긋난 구간마다 첫 시각에 재현(시뮬)이 있던 웨이브와 그때 실제 거점 HP · 시뮬 거점 HP · 실제 남은 적이다. 시각은 시뮬 시계이고 괄호 안은 측정 기록의 판 시작부터 초다. 이번이 ${규칙확인값.되묻기}번 가운데 ${번}번째 되묻기다. 마지막 되묻기 뒤에도 ${규칙확인값.문턱 * 100}% 미만인 맵은 시뮬레이션 · 실제 플레이를 하지 않는다.`,
    `먼저 \`.claude/skills/tpx-author/references/funqa-author.md\` 의 "엔진 싱크를 되물으면" 을 읽는다. 측정 기록(행동마다 시작 · 도착 · 끝 시각과 결과, 거점 HP · 남은 적 변화)은 ${join(자료, 측정폴더)}/ 에 맵마다 최대 ${규칙확인값.회수}개 있다. 엔진 싱크는 그 맵 기록을 모두 재현해 낸 값이라 규칙이 모든 기록에 맞아야 한다. 측정 플레이는 다시 하지 않는다.`,
    `어긋난 구간에서 실제와 재현이 왜 다른지 보고 그 맵 규칙(${join(자료, 'funqa-sim', '규칙.json')}) · 세계 코드 · 설계서를 고친다. 숫자를 비틀어 맞추지 말고 게임 코드(${join(자료, 게임자리.게임코드)}/) · 빌드 데이터 · 지도 근거와 다시 비교한다. 시뮬에 넣은 값이 달라지면 설계서 지도수정 도 그 값에 맞춘다.`,
    `\`npx tsx scripts/authoring-funqa.ts ${자료} 설계\` 가 "설계 맞음" 을 낼 때까지 고치고, \`npx tsx scripts/authoring-funqa.ts ${자료} 싱크\` 로 엔진 싱크를 다시 본다. 다 하면 "설계 끝" 한 줄만 쓰고 끝낸다.`,
  ].join('\n');
}
