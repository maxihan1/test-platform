// 10판 확인 — 이기는 미션에 쓸 작전(조작 도우미 함수)을 원래 속도로 되풀이해 다 이기는지 본다. AI 없이 스크립트만 돈다 (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
// 함수는 어디서 불려도 그 판의 시작 조건을 맞추고 한 판을 끝까지 한 뒤 { 이김: true | false } 를 돌려준다
// 쓰는 법: npx tsx scripts/authoring-game-wins.ts <테스트 폴더> <도우미 파일 이름> <함수> ['<인자 JSON 배열>'] [--max <한 판 초 — 1800까지>] — 0 다 이김 · 1 졌다 · 2 부를 수 없음(판을 안 셈) · 3 남음(같은 명령을 다시)
// 작성 자식이 부르면 판은 셸과 떨어진 일꾼이 돈다(authoring-game-wins-bg.ts) — 이 명령은 8분까지 기다리고 3 으로 돌아간다. 일꾼은 부름 예산 없이 판마다 끝까지 돈다
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { gameLink } from '@platform/kit/game';
import type { Link } from 'control-cli';

import { 게임자료환경 } from './authoring-check-game.js';
import { 부를준비 } from './authoring-game-play-call.js';
import { 기본손잡이, 끝적기, 뒤에서돌리기, 일꾼깃발 } from './authoring-game-wins-bg.js';
import { 남은할당ms, 잡기계속늘리기 } from './authoring-phone-farm.js';
import { 잡은폰 } from './authoring-run3-game.js';
import { 기록남기기 } from './authoring-game-play-log.js';
import { type 조작결과, 돌린다 } from './authoring-game-play.js';
import { type 판수, 다채웠나, 이긴판읽기, 이긴판적기, 채울판 } from './authoring-game-wins-log.js';
import { 지금지도 } from './authoring-game-find.js';
import { 나아감열쇠, 나아감자리 } from './authoring-learn-check.js';
import { 비밀가리기 } from './authoring-reverse.js';

const 머리 = '[10판]';
/** 한 번 부름 — 셸 명령의 최대 한도(10분) 안이다. 한 판의 한도에 게임에 붙고 거두는 시간을 더해 들어갈 때만 다음 판을 시작한다 */
const 부름ms = 9 * 60_000;
const 붙고거두기ms = 60_000;
/** 일꾼의 판 하나 한도(초) — 셸에 안 묶여 긴 맵(16116 첫 맵 약 11분)도 끝까지 돈다 */
export const 일꾼최대초 = 1800;
/** 할당이 이만큼 안으로 끝나 가는데 안 늘었으면 더 기다리지 않는다 — 일꾼이 5분마다 늘리고 VISION 은 끝나기 10분 전부터 늘려 준다 */
const 늘림포기ms = 5 * 60_000;
const 다시볼ms = 60_000;

/**
 * 판을 직접 돌린다 — 일꾼이면 판 하나 한도가 30분이고, 부름 예산(9분) 대신 남은 할당 안에 다음 판이 들어갈 때만 시작한다.
 * 안 들어가면 일꾼이 할당을 늘릴 때까지 기다린다. 도중에 반납하면 게임 · 저장 데이터가 지워지고, 할당 중에 hold 를 다시 부르면 거절된다(exclusive · AFX-F8-01)
 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link, 지금: () => number = Date.now, 일꾼?: { 남은ms: () => Promise<number | null>; 쉬기?: (ms: number) => Promise<void> }): Promise<number> {
  const 것 = await 부를준비('authoring-game-wins', 머리, 인자, 트리, env, 일꾼 === undefined ? undefined : 일꾼최대초);
  if (것 === null) return 2;
  const { 폴더, 파일, 이름, 넘길, 초, 비밀들, 자료 } = 것;
  if (것.화면초 !== undefined || 것.멈춤 || 것.계획 !== undefined) {
    console.error(`${머리} --shots · --freeze · --plan 은 못 쓴다 — 10판 확인은 원래 속도 · 같은 조건으로만 돈다`);
    return 2;
  }
  if (!자료) {
    console.error(`${머리} 자료 폴더를 모른다 — 작성 에이전트의 자식만 부른다`);
    return 2;
  }
  const 작전 = { 파일, 함수: 이름, 인자: 넘길 };
  let 판: 판수 = 이긴판읽기(자료, 트리, 폴더, 작전);
  const 끝말 = (): string => `${머리} ${이름} ${JSON.stringify(넘길)} — 이김 ${판.이김} / ${채울판}${판.짐 > 0 ? ` · 짐 ${판.짐}` : ''}`;
  if (판.짐 > 0) {
    // 졌던 작전을 이길 때까지 다시 돌리면 확인이 아니다
    console.log(`${끝말()} — 이 작전은 이미 졌다. 작전을 고치거나 시작 조건을 쉽게 맞춘 뒤(함수나 인자가 바뀌면 처음부터 센다) 다시 부른다`);
    return 1;
  }
  // 나아감이 정해진 게임은 판마다 출발점이 같아야 센다(2026-11-26 사용자 — 스테이지 없는 게임은 「같은 출발점에서 열 번 다 목표 숫자」)
  const 출발자리 = 나아감자리(지금지도(자료)?.줄들.find((x) => x.key === 나아감열쇠 && x.learned !== null)?.learned?.data) ?? undefined;
  const 끊기 = new AbortController();
  const 끊음 = (): void => 끊기.abort();
  process.once('SIGTERM', 끊음);
  process.once('SIGINT', 끊음);
  const 못셈 = (왜: string): number => {
    console.error(비밀가리기(`${머리} 이 판은 안 셈 — ${왜}. ${끝말()}`, 비밀들));
    return 2;
  };
  try {
    const 시작 = 지금();
    for (let 첫 = true; !다채웠나(판); 첫 = false) {
      // 일꾼은 할당이 끝나기 전에 끝날 판만 시작한다 — 할당이 끝나면 팜이 명령을 거절해 그 판을 못 센다. 모자라면 일꾼이 늘릴 때까지 기다린다
      if (일꾼 !== undefined) {
        const 판ms = 초 * 1000 + 붙고거두기ms;
        let 남음 = await 일꾼.남은ms();
        while (남음 !== null && 남음 < 판ms && 남음 > 늘림포기ms) {
          await (일꾼.쉬기 ?? ((ms: number) => new Promise<void>((깨운다) => setTimeout(깨운다, ms))))(다시볼ms);
          남음 = await 일꾼.남은ms();
        }
        if (남음 === null || 남음 < 판ms) {
          console.log(`${끝말()} — ${남음 === null ? '할당 남은 시간을 못 읽었다' : '할당이 늘지 않았다'}. 같은 명령을 한 번 더 부른다. 또 이 줄이면 할당이 풀린 것이니 다시 할당한 뒤(\`npx tsx scripts/authoring-game-hold.ts\` · PC 는 \`--pc\` → 게임을 다시 연다) 같은 명령을 부른다. 할당 중에 hold 를 다시 부르면 이미 사용 중이라 거절된다`);
          return 3;
        }
      }
      if (일꾼 === undefined && !첫 && 지금() - 시작 + 초 * 1000 + 붙고거두기ms > 부름ms) {
        console.log(`${끝말()} — 남았다. 같은 명령을 다시 부른다(디바이스를 새로 잡았으면 함수가 그 자리까지 다시 간다)`);
        return 3;
      }
      let r: 조작결과;
      try {
        r = await 돌린다(길 ?? (await gameLink(것.환경)), 것.함수, 것.환경, 초 * 1000, 끊기.signal, { 자료, ...(출발자리 === undefined ? {} : { 출발: 출발자리 }) });
      } catch (e) {
        return 못셈(`게임에 못 붙었다(${e instanceof Error ? e.message : String(e)})`);
      }
      const 기록 = 기록남기기(자료, 이름, 넘길, r, 비밀들);
      // 「판이 안 흐른다」 같은 알림을 여기서도 보인다 — 안 보이면 멈춘 게임에서 진 판의 까닭이 묻힌다
      for (const 말 of r.알림말) console.log(비밀가리기(`${머리} ${말}`, 비밀들));
      if (r.멈춘채) return 못셈('멈춰 둔 게임을 못 풀었다 — 판이 안 흐른다');
      // 멈춘 화면(0배)에서 시작하는 것은 게임이 멈춘 것이다 — 그 밖의 배율은 원래 속도가 아니다
      if (r.배율바꿈 || (r.배율 !== null && r.배율 !== 0 && r.배율 !== 1)) return 못셈(`원래 속도가 아니다(${r.배율바꿈 ? '함수가 시간 배율을 바꿨다' : `배율 ${r.배율}`}) — \`npx control-cli -s=g timescale-set 1\` 뒤 다시 부른다`);
      // 작전 탓이 아닌 판 — 밖에서 끊음 · 입력을 못 놓음 · 명령의 답을 못 받고 못 이김(팜 거절 · 시간 초과). 답을 못 받고도 이긴 판은 이긴 것이다
      if (끊기.signal.aborted || r.입력못놓음) return 못셈(r.오류 ?? '밖에서 끊음');
      if (r.통신오류 !== null && (r.값 as { 이김?: unknown } | null | undefined)?.이김 !== true) return 못셈(`명령의 답을 못 받았다(${r.통신오류})`);
      const 이김 = r.오류 === undefined ? (r.값 as { 이김?: unknown } | null | undefined)?.이김 : false;
      if (typeof 이김 !== 'boolean') return 못셈('함수가 { 이김: true | false } 를 돌려주지 않았다');
      if (출발자리 !== undefined) {
        if (r.출발 === null || r.출발 === undefined) return 못셈('판을 시작할 때 나아감을 못 읽었다');
        if (판.출발 !== undefined && r.출발 !== 판.출발) return 못셈(`출발점이 다르다(첫 판 나아감 ${판.출발} · 이 판 ${r.출발}) — 함수가 시작 조건부터 같은 자리로 맞춰야 한다. 되돌릴 수 없는 게임이면 이 작전은 미션에 못 쓴다`);
        판 = { ...판, 출발: r.출발 };
      }
      판 = 이김 ? { ...판, 이김: 판.이김 + 1 } : { ...판, 짐: 판.짐 + 1 };
      이긴판적기(자료, 트리, 폴더, 작전, 판);
      console.log(비밀가리기(`${머리} ${판.이김 + 판.짐}판째 ${이김 ? '이김' : `짐${r.오류 === undefined ? '' : `(${r.오류})`}`} · ${(r.걸린ms / 1000).toFixed(1)}초${기록 === null ? '' : ` · 기록 ${기록}.json`}`, 비밀들));
      if (!이김) {
        console.log(`${끝말()} — 다 이긴 작전이 아니다. 시작 조건을 쉽게 맞춰도 안 되면 케이스 이름 머리에 「작전 미확인 — 」을 달아 넣는다(game-control.md §5)`);
        return 1;
      }
    }
    console.log(`${끝말()} — 다 이겼다`);
    return 0;
  } finally {
    process.off('SIGTERM', 끊음);
    process.off('SIGINT', 끊음);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // 막힌 명령을 기다리는 함수가 남아 있을 수 있다 — 바로 끝낸다
  const 인자 = process.argv.slice(2);
  const 자료 = process.env[게임자료환경];
  if (인자.includes(일꾼깃발)) {
    let 코드 = 2;
    // 판을 도는 동안 할당을 5분마다 늘린다 — 돌려 보기 명령(authoring-run3-game)과 같다. 늘면 held 시각도 새로 찍힌다
    const 폰 = 잡은폰(process.cwd());
    const 팜 = { 부르기: fetch, 주소: (process.env.PLATFORM_APPIUM_URL ?? '').replace(/\/wd\/hub\/?$/, '') };
    const 토큰 = () => process.env.PLATFORM_APPIUM_TOKEN;
    const 늘리기끝 = 폰 === null || 팜.주소 === '' ? async () => {} : 잡기계속늘리기(팜, 토큰, [폰], new Map([[폰, join(process.cwd(), '.control-cli', 'held')]]));
    try {
      코드 = await 실행(인자.filter((x) => x !== 일꾼깃발), process.cwd(), process.env, undefined, Date.now, { 남은ms: () => (폰 === null || 팜.주소 === '' ? Promise.resolve(null) : 남은할당ms({ ...팜, 토큰: 토큰() }, 폰)) });
    } catch (e) {
      console.error(`${머리} 일꾼이 멈췄다 — ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      await 늘리기끝();
    }
    if (자료 !== undefined) 끝적기(자료, 코드);
    process.exit(코드);
  }
  // 자료 폴더가 없으면(작성 자식 밖) 일꾼 없이 바로 돌고 실행이 자료 폴더를 모른다고 알린다
  process.exit(자료 === undefined ? await 실행(인자) : await 뒤에서돌리기(인자, 자료, 기본손잡이(자료, process.cwd(), process.argv[1])));
}
