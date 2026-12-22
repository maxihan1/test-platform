// 디바이스 돌려 보기 명령(authoring-run3-game `폰실행`)이 나누기 계획대로 돌 때 쓰는 손 — 계정 · 계획 준비, 같이 돌다 Fail 한 케이스 혼자 다시 돌리기, 끝 검사 사건 줄 (도메인/작성 §3.6 "★ 멀티 디바이스")
// 폰실행이 길어 떼어 냈다. 묶기 · 담기 규칙은 authoring-phone-plan 이다

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { type 나누기계획, 계획읽기, 계획파일, 줄번호 } from '../apps/admin/src/catalog/devicePlan.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 게임자료환경 } from './authoring-check-game.js';
import type { 돌린판 } from './authoring-gate3.js';
import {
  type 배치줄, 같이돈파일들, 같이실패들, 겹치나, 계획틀림더하기, 멀티인가, 사건읽기, 사건적기, 없는역할들, 파일묶기,
} from './authoring-phone-plan.js';
import type { 빨강줄 } from './authoring-proc-rerun.js';
import { type 다시볼판정, 계정번호들, 기록종류 } from './authoring-phone-split.js';
import { 만든계정붙이기, 만든계정읽기, 일반회원있나 } from './authoring-role-accounts.js';
import { 계정Fail } from './authoring-web-account-diff.js';

export interface 나누기재료 {
  계정글: string | undefined;
  계정들: number[];
  계정묶임: boolean;
  계획: 나누기계획 | null;
  줄번호읽기: (파일: string) => string | null;
  파일묶음: Map<string, number>;
  시드: boolean[];
  멀티맵: Map<string, boolean>;
  /** 이번 부름에 안 돌리고 남은 것으로도 안 세는 파일 — 둘째 계정이 없거나 두 대를 못 잡은 멀티 디바이스 케이스 */
  못돌림: Set<string>;
  /** 계획을 못 읽었을 때 찍을 글 */
  알림: string | null;
}

/**
 * 나눠 돌 계정과 계획. AI 가 만든 계정도 "일반 회원 N" 계정처럼 쓴다. 이번 작성이 닿은 파일 전부로 묶어야 묶음 계정이 부를 때마다 같다.
 * 계획이 없거나 모양이 틀렸으면 모두 한 묶음이다(PC 는 한 대라 안 나눈다). 둘째 계정이 그 앱 줄에 없는 멀티 디바이스 케이스는 안 돌린다 (작성 §3.6 "★ 멀티 디바이스")
 */
export async function 나누기준비(재료: {
  트리: string; 폴더: string; 대상: Record<string, number>; env: NodeJS.ProcessEnv; 주소: string; pc: boolean; 결과폴더: string; 끈계정들: ReadonlySet<number>; 글: (파일: string) => string;
}): Promise<나누기재료> {
  const { 트리, 폴더, 대상, env, 주소, pc, 결과폴더, 글 } = 재료;
  const 계정글 = 만든계정붙이기(env.PLATFORM_ACCOUNTS, 주소, 만든계정읽기(env[앱자료환경] || env[게임자료환경]));
  const 읽은계획 = pc ? null : await 계획읽기(join(트리, 'tests', 폴더));
  const 계획 = 읽은계획?.계획 ?? null;
  const 줄번호읽기 = (f: string) => 줄번호(글(f));
  const { 묶음: 파일묶음, 시드 } = 파일묶기(Object.keys(대상), 줄번호읽기, 계획);
  const 멀티맵 = new Map(Object.keys(대상).map((f) => [f, !pc && 멀티인가(글(f))]));
  const 계정없는멀티 = Object.keys(대상).filter((f) => 멀티맵.get(f) === true && 없는역할들(글(f), 계정글, 주소).length > 0);
  사건적기(결과폴더, '둘째계정없음', 계정없는멀티);
  return {
    계정글, 계정들: 계정번호들(계정글, 주소).filter((k) => !재료.끈계정들.has(k)), 계정묶임: 일반회원있나(계정글, 주소), 계획, 줄번호읽기, 파일묶음, 시드, 멀티맵, 못돌림: new Set(계정없는멀티),
    알림: 읽은계획 !== null && 읽은계획.계획 === null ? `${계획파일} 을 못 읽어 모두 한 묶음으로 돈다 — ${읽은계획.문제.slice(0, 3).join(' · ')}. \`npm run -s authoring:check -- 계획 ${폴더}\` 로 수정한다` : null,
  };
}

/** 늦은 판 하나 */
export const 늦은판 = (판들: readonly 돌린판[]): 돌린판 | undefined => 판들.reduce<돌린판 | undefined>((a, b) => (a === undefined || b.시작 > a.시작 ? b : a), undefined);

/**
 * 이번 부름(시작 뒤)의 가장 늦은 기록이 Fail 한 파일마다 그 기록의 Playwright 출력 폴더. kit 이 테스트 실행기 없는 실행의 단계 사진 ·
 * 앱 화면 구조 · 웹 화면 글 · 게임 오브젝트 목록 · 게임 오류를 그 안 케이스 회차 폴더에 남긴다. AI 가 수정하기 전에 실패 순간을 보게 한다 (작성 §3.6 "Fail 기록").
 * 판들 열쇠는 부른 쪽이 고른다. 같은 기록 자리를 쓰는 다른 보조 AI 의 기록과 순서 확인 기록은 넘기지 않는다.
 * 웹의 일반 회원 N 으로 회차가 다 Fail 한 결과는 수정할 Fail 이 아니라 싣지 않는다(authoring-web-account-diff)
 */
export function Fail기록말(판들: Map<string, 돌린판[]>, 열쇠들: readonly string[], 시작: number, 산출물: string): string | null {
  const 빨강인가 = (p: 돌린판) => p.상태들.includes('unexpected') || (p.케이스들 ?? []).some((k) => k.상태 === '빨강');
  const 폴더들 = [...new Set(열쇠들.flatMap((f) => {
    const 판 = 늦은판((판들.get(f) ?? []).filter((p) => p.시작 >= 시작 && !계정Fail(p)));
    return 판 === undefined || !빨강인가(판) ? [] : [join(산출물, 'playwright', 판.기록.replace(/\.json$/, ''))];
  }))];
  if (폴더들.length === 0) return null;
  const 머리 = `Fail 기록 ${폴더들.length}곳. 수정하기 전에 먼저 본다. 케이스 회차 폴더마다 단계 사진(<절차 번호>.png)이 있고, 화면 글은 앱이면 Fail 한 순간의 app-screen-<tcId>.xml, 게임이면 그 케이스가 끝난 때의 game-tree-<tcId>.txt, 웹이면 처음 Fail 한 단계의 web-screen.txt 다(프로시저가 아니면 app-screen.xml · game-tree.txt). web-screen.txt 는 길어서 통째로 읽지 말고 기대 문구 · 제목 · 알림을 검색한다. 게임이면 game-errors.txt 도 있다. API 는 단계 사진이 없어 Fail 줄 밑의 요청 · 응답 줄을 본다. 스낵바 · 아이콘 · 비활성 버튼은 화면 글에 없을 수 있으니 사진도 같이 본다`;
  return [머리, ...폴더들.map((d) => `- ${d}`)].join('\n');
}

/**
 * 이번 부름(시작 뒤)의 가장 늦은 기록이 가운데부터 돈 판인 파일마다, 시작 케이스가 첫 확인 전에 오류로 깨졌으면 한 줄.
 * kit 은 가운데부터 돌 때 앞 케이스 구간을 안 돌아 앞 케이스가 만들던 상태(심은 것 · 열린 창 · 끝난 판 · 들어간 장면)가 없다. 케이스 결함이 아니라 시작 상태가 없는 것일 수 있어 따로 묶는다.
 * 그 전에 처음부터 돈 판에서도 같은 케이스가 첫 확인 전에 깨졌으면 앞 케이스가 돌았는데도 깨진 것이라 알리지 않는다
 */
export function 시작상태없음말(판들: Map<string, 돌린판[]>, 열쇠들: readonly string[], 시작: number): string | null {
  const 줄들 = 열쇠들.flatMap((f) => {
    const 들 = 판들.get(f) ?? [];
    const 판 = 늦은판(들.filter((p) => p.시작 >= 시작));
    if (판 === undefined || !기록종류(판.기록).가운데) return [];
    const 케이스들 = 판.케이스들 ?? [];
    const i = 케이스들.findIndex((k) => k.상태 !== '건너뜀' && k.보류 !== true);
    const 앞들 = 케이스들.slice(0, Math.max(i, 0)).filter((k) => k.상태 === '건너뜀').map((k) => k.tcId);
    const k = 케이스들[i];
    if (k?.확인전깨짐 !== true || 앞들.length === 0) return [];
    const 처음부터 = 늦은판(들.filter((p) => p.시작 < 판.시작 && !기록종류(p.기록).가운데));
    if (처음부터?.케이스들?.find((x) => x.tcId === k.tcId)?.확인전깨짐 === true) return [];
    // 상태를 만든 케이스는 바로 앞이 아닐 수 있어 가까운 셋까지 적는다
    const 앞말 = `${앞들.length > 3 ? '… ' : ''}${앞들.slice(-3).join(' · ')}`;
    return [`- ${f} ${k.tcId}: 앞 케이스 ${앞말} 가 만들던 상태 · ${k.오류 ?? ''}`];
  });
  if (줄들.length === 0) return null;
  const 머리 = `⚠️ 시작 상태 없음 ${줄들.length}건. 가운데부터 실행한 프로시저에서 시작 케이스가 첫 확인 전에 오류로 Fail 했다. 앞 케이스를 건너뛰어 그 케이스가 만들던 상태(심은 것 · 열린 창 · 끝난 판 · 들어간 장면)가 없어서일 수 있다. 케이스 첫 절차가 그 상태를 보고 없으면 만들게 수정한다(case-review.md 체크 15)`;
  return [머리, ...줄들].join('\n');
}

/** 그 실행에서 Fail 한 케이스. 케이스 판정이 없으면(프로시저가 아니거나 판정 전에 죽음) 그 실행 하나로 본다 */
function 빨간것들(판: 돌린판): readonly Pick<돌린판, '오류' | '재료'>[] {
  const 빨간 = (판.케이스들 ?? []).filter((k) => k.상태 === '빨강');
  return 빨간.length === 0 ? [판] : 빨간;
}

/**
 * 같이 돌다 Fail 한 케이스는 다른 디바이스가 쉬는 동안 혼자 한 번 더 돈다. 혼자 통과하면 계획 틀림이라 Fail 한 때 다른 디바이스에서 돈 줄과 한 묶음이 되게 계획 파일을 고친다.
 * 그때 다른 디바이스에서 겹쳐 돈 줄이 없으면 혼자 통과해도 계획 틀림이 아니라 같은 묶음 앞 케이스 탓이다 — 순서 확인 판(`_순서`)으로 돌아 판정이 앞 Fail 을 지우지 않는다(정식 실행도 같은 차례로 돌아 Fail 이다 · AFX-F4-01 R2).
 * 겹친 줄이 없고 그 묶음에서 이 파일이 맨 먼저 돌았으면(앞에 돈 케이스가 없다) 다시 돌아도 같은 판이라 안 돈다. 혼자도 Fail 하면 보통 Fail 이다 — AI 가 고친다 (작성 §3.6 "검증" 2). 고친 파일과 앞 케이스 탓 파일을 돌려준다.
 * `다시볼` 을 넘기면(도중 실행) 그 시각 다른 디바이스에서 실행한 줄이 없는 파일(순서 확인)은 Fail 한 케이스 가운데 다시 볼 이유가 하나도 없으면 혼자 다시 실행하지 않는다.
 * 그 시각 다른 디바이스에서 실행한 줄이 있으면 이유와 상관없이 실행한다. 데이터가 섞여 난 Fail 은 값이 다름으로 나오고, 혼자 실행해야 계획 틀림을 안다.
 * 최종 확인은 `다시볼` 을 넘기지 않는다. 묻기 직전 한 번이다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다").
 * `연결` 을 넘기면 Fail 이 모두 연결이 끊긴 것인 파일은 도중이든 최종 확인이든 혼자 다시 실행하지 않는다
 */
export async function 혼자다시보기(재료: {
  배치: readonly 배치줄[]; 판들: () => Map<string, 돌린판[]>; 돌리기: (줄: 배치줄, 파일: string, 순서: boolean) => Promise<string>;
  줄번호읽기: (파일: string) => string | null; 계획: 나누기계획 | null; 계획자리: string; 요청: string | undefined; 결과폴더: string; 다시볼?: 다시볼판정; 연결?: 다시볼판정;
}): Promise<{ 계획: 나누기계획 | null; 틀린: string[]; 순서: string[] }> {
  const 같이판들 = 재료.판들();
  let 계획 = 재료.계획;
  const 틀린: string[] = [];
  const 순서: string[] = [];
  for (const s of 같이실패들(재료.배치, 같이판들)) {
    const 같이 = 같이돈파일들(s, 재료.배치, 같이판들);
    const 겹침 = 같이.length > 0;
    if (!겹침 && s.줄.처음) continue;
    const 판 = 같이판들.get(s.파일)?.find((p) => p.기록 === s.줄.기록);
    // 연결이 끊긴 Fail 뿐이면 혼자 실행해도 알 것이 없다. 서로 다른 파일 셋이면 명령이 다시 보기 전에 중단한다(authoring-run3-stop 같은오류안내)
    if (재료.연결 !== undefined && 판 !== undefined && 빨간것들(판).every(재료.연결)) continue;
    if (재료.다시볼 !== undefined && !겹침 && 판 !== undefined && !빨간것들(판).some(재료.다시볼)) continue;
    const 기록 = await 재료.돌리기(s.줄, s.파일, !겹침);
    const 혼자판 = 재료.판들().get(s.파일)?.find((p) => p.기록 === 기록);
    if (혼자판 === undefined || 혼자판.상태들.includes('unexpected')) continue;
    if (!겹침) {
      순서.push(s.파일);
      continue;
    }
    // 계획을 고치려면 줄 번호가 둘 이상이어야 한다 — 번호를 못 읽는 파일이면 계획은 그대로 두고 혼자 통과를 지금처럼 Pass 로 둔다
    const 줄들 = [s.파일, ...같이].map(재료.줄번호읽기).filter((x): x is string => x !== null);
    if (new Set(줄들).size < 2) continue;
    계획 = 계획틀림더하기(계획, 줄들, 줄들[0]!, 재료.요청);
    틀린.push(s.파일);
  }
  if (틀린.length > 0) {
    writeFileSync(join(재료.계획자리, 계획파일), `${JSON.stringify(계획, null, 2)}\n`);
    사건적기(재료.결과폴더, '계획틀림', 틀린);
  }
  return { 계획, 틀린, 순서 };
}

/**
 * 끝 검사에 싣는 나누기 사건 — 주 디바이스 전환 · 계획 틀림 · 두 대로 못 돈 멀티 디바이스 케이스 · 최종 확인을 같은 디바이스에서 실행한 케이스 · 한 대로 실행한 이유 (작성 §3.6 "묶기 · 배정 규칙" 4 · 6 · "검증" 2 · 3).
 * 멀티 디바이스 줄은 지금도 안 돈 파일만, 최종 확인 줄은 지금도 가장 늦은 최종 확인이 첫 바퀴와 같은 디바이스인 파일만 센다 — 뒤 부름에서 풀렸으면 남기지 않는다
 */
export function 나누기사건줄(결과폴더: string, 종류: string, 안돈: ReadonlySet<string>, 전체: number, 끝같은가: (파일: string) => boolean): string[] {
  const 사건 = 사건읽기(결과폴더);
  const 목록 = (들: readonly string[]) => [...들.slice(0, 10), ...(들.length > 10 ? [`외 ${들.length - 10}개`] : [])].join(' · ');
  const 틀림 = [...(사건.get('계획틀림') ?? [])];
  const 멀티 = [...new Set([...(사건.get('멀티못함') ?? []), ...(사건.get('둘째계정없음') ?? [])])].filter((f) => 안돈.has(f));
  const 같은폰 = [...(사건.get('끝같은폰') ?? [])].filter(끝같은가);
  const 전환 = [...(사건.get('주전환') ?? [])];
  const 한대 = [...(사건.get('한대') ?? [])].filter((x) => x !== 파일하나);
  return [
    // 주 디바이스가 10분 동안 바빠 서브로 전환한 실행 — 그 사이 Fail 누적 · 다시 보기 기준 디바이스가 달랐다 (작성 §3.6 "주 디바이스와 서브 디바이스" 4)
    ...(전환.length === 0 ? [] : [`⚠️ 주 디바이스를 전환해 작성했다 — 맨 처음 선택한 디바이스가 10분 동안 바쁘거나 끊겼다 · ${목록(전환)}`]),
    ...(틀림.length === 0 ? [] : [`⚠️ 계획 틀림 ${틀림.length}건(묶음을 합침) — 같이 돌면 Fail 하고 혼자는 Pass 라 device-plan.json 에 "같이 돌면 실패" 데이터를 더했다 · ${목록(틀림)}`]),
    ...(멀티.length === 0 ? [] : [`⚠️ 두 대로 돌려 보지 않은 멀티 디바이스 케이스 ${멀티.length}개 — 디바이스 두 대를 못 잡았거나 둘째 계정이 그 앱 줄에 없다 · ${목록(멀티)}`]),
    ...(같은폰.length === 0 ? [] : [`⚠️ 최종 확인을 첫 바퀴와 같은 디바이스에서 실행한 ${종류} 케이스 ${같은폰.length}개 / ${전체}개 — 다른 디바이스가 없어 화면 차이를 확인하지 못했다 · ${목록(같은폰)}`]),
    ...(한대.length === 0 ? [] : [`⚠️ 디바이스 한 대로만 실행한 부름이 있다 · ${한대.join(' · ')}`]),
  ];
}

/** 한 디바이스에서 한 번 띄운 실행. 묶음돌리기가 띄울 때 적고 완료되면 끝을 단다. 아직 실행 중이면 끝이 없다. 결과를 읽으면 실제구간으로 줄인다 */
export interface 띄운실행 {
  폰: string;
  파일들: readonly string[];
  시작: number;
  끝?: number;
}

const 판끝 = (p: 돌린판) => p.시작 + p.시간들.reduce((a, b) => a + b, 0);

/**
 * 완료된 실행의 시각을 프로세스를 띄우고 닫은 때에서 케이스가 실제로 실행된 때로 줄인다. 프로세스 준비 시간까지 세면 아직 준비 중이던 디바이스를 같이 실행했다고 적는다.
 * ponytail: 아직 실행 중인 실행은 결과가 없어 띄운 때부터 센다. 준비 몇 초 동안 다른 디바이스에서 난 Fail 에도 붙을 수 있다
 */
export function 실제구간으로(실행: 띄운실행, 판들: readonly 돌린판[]): void {
  if (판들.length === 0) return;
  실행.시작 = Math.min(...판들.map((p) => p.시작));
  실행.끝 = Math.max(...판들.map(판끝));
}

/**
 * Fail 줄에 그 Fail 시각에 다른 디바이스에서 실행하던 파일을 단다. 아직 실행 중인 디바이스도 든다. 시각은 Fail 한 케이스의 구간 → 첫 Fail 한 회차 → 그 실행 전체다.
 * 계획 틀림 판정은 지금처럼 혼자 다시 실행한 결과로 하고 이것은 그 전에 가늠하는 단서다. 테스트 수정 묶음은 혼자 다시 실행하지 않아 단서가 이것뿐이다 (작성 §3.6 "검증" 2 · AHI-F1-07)
 */
export function 같이붙이기(줄들: readonly 빨강줄[], 판들: ReadonlyMap<string, readonly 돌린판[]>, 폰: string, 실행들: readonly 띄운실행[]): 빨강줄[] {
  return 줄들.map((x) => {
    const 판 = x.오류 === null ? undefined : 판들.get(x.파일)?.find((p) => p.기록 === x.기록);
    if (판 === undefined) return x;
    const 구간 = 판.케이스들?.find((k) => k.tcId === x.tcId)?.구간 ?? 판.빨간구간 ?? [판.시작, 판끝(판)];
    const 같이 = [...new Set(실행들.filter((r) => r.폰 !== 폰 && 겹치나([r.시작, r.끝 ?? Infinity], 구간)).flatMap((r) => r.파일들))];
    return 같이.length === 0 ? x : { ...x, 같이 };
  });
}

const 파일하나 = '실행할 파일 하나';
/**
 * 디바이스를 여러 대 쓸 수 있는 작성에서 한 부름을 한 대로 실행한 이유. 이전 버전은 콘솔에만 찍어 MDA 12-08 · 09 두 대 선택 작성이 1,045분 중 105분만 두 대로 실행한 이유를 기록으로 가를 수 없었다.
 * 덩어리가 하나면 파일 · 묶음 · 계정 순서로 본다. 덩어리가 둘 이상인데 한 대면 디바이스를 더 할당하지 못했거나 앞 실행 디바이스를 피해 담았다 (작성 §3.6 "묶기 · 배정 규칙" 6 · AHI-F1-07)
 */
export function 한대이유(파일수: number, 묶음수: number, 덩어리수: number, 폰수: number): string {
  if (덩어리수 <= 1) return 파일수 <= 1 ? 파일하나 : 묶음수 <= 1 ? '실행할 파일이 모두 한 묶음' : '계정 모자람';
  return 폰수 < 2 ? '다른 디바이스를 할당하지 못함(다른 작성이나 실행이 사용 중이거나 끊김)' : '앞 실행 디바이스를 피해 한 대에 담음(최종 확인이나 다른 디바이스로 다시 보기)';
}
