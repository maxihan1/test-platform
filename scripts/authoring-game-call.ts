// 게임 함수 부르기 — 게임 배우기 · 케이스 작성 메인이 할당한 디바이스에서 게임 함수를 불러 보고, 부른 함수와 앞뒤 값을 기록으로 남긴다 (도메인/게임 §3.10 "게임 함수 부르기" · 사용자 2026-12-04 "배우기는 배우기 위해서 모든걸 사용한다")
// 쓰는 법: npx tsx scripts/authoring-game-call.ts <자료 폴더> --call '<주소>|<컴포넌트.메서드>[|<인자1>,<인자2>]' [--call …] [--read '<주소>|<컴포넌트.칸>' …]
// 남긴 기록(game-play/<시각>-함수부르기.json)이 케이스 setupCall 의 근거다(authoring-check-game-setup). 부른 뒤 같은 판은 치트로 적혀 승패 · 판 수 근거가 아니다
import { pathToFileURL } from 'node:url';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 치트표시쓰기 } from './authoring-game-cheat-mark.js';
import { type 부름, type 자리, 부름글, 부름읽기, 자리읽기 } from './authoring-game-info-args.js';
import { 기록남기기 } from './authoring-game-play-log.js';
import { 상태읽기 } from './authoring-learn-io.js';
import { 놀이치트막음 } from './authoring-learn-play.js';
import type { 조작결과 } from './authoring-game-play-result.js';
import { 비밀가리기 } from './authoring-reverse.js';
import { 게임환경, 돌발팝업값 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

const 부름상한 = 5;
const 읽기상한 = 10;
const 쓰는법 = "쓰는 법: npx tsx scripts/authoring-game-call.ts <자료 폴더> --call '<주소>|<컴포넌트.메서드>[|<인자1>,<인자2>]' [--call …] [--read '<주소>|<컴포넌트.칸>' …]";

const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export interface 부르기깃발 {
  자료: string;
  부름들: 부름[];
  /** 부르기 앞뒤에 읽어 비교할 칸 */
  읽기: 자리[];
}

/** 인자를 읽는다. 틀리면 이유 글을 돌려준다 */
export function 부르기깃발읽기(인자: readonly string[]): 부르기깃발 | string {
  const 남음: string[] = [];
  const 부름들: 부름[] = [];
  const 읽기: 자리[] = [];
  for (let i = 0; i < 인자.length; i += 1) {
    const x = 인자[i]!;
    const 값 = 인자[i + 1];
    if (x === '--call') {
      const 부 = 값 === undefined ? null : 부름읽기(값);
      if (부 === null) return "--call 은 '<주소>|<컴포넌트.메서드>' 나 '<주소>|<컴포넌트.메서드>|<인자1>,<인자2>' 로 준다";
      부름들.push(부);
      i += 1;
    } else if (x === '--read') {
      const 자 = 값 === undefined ? null : 자리읽기(값);
      if (자 === null) return "--read 는 '<주소>|<컴포넌트.칸>' 로 준다 — 부르기 앞뒤에 읽어 비교할 칸";
      읽기.push(자);
      i += 1;
    } else 남음.push(x);
  }
  const [자료, ...남은] = 남음;
  if (자료 === undefined || 남은.length > 0) return '자료 폴더 하나와 --call 을 준다';
  if (부름들.length === 0) return '--call 을 하나 이상 준다';
  if (부름들.length > 부름상한) return `--call 은 ${부름상한}개까지 — 도우미 하나에 명령 하나라 행마다 따로 불러 본다`;
  if (읽기.length > 읽기상한) return `--read 는 ${읽기상한}개까지`;
  return { 자료, 부름들, 읽기 };
}

// 빈 글 · 가르개(" · " " → ")가 든 글은 따옴표로 감싼다. 경고 비교 항목을 빠른 검사가 다시 가른다
const 값글 = (v: unknown): string => (v === undefined ? '없음' : typeof v === 'string' && v !== '' && !/ · | → /.test(v) ? v : JSON.stringify(v));

/** 상태 설정 행 경고 칸에 적을 앞뒤 비교 — "<컴포넌트.칸> <앞> → <뒤>" 를 " · " 로 잇는다(빠른 검사 authoring-check-game-prep 이 이 형태를 읽는다) */
export const 비교글 = (읽기: readonly 자리[], 앞: readonly string[], 뒤: readonly string[]): string => 읽기.map((x, i) => `${x.칸} ${앞[i]!} → ${뒤[i]!}`).join(' · ');

/** 0 다 불렀다 · 1 하나라도 실패했다 · 2 부를 수 없다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  const 깃발 = 부르기깃발읽기(인자);
  if (typeof 깃발 === 'string') {
    console.error(`[함수 부르기] ${깃발}\n${쓰는법}`);
    return 2;
  }
  const { 자료, 부름들, 읽기 } = 깃발;
  const 치트막음 = 놀이치트막음(상태읽기(자료).단계, '게임 함수 부르기');
  if (치트막음 !== null) {
    console.error(`[함수 부르기] ${치트막음}`);
    return 2;
  }
  const 폰 = 잡은폰(트리);
  if (폰 === null) {
    console.error('[함수 부르기] 할당한 디바이스가 없다 — `npx tsx scripts/authoring-game-hold.ts`(PC 게임은 `--pc`)로 할당하고 게임을 켠 뒤 다시 부른다');
    return 2;
  }
  let 비밀들: string[];
  let game: Game;
  try {
    비밀들 = 환경비밀번호들(env);
    game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰), PLATFORM_PAD: '', PLATFORM_GAME_POPUPS: 돌발팝업값(자료) })));
  } catch (e) {
    console.error(`[함수 부르기] 게임에 못 붙었다 — ${까닭(e)}`);
    return 2;
  }
  const 못한것: string[] = [];
  const 다읽기 = async (): Promise<string[]> => {
    const 값들: string[] = [];
    for (const x of 읽기) {
      try {
        값들.push(값글(await game.get(x.주소, x.칸)));
      } catch (e) {
        값들.push('못 읽음');
        못한것.push(`읽기 ${x.주소}|${x.칸}: ${까닭(e)}`);
      }
    }
    return 값들;
  };
  const 시작 = Date.now();
  const 앞 = await 다읽기();
  const 결과: string[] = [];
  let 부른수 = 0;
  for (const 부 of 부름들) {
    try {
      const 답 = await game.callMethod(부.주소, 부.메서드, 부.인자 ?? []);
      부른수 += 1;
      결과.push(`${부름글(부)} → ${값글(답)}`);
    } catch (e) {
      // "<부름글>: " 로 시작해야 배운 준비 함수(authoring-check-game-setup)가 실패한 함수를 뺀다
      못한것.push(`${부름글(부)}: ${까닭(e)}`);
    }
  }
  const 뒤 = await 다읽기();
  // 함수가 게임 상태를 바꿨을 수 있다. 답이 늦어 실패로 남았어도 게임에서는 돌았을 수 있어 늘 치트 표시를 단다(이어 부른 조작 도우미 판 기록이 치트가, 그 판에서 읽은 값 파일이 진행만이 된다)
  const 장면 = await game.scenes().then((s) => (typeof s.active === 'string' ? s.active : null), () => null);
  const 표시못씀 = 치트표시쓰기(자료, 장면, 부름들.map(부름글));
  if (표시못씀 !== null) 못한것.push(`치트 표시 파일 쓰기: ${표시못씀}`);
  const 비교 = 읽기.length === 0 ? null : 비교글(읽기, 앞, 뒤);
  const r: 조작결과 & { 치트: true; call: string[] } = {
    값: { 함수부르기: { 결과, ...(비교 === null ? {} : { 비교 }) } }, 걸린ms: Date.now() - 시작, 로그: [], 게임오류: [], 알림: [], 못한것, 배율: null, 배율바꿈: false, 통신오류: null, 입력못놓음: false,
    도중화면: [], 도중간격ms: 0, 알림말: [], 멈춘채: false, 치트: true, call: 부름들.map(부름글),
  };
  // 기록 인자에는 작성 폴더 경로를 안 싣는다. 만든길(authoring-game-made-path)이 이 인자를 케이스로 옮길 차례로 보여 준다
  const 기록 = 기록남기기(자료, '함수부르기', 인자.filter((x) => x !== 자료), r, 비밀들);
  console.log(비밀가리기([
    `[함수 부르기] ${부른수}/${부름들.length}개 불렀다${기록 === null ? '' : ` · 기록 ${기록}.json`}`,
    ...결과,
    ...(비교 === null ? ['--read 를 안 줘서 앞뒤 비교가 없다 — 상태 설정 행으로 남길 함수면 바뀌는 칸을 --read 로 주고 다시 불러 본다'] : [`경고 칸에 적을 비교: ${비교}`]),
    '이 판은 치트로 적힌다 — 이어 부르는 조작 도우미 기록도 승패 · 판 수 근거가 아니다(장면을 떠나면 풀린다)',
    ...(못한것.length === 0 ? [] : [`못 한 것: ${못한것.slice(0, 8).join(' · ')}`]),
  ].join('\n'), 비밀들));
  return 부른수 === 부름들.length ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await 실행(process.argv.slice(2)));
}
