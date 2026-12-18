// 폰 돌려 보기 3단계 — 디바이스를 더 잡아 프로시저마다 Playwright 를 띄우고, 끊긴 폰 기록을 거르고, 같이 돌다 빨간 케이스를 혼자 다시 본다 (작성 §3.6 "검증" 2)
// authoring-run3-game 의 폰실행에서 나눴다(LEFT-F1-03 07). 몸통은 옮기기만 했다

import { existsSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';

import { 계획파일 } from '../apps/admin/src/catalog/devicePlan.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 사본남기기 } from './authoring-fix-snapshot.js';
import { 고른폰잡기, 끊겼나, 덤폰놓기, 덤폰잡기, 잡기계속늘리기, 폰목록 } from './authoring-phone-farm.js';
import { 두대고르기, 묶음으로, 사건적기, 쌍이름, 통들짜기 } from './authoring-phone-plan.js';
import { type 묶음, 끈묶음적기, 다음기록번호, 묶음계정글, 묶음기록이름 } from './authoring-phone-split.js';
import { 혼자다시보기 } from './authoring-run3-plan.js';
import { 다름번호들 } from './authoring-run3-stop.js';
import { 끝머리, 빨강줄적기, 시작케이스, 이번빨강줄들, 준비붙이기 } from './authoring-proc-rerun.js';
import { 전제칸들 } from './authoring-check-match.js';
import { Fail이유, 가이드접두사, 준비명령꼴 } from './authoring-fail-why.js';
import { type 차수판단, 차수알림, 차수적기 } from './authoring-rounds.js';
import { PC환경, 돌발팝업값, 차례짜기, 폰환경 } from './authoring-run3-env.js';
import { 돌리기, 돌림상한, 보류번호들, 잡기풀림꼴, 파일글, 폰기록, 폰판들 } from './authoring-run3-phone-base.js';
import { type 폰계획됨 } from './authoring-run3-phone-prep.js';

/** 3단계 — 잡은 덤 디바이스는 무엇이 던져도 놓는다. 돌릴 디바이스가 하나도 없으면 끝 코드 2 */
export async function 묶음돌리기(c: 폰계획됨, 고장 = false) {
  const { 갈래, 폴더, 트리, env, 결과폴더, 머리, 기록, 도구, 셈, 주소, pc, 폰, PC게임, 팜, 앱, CLI폴더, 끈것, 나누기, 계정글, 계정들, 계정묶임, 파일묶음, 시드, 못돌림, 주폰, 앞판들, 끊긴, 다름, 일고르기, 고른, 빈폰들, 다시볼폰들, 시간, 처음폰, 미리일, 미리, 필요, 덤수, 묶음: 테스트수정 } = c;
  const 시작 = Date.now();
  let 묶음들: 묶음[] = [];
  let 단계: ReturnType<typeof 통들짜기>['단계'] = '같이';
  const 로그들: string[] = [];
  const 끊긴폰들: string[] = [];
  const 풀린폰들: string[] = [];
  const 빈묶음들: { 폰: string; 계정: number; 로그: string }[] = [];
  let 차수: 차수판단 | null = null;
  // 잡은 뒤로는 무엇이 던져도 놓는다 — 놓기를 놓쳐도 held-<번호> 기록으로 에이전트가 끝에 놓는다
  // 다시 보기가 정한 폰(최종 확인의 첫 디바이스)을 먼저 잡는다
  const 먼저쓸 = new Set(미리일.일들.flatMap((j) => (j.쓸폰 === undefined ? [] : [j.쓸폰])));
  const 잡을차례 = [...빈폰들].sort((a, b) => Number(먼저쓸.has(b)) - Number(먼저쓸.has(a)));
  const 고른덤 = pc ? [] : 고른.length > 0 ? await 고른폰잡기(팜, 잡을차례, Math.min(덤수, 빈폰들.length), CLI폴더) : await 덤폰잡기(팜, Math.min(덤수, 빈폰들.length), 앱, CLI폴더);
  // 멀티 디바이스 케이스는 고른 디바이스가 모자라도 빈 디바이스를 더 잡는다 — 정식 실행과 같다 (작성 §3.6 "묶기 · 배정 규칙" 4)
  const 모자란수 = 미리.단계 === '멀티' && 필요 > 0 ? 2 - (주폰 === null ? 0 : 1) - 고른덤.length : 0;
  const 잡은덤 = [...고른덤, ...(모자란수 > 0 ? await 덤폰잡기(팜, 모자란수, 앱, CLI폴더) : [])];
  const 덤 = 잡은덤.filter((p) => !끈것.폰들.has(p));
  const 폰들 = [...(주폰 === null ? [] : [주폰]), ...덤];
  let 늘리기끝: (() => Promise<void>) | undefined;
  try {
    // 팜이 고른 폰이 앞 차례에 끈 폰이면 바로 놓는다
    await 덤폰놓기(팜, 잡은덤.filter((p) => 끈것.폰들.has(p)), CLI폴더);
    if (폰들.length === 0) {
      console.error(`${머리} 잡은 ${pc ? 'PC' : '폰'} ${폰} 이 끊겼고${pc ? '' : ' 빈 폰도 없다'} — \`npx ${도구} release\` 뒤 \`hold ${pc ? '--pc ' : ''}--minutes 30\` 으로 다시 잡고 부른다`);
      return 2;
    }
    // 시간으로 나누지 않고 다 돈다 — 한도는 케이스마다 정식 실행과 같다(돌림상한)
    const { 일들: 이번일, 끝, 차수: 이번차수 } = 일고르기(앞판들, 다시볼폰들(폰들));
    차수 = 이번차수;
    // 새 차수는 실제로 실행할 때만 센다. 이번 실행의 판정 줄 때(시작)보다 늦지 않게 같은 때로 적는다
    if (이번차수.상태 === '새' && 이번일.length > 0) 차수적기(결과폴더, 기록, { 번: 이번차수.번, 시작, 대상: c.대상 });
    const 차수말 = 차수알림(머리, 이번차수, true);
    if (차수말 !== null) console.log(차수말);
    // 다른 디바이스 · 계정으로 다시 본 파일. 그 판정은 앞 실행과 같은 실행이라 앞 실행 하나당 두 번까지 Fail 누적에 안 센다 (작성-프로시저.md "Fail 이 누적 3번이면")
    const 다시본 = new Set(이번일.filter((j) => j.계정 !== null).map((j) => j.파일));
    const 먼저돎 = 이번일.some((j) => 끊긴.먼저.has(j.파일));
    const 이번통 = 통들짜기(이번일, 파일묶음, 시드, 계정들, 계정묶임);
    단계 = 이번통.단계;
    let 미룸: string[] = [];
    if (단계 === '멀티') {
      // 멀티 디바이스 케이스는 다른 묶음이 다 끝난 뒤 두 대로 돈다. 최종 확인 · 다시 보기는 두 디바이스의 역할을 바꾼다. 계정은 선언한 두 역할 그대로다
      const 멀티일 = 이번통.통들[0] ?? [];
      const 쌍 = 멀티일.length === 0 ? null : 두대고르기(폰들, 처음폰(멀티일[0]!.파일) ?? 멀티일[0]!.뺄폰, 끝 || 멀티일.some((j) => j.뺄폰 !== null));
      if (쌍 === null) {
        for (const j of 멀티일) 못돌림.add(j.파일);
        사건적기(결과폴더, '멀티못함', 멀티일.map((j) => j.파일));
        if (멀티일.length > 0) console.log(`${머리} ⚠️ 디바이스 두 대를 못 잡아 멀티 디바이스 케이스 ${멀티일.length}개를 안 돌렸다 — ${멀티일.map((j) => j.파일).join(' · ')}`);
      } else 묶음들 = [{ 폰: 쌍이름(...쌍), 계정: 1, 파일들: 멀티일.map((j) => j.파일) }];
    } else {
      const 담은 = 묶음으로(이번통.통들, 폰들, 시간, 끝 && 고른.length > 0 ? 처음폰 : () => null, (f) => 파일묶음.get(f) ?? -1);
      묶음들 = 담은.묶음들;
      미룸 = 담은.미룸;
      if (끝 && 고른.length > 0) 사건적기(결과폴더, '끝같은폰', 담은.못피함);
    }
    if (먼저돎) console.log(`${머리} 앞 부름 끝에 끊긴 프로시저 ${이번일.length}개를 파일마다 혼자 돌린다`);
    // 미룬 파일은 다음 부름이 실행한다. 최종 확인 기록이 없어 폰결과가 "최종 확인이 남은 프로시저"로 다시 부르게 한다 (작성 §3.6 "검증" 3)
    const 미룸말 = 미룸.length === 0 ? '' : `. 같은 계정으로 이어진 묶음끼리 앞 디바이스가 달라 ${미룸.length}개는 다음 부름에 앞 디바이스를 피해 실행한다: ${미룸.slice(0, 10).join(' · ')}${미룸.length > 10 ? ` · 외 ${미룸.length - 10}개` : ''}`;
    if (끝 && 묶음들.length > 0) console.log(`${머리} 최종 확인 — 도중에 다시 돌 것이 없어 정식 실행처럼 닿은 프로시저 ${이번일.length - 미룸.length}개를 처음부터 돈다${미룸말}`);
    // 고친 프로시저는 처음으로 통과 못 한 케이스부터 — 끊긴 것 · 폰 · 계정 다시 보기 · 최종 확인은 통째로 실행한다 (작성 §3.6 「돌려 보기」 「다 초록이면 다시 안 돈다」)
    // 테스트 수정 묶음은 수정 후 1번을 처음부터 실행한다 — 그 한 번이 파일의 확인이다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
    const 시작들 = new Map(
      끝 || 먼저돎 || 테스트수정 ? [] : 이번일.flatMap((j): [string, string][] => {
        const 케이스들 = 셈.목록(j.파일);
        const 시작 = j.계정 === null && 케이스들 !== null ? 시작케이스(케이스들, new Set([...보류번호들(트리, j.파일), ...다름번호들(다름, j.파일)]), 앞판들.get(j.파일)) : null;
        return 시작 === null ? [] : [[j.파일, 시작]];
      }),
    );
    if (시작들.size > 0) console.log(`${머리} 가운데부터 다시 도는 프로시저 ${시작들.size}개 — ${[...시작들].map(([f, t]) => `${f}(${t} 부터)`).join(' · ')}`);
    const 기록머리 = 끝 ? 끝머리(기록) : 기록;
    const 번호 = 다음기록번호(readdirSync(결과폴더), 기록머리);
    // 프로시저마다 Playwright 를 따로 띄운다 — 결과 파일이 프로시저마다 남아 도중에 꺼져도 끝난 프로시저는 다시 안 돌고, 전체 상한도 프로시저마다 받는다(작성-프로시저.md "돌려 보기").
    // 폰은 android 한 번, PC 는 선언한 윈도우 값마다 한 번이다(패드는 기록 이름의 PC 번호 꼬리로 가른다). 같은 번호에 회 꼬리(`.1`)를 붙여 이름이 겹치지 않게 한다 — 번호는 부름 하나에 하나다(바퀴 수 · AFX-F4-01 R6).
    // 가운데부터 도는 프로시저는 조 꼬리(`_1`), 끊긴 프로시저를 맨 먼저 다시 도는 판은 `_먼저` 를 붙인다. 고장 내 보기는 묶음째 한 번 띄운다 — 도중에 꺼지면 기록이 안 남아 일부러 낸 Fail 이 판정에 섞이지 않는다
    const 쓴자리 = new Map<string, number>();
    const 다음회 = (폰: string, 계정: number) => {
      const 회 = 쓴자리.get(`${폰}~${계정}`) ?? 0;
      쓴자리.set(`${폰}~${계정}`, 회 + 1);
      return 회;
    };
    const 차례들 = new Map(
      묶음들.map((b) => {
        const 띄울것 = 고장 ? [{ 시작: '', 파일들: b.파일들 }] : b.파일들.map((f) => ({ 시작: 시작들.get(f) ?? '', 파일들: [f] }));
        return [b, 띄울것.flatMap((g) => {
          const 회 = 다음회(b.폰, b.계정);
          return 차례짜기(pc, g.파일들, (f) => 파일글(트리, f), b.폰, (자리) => 묶음기록이름(기록머리, 번호, 자리, b.계정, { 회, 조: g.시작 === '' ? 0 : 1, 먼저: 먼저돎 })).map((c) => ({ ...c, 시작: g.시작 }));
        })];
      }),
    );
    // 케이스 수만큼 도는 동안 30분 잡기가 풀리지 않게 늘린다
    늘리기끝 = 잡기계속늘리기(팜, () => env.PLATFORM_APPIUM_TOKEN, 폰들, new Map(폰들.map((p) => [p, join(CLI폴더, p === 주폰 ? 'held' : `held-${p}`)])));
    const 묶음env = (계정: number) => {
      const 글 = 묶음계정글(계정글, 주소, 계정);
      return { ...env, PLATFORM_BASE_URL: 주소, PLATFORM_APP: 앱, ...(글 === undefined ? {} : { PLATFORM_ACCOUNTS: 글 }) };
    };
    // 시작 케이스는 늘 적는다 — 빈 값이면 kit 이 처음부터 돈다(이 명령을 띄운 셸의 값을 물려받지 않게). 멀티 디바이스는 둘째를 PLATFORM_DEVICE_UDID2 로 넘긴다(러너 §5.2)
    const 차례값들 = (자리: string, 시작케이스: string, 값: string) => {
      const [첫 = 자리, 둘] = 자리.split('+');
      return { ...폰환경(갈래, 첫), ...(둘 === undefined ? {} : { PLATFORM_DEVICE_UDID2: 둘 }), PLATFORM_GAME_POPUPS: 갈래 === '게임' ? 돌발팝업값(env[게임자료환경]) : '', PLATFORM_START_CASE: 시작케이스, ...(pc ? PC환경(값, PC게임!) : {}) };
    };
    // 프로시저 하나가 끝날 때마다 — 디바이스가 끊겼거나 게임 잡기가 풀렸으면 그 기록을 버리고 그 디바이스는 더 돌리지 않는다. 연결 오류로 빨개진 케이스를 「폰 차이」로 읽지 않게. 남은 것은 다음 차례에 남은 폰으로 돈다.
    // 아니면 Fail 누적 줄을 이유와 함께 바로 남긴다 — 도중에 꺼져도 끝난 프로시저의 Fail 이 빠지지 않는다. 순서 확인 판 · 고장 내 보기는 남기지 않는다(작성-프로시저.md "Fail 이 누적 3번이면")
    const 멈춘폰 = new Set<string>();
    const 끝난뒤 = async (폰: string, 이름: string, 파일들: readonly string[], 순서확인 = false) => {
      const 기록파일 = join(결과폴더, `${이름}.json`);
      if (!existsSync(기록파일)) return;
      const 판들 = 폰기록(결과폴더, 갈래, { test: (n) => n === `${이름}.json` }).판들;
      const 목록 = await 폰목록(팜);
      const 쌍 = 폰.split('+');
      // 게임 잡기 30분이 도중에 끝나면 팜이 409 로 거절한다 — 끊김으로 안 보이지만 케이스 탓 빨강이 아니다(BRP #15938 · 33건 중 27건).
      // 팜 목록에서 잡은 폰이 IDLE 일 때만 — 잡혀 있는데 409 면(토큰 어긋남 등) 다시 잡아도 같아 빨강으로 원인을 보인다. 앱 · 덤 폰은 에이전트 · 이 명령이 쥐는 잡기라 안 본다
      const 풀림 = 갈래 === '게임' && 주폰 !== null && 쌍.includes(주폰) && 목록?.find((p) => p.serial === 주폰)?.state === 'IDLE' && [...판들.values()].flat().some((p) => 잡기풀림꼴.test(p.오류 ?? ''));
      if (풀림 || 쌍.some((p) => 끊겼나(목록, p))) {
        const 들 = 풀림 ? 풀린폰들 : 끊긴폰들;
        들.push(...쌍.filter((p) => !들.includes(p)));
        멈춘폰.add(폰);
        renameSync(기록파일, `${기록파일}.끊김`);
        return;
      }
      if (고장 || 순서확인) return;
      const 명령 = 갈래 === '게임' ? 준비명령꼴(파일글(트리, `../docs/cases/${가이드접두사(new Map([...앞판들, ...판들]), 폴더)}.guide.md`)) : null;
      빨강줄적기(결과폴더, 기록, 준비붙이기(이번빨강줄들(파일들, 판들, c.대상, 시작, 셈.목록, 다시본, (f) => Fail이유(갈래, f, 명령)), (f, t) => 전제칸들(파일글(트리, f), t)));
    };
    // 한 디바이스에 담긴 묶음은 차례로, 디바이스끼리는 나란히 돈다. 한 PC 에서 값마다 차례로 돈다 — 게임 명령 포트가 PC 에 하나다
    const 폰별 = new Map<string, 묶음[]>();
    for (const b of 묶음들) 폰별.set(b.폰, [...(폰별.get(b.폰) ?? []), b]);
    await Promise.all(
      [...폰별.values()].map(async (bs) => {
        for (const b of bs) {
          for (const c of 차례들.get(b)!) {
            if (멈춘폰.has(b.폰)) return;
            로그들.push(join(결과폴더, `${c.이름}.log`));
            // 테스트 수정 묶음의 보통 실행은 실행 직전에 그 파일의 사본을 남긴다. 파일을 지정하지 않은 부름도 같다 (도메인/BTS §3.12 "테스트 수정 묶음" 고장 낸 파일은 실행 명령이 복원한다)
            if (테스트수정 && !고장) 사본남기기(결과폴더, 트리, c.파일들);
            await 돌리기(트리, 결과폴더, c.이름, c.파일들, 차례값들(b.폰, c.시작, c.값), 돌림상한(셈.수(c.파일들), pc), 묶음env(b.계정), c.값);
            await 끝난뒤(b.폰, c.이름, c.파일들);
          }
        }
      }),
    );
    // 결과를 못 낸 묶음 — 끊기거나 잡기가 풀린 디바이스가 아닌데 끝난 기록이 하나도 없다
    const 남은기록들 = new Set([...폰판들(결과폴더, 갈래).values()].flat().map((p) => p.기록));
    for (const b of 묶음들) {
      const 이름들 = 차례들.get(b)!.map((c) => c.이름);
      if (멈춘폰.has(b.폰) || 이름들.some((이름) => 남은기록들.has(`${이름}.json`))) continue;
      빈묶음들.push({ 폰: b.폰, 계정: b.계정, 로그: join(결과폴더, `${이름들[0]}.log`) });
      // 두 대가 결과를 못 낸 멀티 디바이스 케이스는 이번 부름에서 안 돈 것으로 두고 남은 것으로 안 센다 — 같은 쌍으로 곧바로 다시 부르지 않게
      if (b.폰.includes('+')) {
        for (const f of b.파일들) 못돌림.add(f);
        사건적기(결과폴더, '멀티못함', b.파일들);
      }
    }
    // 결과를 못 낸 묶음 — 잡은 폰 · 원래 계정이 아니면 그 폰(덤)과 그 계정(「일반 회원 N」)을 이 작성에서 끈다. 잡은 폰 · 원래 계정이면 지금처럼 로그를 보라고 한다. 멀티 디바이스는 두 대를 따로 끈다
    for (const b of 빈묶음들) for (const p of b.폰.split('+')) 끈묶음적기(결과폴더, p === 주폰 ? null : p, b.계정 === 1 ? null : b.계정);
    // 같이 돌다 빨간 케이스는 다른 디바이스가 쉬는 동안 혼자 한 번 더 돈다. 혼자 통과하면 계획 틀림이라 그때 다른 디바이스에서 돈 줄과 한 묶음이 되게 계획을 고친다.
    // 그때 다른 디바이스에서 겹쳐 돈 줄이 없으면 순서 확인 판으로 돈다 — 혼자 통과해도 같은 묶음 앞 케이스 탓이라 보통 빨강이다 (작성 §3.6 "검증" 2)
    // 테스트 수정 묶음은 혼자 다시 보지 않는다 — 다시 실행이 예산을 쓰고(MDA #16767 · 12개 파일에 1시간), 계획 틀림이 맡은 파일 밖 device-plan.json 을 바꿔 묶음 판정이 모든 파일을 PR 에서 뺀다
    if (단계 === '같이' && !pc && !테스트수정) {
      const { 틀린, 순서 } = await 혼자다시보기({
        // 묶음 안에서 맨 앞에 돈 프로시저는 앞 케이스가 없다 — 겹쳐 돈 줄이 없으면 혼자 다시 돌아도 같은 판이다
        배치: 묶음들.flatMap((b) => 차례들.get(b)!.map((c, i) => ({ 폰: b.폰, 계정: b.계정, 기록: `${c.이름}.json`, 파일: c.파일들[0]!, 시작: c.시작, 처음: i === 0 }))),
        판들: () => 폰판들(결과폴더, 갈래),
        돌리기: async (줄, 파일, 순서확인) => {
          if (멈춘폰.has(줄.폰)) return '';
          const 이름 = 묶음기록이름(기록머리, 번호, 줄.폰, 줄.계정, { 회: 다음회(줄.폰, 줄.계정), 조: 줄.시작 === '' ? 0 : 1, 순서: 순서확인 });
          로그들.push(join(결과폴더, `${이름}.log`));
          await 돌리기(트리, 결과폴더, 이름, [파일], 차례값들(줄.폰, 줄.시작, 'android'), 돌림상한(셈.수([파일]), false), 묶음env(줄.계정));
          await 끝난뒤(줄.폰, 이름, [파일], 순서확인);
          return `${이름}.json`;
        },
        줄번호읽기: 나누기.줄번호읽기, 계획: 나누기.계획, 계획자리: join(트리, 'tests', 폴더), 요청: env.AUTHORING_REQUEST, 결과폴더,
      });
      if (틀린.length > 0) console.log(`${머리} ⚠️ 계획 틀림 ${틀린.length}건(묶음을 합침) — 같이 돌면 빨갛고 혼자는 초록이다. ${계획파일} 에 "같이 돌면 실패" 데이터를 더해 다음부터 한 묶음으로 돈다: ${틀린.join(' · ')}`);
      if (순서.length > 0) console.log(`${머리} ⚠️ 같은 묶음 앞 케이스 탓 ${순서.length}건 — 같은 디바이스에서 혼자는 초록이고 그때 다른 디바이스에서 겹쳐 돈 줄이 없다. 정식 실행도 같은 차례로 돌아 빨갛다. 앞 케이스가 남긴 데이터에 기대지 않게 케이스를 고친다(기댄 데가 안 보이면 가끔 흔들리는 케이스다 — 기다림부터 본다): ${순서.join(' · ')}`);
    }
  } finally {
    await 늘리기끝?.();
    await 덤폰놓기(팜, 덤, CLI폴더);
  }
  return { 시작, 묶음들, 단계, 로그들, 끊긴폰들, 풀린폰들, 빈묶음들, 폰들, 차수 };
}

export type 돈묶음 = Exclude<Awaited<ReturnType<typeof 묶음돌리기>>, number>;
