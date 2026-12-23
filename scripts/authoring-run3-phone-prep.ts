// 폰 돌려 보기 1 · 2단계 — 인자 · 환경 · 잡은 폰을 확인해 돌릴 케이스를 고르고(폰확인), 팜 · 계정 · 묶음 계획과 더 잡을 디바이스 수를 정한다(폰계획) (작성 §3.6 "★ 멀티 디바이스")
// authoring-run3-game 의 폰실행에서 나눴다(LEFT-F1-03 07). 몸통은 옮기기만 했다

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { 줄시간 } from '../apps/admin/src/catalog/devicePlan.js';
import { 표시본문 } from '../apps/admin/src/execution/farm.js';
import { type 돌린판, 케이스파일읽기 } from './authoring-gate3.js';
import { 바뀐것 } from './authoring-base-list.js';
import { PC게임환경, 게임자료환경 } from './authoring-check-game.js';
import { type 팜, 고른폰들, 끊겼나, 빈폰질의, 폰목록 } from './authoring-phone-farm.js';
import { 통들짜기, 통피할 } from './authoring-phone-plan.js';
import { 폰고르기 } from './authoring-phone-pick.js';
import { type 일, 그때로, 기록자리, 끈묶음읽기, 옛판으로, 초록유지말, 표본말, 혼자도나 } from './authoring-phone-split.js';
import { 나누기준비, 늦은판 } from './authoring-run3-plan.js';
import { 다름표시거르기, 비교다름적기 } from './authoring-app-differs.js';
import { 가이드접두사, 다시볼판, 준비명령형태 } from './authoring-fail-why.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 테스트수정환경 } from './authoring-check-test-fix.js';
import { 다름알림 } from './authoring-run3-stop.js';
import { 끊긴프로시저들, 케이스세기 } from './authoring-proc-run.js';
import { 끝남은것들, 끝머리 } from './authoring-proc-rerun.js';
import { type 차수판단, 차수거르기, 차수읽기, 차수정하기, 최종시작했나 } from './authoring-rounds.js';
import { type 폰갈래, 고칠케이스더하기, 고칠케이스환경, 앱줄주소, 윈도우값들, 폰판정들 } from './authoring-run3-env.js';
import { 종류들, 멈춘것읽기, 보류번호들, 잡은폰, 파일글, 폰기록, 폰앱링크, 폰판들 } from './authoring-run3-phone-base.js';

/** 1단계 — 못 돌리면 끝 코드(0 돌릴 것 없음 · 2 돌릴 수 없음)를, 돌릴 수 있으면 다음 단계가 쓸 값을 돌려준다 */
export function 폰확인(종류: 폰갈래, 폴더: string | undefined, 트리: string, env: NodeJS.ProcessEnv, 지정: readonly string[] = []) {
  const 결과폴더 = env.AUTHORING_GATE3_DIR;
  const 머리 = `[${종류} 돌려 보기]`;
  const { 기록, 도구, 세션 } = 종류들[종류];
  // 테스트 수정 묶음은 파일마다 수정 전 1번 · 수정 후 1번만 실행한다 — 다시 보기 · 3차 · 최종 확인을 열지 않는다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  const 묶음 = env[테스트수정환경] === '1';
  if (폴더 === undefined || !/^[A-Za-z0-9._-]+$/.test(폴더) || !결과폴더) {
    console.error(`쓰는 법: npm run authoring:run -- ${종류} <테스트 폴더> [케이스 파일…] (파일 지정은 테스트 수정 묶음만 · 작성 에이전트가 준 AUTHORING_GATE3_DIR 가 있어야 한다)`);
    return 2;
  }
  // 게임 작성의 android 케이스는 게임 케이스다 — 앱 종류로 돌리면 kit 이 게임 설정 없이 붙는다
  if (종류 === '게임' ? !env[게임자료환경] : env[게임자료환경]) {
    console.error(종류 === '게임' ? `${머리} 게임 작성이 아니다 — 앱 케이스는 \`앱 ${폴더}\` 로 돌린다` : `${머리} 게임 작성이다 — \`게임 ${폴더}\` 로 돌린다`);
    return 2;
  }
  // 파일 지정은 묶음만 — 일부러 고장 내 보기 뒤 복원한 파일이 다음 파일을 실행할 때 또 실행되지 않게 한다. 일반 작성은 바뀐 파일을 다 실행해야 차수 · 최종 확인이 맞다
  if (지정.length > 0 && !묶음) {
    console.error(`${머리} 파일 지정은 테스트 수정 묶음에서만 쓴다 — \`${종류} ${폴더}\` 로 부른다`);
    return 2;
  }
  const 모름 = 지정.filter((f) => !f.startsWith(`${폴더}/`) || !existsSync(join(트리, 'tests', f)));
  if (모름.length > 0) {
    console.error(`${머리} 모르는 케이스 파일(tests/${폴더} 아래가 아니거나 없다): ${모름.join(' · ')}`);
    return 2;
  }
  const 목록 = 지정.length > 0 ? 지정.map((f) => `tests/${f}`) : 바뀐것(트리, env.AUTHORING_BASE_LIST);
  if ('이유' in 목록) {
    console.error(`바뀐 파일을 못 읽었다: ${목록.이유}`);
    return 2;
  }
  const 고를 = 지정.length > 0 ? 목록 : 고칠케이스더하기(목록, env[고칠케이스환경], () => 케이스파일읽기(트리, 폴더));
  const { 대상, 뺀기존, 초록유지, 옛 } = 폰고르기(트리, 폴더, 고를, 폰판들(결과폴더, 종류), 결과폴더, 종류 === '게임', env.AUTHORING_BASE_LIST);
  const 셈 = 케이스세기((f) => 파일글(트리, f));
  if (뺀기존.length > 0) console.log(`${머리} ${표본말(셈.수(뺀기존), 셈.수(Object.keys(대상).filter((f) => !초록유지.includes(f))), 종류).slice(3)}`);
  if (초록유지.length > 0) console.log(`${머리} ${초록유지말(셈.수(초록유지), 종류).slice(3)}`);
  if (Object.keys(대상).length === 0) {
    console.log(`${머리} 돌릴 ${종류} 케이스가 없다`);
    return 0;
  }
  if (!env.PLATFORM_APPIUM_URL || !env.PLATFORM_APP) {
    console.error(`${머리} 디바이스 팜이 안 붙어 폰에서 못 돌린다 — 결과 요약 「3번 돌려 보기」 줄에 \`안 돌림(디바이스 팜 없음)\` 을 적는다`);
    return 2;
  }
  // 어드민 키도 계정도 없는 게임은 갈 서버가 없는 것이다(Cats Go!). 디바이스에서는 돌아서 주소 없이 간다. 막으면 작성 AI 가 한 번도 안 돌리고 수정을 낸다(2026-12-23 CGQ-5)
  const 주소 = 앱줄주소(env, 종류 === '앱') ?? (종류 === '게임' ? '' : null);
  if (주소 === null) {
    console.error(`${머리} 앱 줄을 모른다(어드민 키 · 계정이 없다) — 폰에서 못 돌린다. 결과 요약 「3번 돌려 보기」 줄에 \`안 돌림(앱 줄 모름)\` 을 적는다`);
    return 2;
  }
  // PC 게임은 잡은 PC 한 대에서만 돈다 — 덤 PC 를 잡지 않는다 (도메인/게임 §3.10 「작성 — PC 게임은 PC 에서 읽고 돌려 본다」)
  const pc = 종류 === '게임' && env[PC게임환경] === 'windows';
  const 폰 = 잡은폰(트리, 종류);
  if (폰 === null) {
    // 게임은 선택한 디바이스를 차례로 할당해 보는 명령으로 잡는다 (authoring-game-hold · AFX-F10-01 3-2)
    const 잡기명령 = 종류 === '게임' ? `npx tsx scripts/authoring-game-hold.ts${pc ? ' --pc' : ''}` : `npx ${도구} hold --minutes 30`;
    console.error(`${머리} 잡은 ${pc ? 'PC' : '폰'}이 없다 — \`${잡기명령}\` 으로 잡고, 열어 둔 CLI 세션은 \`npx ${도구} -s=${세션} close\` 로 닫은 뒤 다시 부른다(케이스가 같은 ${pc ? 'PC' : '폰'}에 새로 붙는다)`);
    return 2;
  }
  // kit 은 VISION 게임 목록의 이름으로 켠다 — zip 을 깐 open 이 찍은 이름이다. 이 명령이 다시 깔지 않는다(1GB 까지라 부를 때마다 깔면 그만큼 늦다)
  const PC게임 = env.PLATFORM_PC_GAME;
  if (pc && !PC게임) {
    console.error(`${머리} PC 에 켤 게임 이름을 모른다 — \`npx control-cli open --app <zip>\` 이 찍은 「VISION PC ${폰} · <이름>」의 이름으로 \`PLATFORM_PC_GAME=<이름> npm run -s authoring:run -- 게임 ${폴더}\` 를 부른다`);
    return 2;
  }
  // PC 게임인데 윈도우 값이 없는 케이스는 어느 프로젝트에서도 안 돌아 늘 「남은 것」이 된다 — 같은 명령을 끝없이 다시 부르지 않게 먼저 멈춘다
  const PC값들 = (f: string) => (pc ? 윈도우값들(파일글(트리, f)) : []);
  const 값없음 = pc ? Object.keys(대상).filter((f) => PC값들(f).length === 0) : [];
  if (값없음.length > 0) {
    console.error(`${머리} PC 게임인데 platforms 에 윈도우 값이 없는 케이스 ${값없음.length}건 — ${값없음.join(' · ')}. 빠른 검사대로 platforms 를 고친 뒤 다시 부른다`);
    return 2;
  }
  return { 종류, 폴더, 트리, env, 결과폴더, 머리, 기록, 도구, 대상, 옛, 셈, 주소, pc, 폰, PC게임, PC값들, 팜주소: env.PLATFORM_APPIUM_URL, 묶음 };
}

export type 폰확인됨 = Exclude<ReturnType<typeof 폰확인>, number>;

/** 2단계 — 팜 · 계정 · 묶음 계획을 읽고, 이번에 돌 일과 더 잡을 디바이스 수를 어림한다. 아직 아무것도 잡지 않는다 */
export async function 폰계획(c: 폰확인됨, 부르기: typeof fetch) {
  const { 종류, 폴더, 트리, env, 결과폴더, 머리, 기록, 도구, 대상, 옛, 셈, 주소, pc, 폰, PC값들, 팜주소, 묶음 } = c;
  // 덤 디바이스도 AI 가 hold 로 잡은 디바이스처럼 VISION 에 요청한 사람과 테스트 작성을 보인다 (러너 §5.2 "요청한 사람 · 용도")
  const 팜: 팜 = { 부르기, 주소: 팜주소.replace(/\/wd\/hub\/?$/, ''), 토큰: env.PLATFORM_APPIUM_TOKEN, 표시: 표시본문(env.PLATFORM_APPIUM_REQUESTED_BY, env.PLATFORM_APPIUM_PURPOSE) };
  const 앱 = 폰앱링크(env);
  const CLI폴더 = join(트리, `.${도구}`);
  // 앞 차례에 결과를 하나도 못 낸 덤 폰 · 폰마다 계정은 이 작성에서 다시 안 쓴다 — 같은 묶음을 끝없이 다시 부르지 않게
  const 끈것 = 끈묶음읽기(결과폴더);
  // 계정 · 계획대로 묶음 — AI 가 만든 계정도 쓰고, 계획이 없으면 한 묶음이다 (작성 §3.6 "★ 멀티 디바이스")
  const 나누기 = await 나누기준비({ 트리, 폴더, 대상, env, 주소, pc, 결과폴더, 끈계정들: 끈것.계정들, 글: (f) => 파일글(트리, f) });
  const { 계정글, 계정들, 계정묶임, 파일묶음, 시드, 멀티맵, 못돌림 } = 나누기;
  if (나누기.알림 !== null) console.log(`${머리} ${나누기.알림}`);
  const 팜목록 = await 폰목록(팜);
  // 잡은 폰이 끊겼으면 덤 폰으로만 돈다 — AI 가 놓고 다시 잡을 때까지 기다리지 않는다
  const 주폰 = 끊겼나(팜목록, 폰) ? null : 폰;
  const 혼자맵 = new Map(Object.keys(대상).map((f) => [f, 혼자도나(파일글(트리, f))]));
  const 앞기록 = 폰기록(결과폴더, 종류);
  const 앞판들 = 앞기록.판들;
  // 이전 내용으로 복원한 파일은 그 내용일 때 실행한 기록으로 판정해 도중에 다시 실행하지 않는다. 최종 확인 · Fail 누적 · 차수는 지금처럼 고친 때로 본다 (작성-운영.md "이전 내용으로 복원하면 그 내용일 때 결과를 쓴다" · 작성 하네스 개선 8번)
  const 복원 = 옛판으로(대상, 앞판들, 옛).쓴;
  if (복원.length > 0) console.log(`${머리} 이전 내용으로 복원한 ${종류} 파일 ${복원.length}개는 그 내용일 때 실행한 기록으로 판정한다. 최종 확인은 그대로 실행한다: ${복원.slice(0, 10).join(' · ')}${복원.length > 10 ? ` · 외 ${복원.length - 10}개` : ''}`);
  // 앞 부름 끝에 끊긴 프로시저는 이번에 그것만 폰마다 하나씩 혼자 돈다. 혼자 돌고도 끊긴 것은 다시 안 돌린다 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」)
  const 프로시저인가 = (f: string) => 셈.목록(f) !== null;
  const 끊긴 = 끊긴프로시저들(대상, 앞판들, 앞기록.끊김, 프로시저인가);
  // Fail 이 누적 3번인 케이스 · 기획서와 다름 표시 케이스만 남은 파일은 도중에 다시 돌지 않는다. 최종 확인만 남는다
  // 앱 기획서 비교 표의 다름 케이스는 명령이 기획서와 다름으로 표시한다. 표의 종류를 고쳤을 수 있어 부를 때마다 새로 적는다
  비교다름적기(결과폴더, 트리, env[앱자료환경]);
  // AI 가 적은 표시 가운데 확인 문장 Fail 이 아니거나 오류 추정 · 보류 · 모킹 줄은 뺀다. 다시 실행해 Fail 로 센다 (6-gates.md "Fail 을 가르는 순서" 3)
  // 화면 값을 못 읽은 Fail 과 출처가 화면에서 배운 값뿐인 케이스도 뺀다. 기획서와 비교할 수 없다 (작성-앱-배우기.md "네 가지 확인")
  const 뺀표시 = 다름표시거르기(결과폴더, 트리, 기록, env[종류 === '게임' ? 게임자료환경 : 앱자료환경]);
  if (뺀표시.length > 0) console.log(`${머리} 기획서와 다름 표시 ${뺀표시.length}건은 기준 밖이라 표시 파일에서 뺐다. 다시 실행하고 Fail 로 센다: ${뺀표시.slice(0, 10).join(' · ')}${뺀표시.length > 10 ? ` · 외 ${뺀표시.length - 10}건` : ''}`);
  const { 멈춤, 다름 } = 멈춘것읽기(결과폴더, 기록, 대상, 트리, 앞판들, 셈.목록);
  다름알림(머리, 다름, 결과폴더);
  // 도중 실행은 전체 3차까지다. 차수 실행 중에 수정한 파일은 다음 차수로 미룬다 (작성-프로시저.md "실행은 3차까지다" · 2026-12-09 사용자 E1)
  // 차수는 부를 때마다 새로 읽는다. 결과를 낼 때(폰결과)는 이번에 연 차수까지 보고 다음 부름이 무엇을 할지 정한다
  // 묶음은 차수를 열지 않는다 — 파일 하나씩 수정 · 확인하니 파일마다 차수가 늘어 3차에 금방 닿는다. 미루는 파일 · 상한 · 기록이 없다
  const 차수판단하기 = (판들: Map<string, 돌린판[]>, 후보: readonly string[]): 차수판단 => {
    if (묶음) return { 상태: '이어', 번: 0, 미룸: [] };
    const 차수들 = 차수읽기(결과폴더, 기록);
    return 차수정하기(차수들, 대상, (미룰) => 후보.some((f) => !미룰.has(f)), 최종시작했나(차수들, [...판들.values()].flat(), `${끝머리(기록)}-`));
  };
  // 도중에 다시 돌 것이 없으면 최종 확인 — 정식 실행처럼 닿은 프로시저를 처음부터 돈다. 게임의 "한 번 Pass 면 다시 안 돈다"는 도중에만 산다 (작성 §3.6 "돌려 보기")
  const 일고르기 = (판들: Map<string, 돌린판[]>, 있는폰들: readonly string[]): { 일들: 일[]; 끝: boolean; 차수: 차수판단 } => {
    const 성질 = (파일: string) => ({ 혼자: 혼자맵.get(파일)!, 멀티: 멀티맵.get(파일)! });
    // Fail 한 케이스는 Fail 이유가 다시 볼 이유일 때만 다른 디바이스 · 계정으로 다시 본다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다")
    const 명령 = 종류 === '게임' ? 준비명령형태(파일글(트리, `../docs/cases/${가이드접두사(판들, 폴더)}.guide.md`)) : null;
    const 그때 = 옛판으로(대상, 판들, 옛);
    const 전체중간 = 폰판정들(그때.대상, 그때.판들, 있는폰들, 판정계정들, PC값들, 셈.목록, (f) => 보류번호들(트리, f), 다시볼판(종류, 명령)).flatMap(([파일, p]): 일[] =>
      끊긴.못끝냄.has(파일) || 멈춤.has(파일) || 못돌림.has(파일) ? [] : p.상태 === '안돎' ? [{ 파일, 계정: null, 뺄폰: null, ...성질(파일) }] : p.상태 === '다시' ? [{ 파일, 계정: p.계정, 뺄폰: p.뺄폰, ...(p.쓸폰 === undefined ? {} : { 쓸폰: p.쓸폰 }), ...성질(파일) }] : [],
    );
    const 차수 = 차수판단하기(판들, 전체중간.map((j) => j.파일));
    const 중간 = 차수거르기(차수, 전체중간, (j) => j.파일);
    const 끝 = !묶음 && 중간.length === 0;
    const 일들 = 끝 ? 끝남은것들(대상, 판들, 기록, 프로시저인가, new Set([...끊긴.못끝냄, ...못돌림]), 멈춤).map((파일): 일 => ({ 파일, 계정: null, 뺄폰: null, ...성질(파일) })) : 중간;
    const 먼저 = 일들.filter((j) => 끊긴.먼저.has(j.파일));
    return { 일들: 먼저.length > 0 ? 먼저 : 일들, 끝, 차수 };
  };
  // 끊긴 판은 프로시저 것만 진척으로 센다 — 옛 형태는 끊겨도 「끝난 케이스가 없다」로 멈춘다
  const 판수 = (기록: ReturnType<typeof 폰기록>) =>
    [...기록.판들.values()].flat().reduce((합, p) => 합 + p.상태들.length, 0) + [...기록.끊김].filter(([f]) => 프로시저인가(f)).reduce((합, [, 판]) => 합 + 판.length, 0);
  // 작성에 쓸 디바이스를 골라 둔 작성은 그 가운데서만 더 잡는다. 안 골랐으면 Device VISION 의 아무 빈 디바이스다 (작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기")
  const 고른 = 고른폰들(env.AUTHORING_DEVICES);
  // 어림에만 쓴다 — 잡기는 팜이 고른다(덤폰잡기). 목록이 상태를 안 거른 팜이어도 IDLE 만 센다
  const 빈폰들 = pc ? [] : ((await 폰목록(팜, 빈폰질의(앱))) ?? []).filter((p) => p.state === undefined || p.state === 'IDLE').map((p) => p.serial).filter((p) => p !== 폰 && !끈것.폰들.has(p) && (고른.length === 0 || 고른.includes(p)));
  // PC 는 다른 PC 로 다시 보지 않는다 — 패드마다 갈린 기록(`pc-pc1:ps5`)이 다른 폰으로 읽혀 같은 PC 에서 끝없이 다시 돌지 않게
  const 다시볼폰들 = (폰들: readonly string[]) => (pc || 묶음 ? [] : 폰들);
  // 다른 계정으로 다시 보기도 묶음은 하지 않는다 — 계정 목록이 비면 판정이 「다시」를 내지 않는다(판정하기)
  const 판정계정들 = 묶음 ? [] : 계정들;
  // 담기는 지난 시간으로 — 모르는 파일은 아는 파일의 케이스당 평균으로 어림한다 (작성 §3.6 "묶기 · 배정 규칙" 7)
  const 시간표 = 줄시간(Object.keys(대상).map((f) => {
    const 들 = 늦은판(앞판들.get(f) ?? [])?.시간들 ?? [];
    return { id: f, 케이스수: 셈.수([f]), ms: 들.length > 0 ? 들.reduce((a, b) => a + b, 0) : null };
  }));
  const 시간 = (f: string) => 시간표.get(f) ?? 1;
  // 최종 확인은 묶음마다 첫 바퀴에서 마지막으로 돈 디바이스를 비켜 간다 (작성 §3.6 "검증" 3). 디바이스를 고른 작성만 — 안 고른 작성은 지금처럼 잡은 디바이스로 끝내 바퀴마다 디바이스를 더 잡지 않는다
  const 끝기록머리 = `${끝머리(기록)}-`;
  const 처음폰 = (f: string): string | null => {
    const 그때 = 그때로(대상[f] ?? 0, 옛[f] ?? [], 앞판들.get(f));
    const 판 = 늦은판(그때.판들.filter((p) => !p.기록.startsWith(끝기록머리) && p.시작 >= 그때.수정));
    return 판 === undefined ? null : 기록자리(판.기록).폰;
  };
  const 미리일 = 일고르기(앞판들, 다시볼폰들([...(주폰 === null ? [] : [주폰]), ...빈폰들]));
  const 미리 = 통들짜기(미리일.일들, 파일묶음, 시드, 계정들, 계정묶임);
  const 필요 = 미리.단계 === '멀티' ? 2 : 미리.통들.length;
  const 뺌 = 필요 === 1 && 주폰 !== null && 통피할(미리.통들[0]!, 미리일.끝 && 고른.length > 0 ? 처음폰 : () => null, [주폰, ...빈폰들]).has(주폰) ? 1 : 0;
  const 덤수 = 필요 === 0 ? 0 : 주폰 === null ? 필요 : Math.max(필요 - 1, 뺌);
  // 계정이 나란히 도는 수를 막으면 메인 AI 가 계정을 만든다 — 모자란 수를 먼저 알린다 (작성 §3.6 "AI 가 계정을 만들고 등록한다" 언제)
  const 묶음수 = new Set(미리일.일들.filter((j) => !j.혼자 && !j.멀티).map((j) => 파일묶음.get(j.파일))).size;
  const 모자람 = 계정묶임 && !pc ? Math.min(고른.length > 0 ? 고른.length : 1 + 빈폰들.length, 묶음수) - 계정들.length : 0;
  if (모자람 > 0) console.log(`${머리} 계정이 모자라 묶음 ${묶음수}개 가운데 ${계정들.length}개씩만 나란히 돈다 — 일반 회원 계정을 ${모자람}개 더 만들어 자료 폴더 out/accounts-made.json 에 [{"loginId","password"}] 로 적으면 더 나눠 돈다(실서비스 서버 · 메일 인증 · 소셜 로그인만인 애플리케이션은 만들지 않는다)`);
  return { ...c, 팜, 앱, CLI폴더, 끈것, 나누기, 계정글, 계정들, 판정계정들, 계정묶임, 파일묶음, 시드, 못돌림, 팜목록, 주폰, 앞기록, 앞판들, 프로시저인가, 끊긴, 다름, 차수판단하기, 일고르기, 판수, 고른, 빈폰들, 다시볼폰들, 시간, 처음폰, 미리일, 미리, 필요, 덤수 };
}

export type 폰계획됨 = Awaited<ReturnType<typeof 폰계획>>;
