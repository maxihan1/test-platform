// 탐색적 테스트 기록 명령. 탐색 · 재현 확인 세션의 AI 가 해 본 것과 결함 의심을 이 명령으로 적는다. 부를 때마다 자료 폴더 xt/record.jsonl 에 한 줄씩 남아, 세션이 도중에 끊겨도 그때까지의 기록이 남는다 (도메인/탐색적테스트 §3.18 "기록 명령")
// 쓰는 법: npx tsx scripts/authoring-xt.ts <시도|의심|못해본것|질문|확인|비교> '<JSON>'  (JSON 은 표준 입력으로 줘도 된다). 0 적었다 · 1 받지 않았다 · 2 부를 수 없다
import { randomUUID } from 'node:crypto';
import { appendFileSync, lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 녹화읽기 } from './authoring-game-play-call.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';
import { 조작기록자리 } from './authoring-game-play-log.js';
import { 폴더인가 } from './authoring-screens-keep-io.js';
import { type 단계, type 영상, type 오류자리, type 줄, 기록길, 기록폴더, 모으기, 받는종류, 상한, 종류들, 줄들읽기, 줄만들기, 확인모으기 } from './authoring-xt-record.js';
import { 걸을칸남음 } from './authoring-xt-map.js';
import { PNG줄이기 } from './authoring-xt-png.js';

/** 에이전트가 세션마다 주는 환경값. 지금 단계와, 재현 확인에서 맡은 의심 번호 */
export const 단계환경 = 'AUTHORING_XT';
export const 번호환경 = 'AUTHORING_XT_SEQS';
/** 조작 도우미가 방금 완료되었으면 그때를 일이 일어난 때로 본다. AI 가 화면을 보고 적기까지 시간이 걸린다 */
const 방금_ms = 3 * 60_000;
const 그림기다림_ms = 40_000;
const 오류기다림_ms = 8_000;

/** 비워 두면 화면에 "없음"으로 보인다. 읽지 못한 것과 오류가 없는 것은 다르다 */
const 오류못읽음 = '게임 오류를 읽지 못했습니다';

const 이유글 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const 안에 = <T>(일: Promise<T>, ms: number): Promise<T> => {
  let 시계: NodeJS.Timeout | undefined;
  return Promise.race([일, new Promise<never>((_, 거절) => (시계 = setTimeout(() => 거절(new Error(`${String(ms / 1000)}초 안에 답이 없다`)), ms)))]).finally(() => clearTimeout(시계));
};

/** 녹화에서의 위치. PC 를 할당한 때가 녹화 시작이다 */
export function 영상위치(트리: string, 자료: string, 지금 = Date.now()): 영상 {
  const 녹화 = 녹화읽기(트리);
  if (녹화 === undefined) return null;
  const 폴더 = join(자료, 조작기록자리);
  const 조작때 = !폴더인가(폴더) ? 0 : Math.max(0, ...readdirSync(폴더).filter((n) => n.endsWith('.json')).map((n) => lstatSync(join(폴더, n)).mtimeMs));
  const 때 = 조작때 >= 녹화.잡은때 && 조작때 <= 지금 && 지금 - 조작때 <= 방금_ms ? 조작때 : 지금;
  return { session: 녹화.세션, at: Math.max(0, Math.round((때 - 녹화.잡은때) / 100) / 10) };
}

/** 이 의심을 해 본 시도들보다 앞에 읽은 오류. 그 뒤에 난 오류만 붙인다. 시도를 바로 앞에 적으므로 마지막 줄의 것을 쓰면 그 시도에서 난 오류가 빠진다 */
export function 오류시작(줄들: readonly 줄[], tries: number): 오류자리 {
  let 셈 = 0;
  for (let i = 줄들.length - 1; i >= 0; i -= 1) {
    const x = 줄들[i]!;
    if (셈 >= tries && (x.t === '시도' || x.t === '의심') && x.err !== null) return x.err;
    if (x.t === '시도') 셈 += x.count;
  }
  return null;
}

type 게임손 = Pick<Game, 'screenshot' | 'errors'>;
async function 게임열기(트리: string, env: NodeJS.ProcessEnv, 길?: Link): Promise<게임손 | { 못함: string }> {
  const 디바이스 = 잡은폰(트리);
  if (디바이스 === null) return { 못함: '할당한 PC 가 없다' };
  try {
    return new Game(길 ?? (await gameLink({ ...env, ...게임환경(디바이스) })));
  } catch (e) {
    return { 못함: 이유글(e) };
  }
}

async function 오류읽기(게임: 게임손, 부터: 오류자리): Promise<{ 마지막: 오류자리; 글: string }> {
  const { errors } = await 안에(게임.errors(0), 오류기다림_ms);
  const 때 = (e: (typeof errors)[number]): string => e.occurredAt ?? e.time;
  const 끝 = errors.at(-1);
  // 그때 읽은 오류가 그대로 있으면 그 뒤 것만, 없으면 게임을 다시 켠 것이라 전부 이번 것이다
  const 시작 = 부터 !== null && errors.some((e) => e.seq === 부터.seq && 때(e) === 부터.at) ? 부터.seq : 0;
  const 줄들 = errors.filter((e) => e.seq > 시작 && e.type.includes('Exception')).map((e) => `${때(e)} ${e.type} ${e.message}${e.stack === '' ? '' : `\n${e.stack}`}`);
  return { 마지막: 끝 === undefined ? null : { seq: 끝.seq, at: 때(끝) }, 글: 줄들.join('\n') };
}

async function 그림담기(게임: 게임손, 폴더: string): Promise<string> {
  const 이름 = `${randomUUID().slice(0, 8)}.png`;
  writeFileSync(join(폴더, 이름), PNG줄이기(await 안에(게임.screenshot('png'), 그림기다림_ms)), { flag: 'wx' });
  return 이름;
}

export async function 실행(인자: readonly string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link, 입력 = (): string => readFileSync(0, 'utf8')): Promise<{ 코드: 0 | 1 | 2; 글: string }> {
  const 못부름 = (글: string) => ({ 코드: 2 as const, 글: `[기록] ${글}` });
  const 거절 = (글: string) => ({ 코드: 1 as const, 글: `[기록] 저장하지 않았다. ${글}` });
  const t = 종류들.find((x) => x === 인자[0]);
  if (t === undefined) return 못부름(`쓰는 법: npx tsx scripts/authoring-xt.ts <${종류들.join('|')}> '<JSON>'`);
  const 자료 = env[게임자료환경];
  const 단계 = env[단계환경] as 단계 | undefined;
  if (!자료 || 단계 === undefined || !Object.hasOwn(받는종류, 단계)) return 못부름('탐색 세션 안에서만 쓴다');
  if (!받는종류[단계].includes(t)) return 거절(`지금(${단계})은 ${받는종류[단계].join(' · ')} 만 적는다`);
  const 폴더 = join(자료, 기록폴더);
  let 받은: unknown;
  let 비밀들: string[];
  try {
    받은 = JSON.parse(인자[1] ?? 입력());
    비밀들 = [...환경비밀번호들(env), ...[env.PLATFORM_APPIUM_TOKEN].filter((x): x is string => x !== undefined && x.length >= 8)];
  } catch (e) {
    return 거절(`JSON 을 읽지 못했다: ${이유글(e)}`);
  }
  // 영상 위치 · 그림 · 오류와, 맵 점검에서 걸을 칸이 남았는지는 명령이 붙인다. AI 가 준 값은 쓰지 않는다
  const 입력값 = typeof 받은 === 'object' && 받은 !== null && !Array.isArray(받은) ? { ...받은, video: null, 그림: null, err: null, errors: null, 칸남음: 걸을칸남음(자료) } : 받은;
  const 처음 = 줄만들기(t, 입력값, 비밀들);
  if ('이유' in 처음) return 거절(처음.이유);
  const 앞줄들 = 줄들읽기(자료, 비밀들);
  const 막음 = 막을까(처음.줄, 앞줄들, env);
  if (막음 !== null) return 거절(막음);

  const 덧붙임: Record<string, unknown> = {};
  const 알림: string[] = [];
  if (t === '시도' || t === '의심' || t === '확인') {
    const 게임 = await 게임열기(트리, env, 길);
    if ('못함' in 게임) {
      if (t !== '시도') 알림.push(`그림 없이 저장했다(${게임.못함})`);
      if (t === '의심') 덧붙임.errors = 오류못읽음;
    } else {
      if (t !== '확인') {
        try {
          const 오류 = await 오류읽기(게임, 처음.줄.t === '의심' ? 오류시작(앞줄들, 처음.줄.tries) : null);
          덧붙임.err = 오류.마지막;
          if (t === '의심') Object.assign(덧붙임, { errors: 오류.글 }), 알림.push(오류.글 === '' ? '게임 오류 없음' : '게임 오류를 붙였다');
        } catch (e) {
          if (t === '의심') Object.assign(덧붙임, { errors: 오류못읽음 }), 알림.push(`게임 오류를 읽지 못했다(${이유글(e)})`);
        }
      }
      if (t !== '시도') {
        try {
          덧붙임.그림 = await 그림담기(게임, 폴더);
          알림.push('그림 저장');
        } catch (e) {
          알림.push(`그림 없이 저장했다(${이유글(e)})`);
        }
      }
    }
    if (t !== '시도') {
      const 영상 = 영상위치(트리, 자료);
      덧붙임.video = 영상;
      알림.push(영상 === null ? '녹화 번호가 없어 영상 위치를 적지 못했다' : `영상 위치 ${String(Math.floor(영상.at / 60))}분 ${String(Math.floor(영상.at % 60))}초`);
    }
  }
  const 다시 = 줄만들기(t, { ...처음.줄, ...덧붙임 }, 비밀들);
  if ('이유' in 다시) return 거절(다시.이유);
  // 한 줄씩 이어 쓴다. 명령 둘이 같이 돌아도 앞 기록을 덮지 않는다
  appendFileSync(기록길(자료), `${JSON.stringify(다시.줄)}\n`);
  const 잘린 = [...new Set([...처음.잘린, ...다시.잘린])];
  if (잘린.length > 0) 알림.push(`길어서 잘랐다: ${잘린.join(' · ')}까지`);
  return { 코드: 0, 글: [`[기록] ${답글(다시.줄, 줄들읽기(자료, 비밀들), env)}`, ...알림.map((x) => `  ${x}`)].join('\n') };
}

/** 상한이 찼거나 맡지 않은 번호면 이유 */
function 막을까(x: 줄, 앞: readonly 줄[], env: NodeJS.ProcessEnv): string | null {
  const 지금 = 모으기(앞);
  if (x.t === '시도' && 지금.그만) return 그만글;
  if (x.t === '시도' && 지금.tried.length >= 상한.시도) return `시도는 ${String(상한.시도)}건까지다`;
  if (x.t === '의심' && 지금.findings.length >= 상한.의심) return `결함 의심은 목표 하나에 ${String(상한.의심)}건까지다`;
  if (x.t === '못해본것' && 지금.notTried.length >= 상한.못해본것) return `못 해 본 것은 ${String(상한.못해본것)}건까지다`;
  if (x.t === '질문' && 지금.questions.length >= 상한.질문) return `기획 질문은 ${String(상한.질문)}건까지다`;
  if (x.t !== '확인' && x.t !== '비교') return null;
  if (!(env[번호환경] ?? '').split(',').includes(String(x.seq))) return `${String(x.seq)}번은 지시문에 없는 번호다`;
  const 본 = 확인모으기(앞, x.seq).length;
  if (x.t === '확인' && 본 >= 상한.확인) return `${String(x.seq)}번은 이미 두 번 적었다. 다음 번호로 간다`;
  if (x.t === '비교' && x.n > 본) return `${String(x.seq)}번은 ${String(본)}번만 해 봤다`;
  return null;
}

const 그만글 = '더 알게 된 것이 없는 시도가 다섯 번 이어졌다. 이 목표를 종료한다. 다른 것을 더 해 보지 말고 "탐색 완료" 한 줄만 쓰고 끝낸다';

function 답글(x: 줄, 줄들: readonly 줄[], env: NodeJS.ProcessEnv): string {
  const r = 모으기(줄들);
  if (x.t === '시도') return r.그만 ? 그만글 : `시도 ${String(r.tried.length)}번째 저장`;
  if (x.t === '의심') return `결함 의심 ${String(r.findings.length)}번 저장`;
  if (x.t === '못해본것') return `못 해 본 것 ${String(r.notTried.length)}건째 저장`;
  if (x.t === '질문') return `기획 질문 ${String(r.questions.length)}건째 저장`;
  const 번호들 = (env[번호환경] ?? '').split(',').map(Number);
  if (x.t === '비교') {
    const 남은 = 번호들.flatMap((s) => 확인모으기(줄들, s).flatMap((y, i) => (y.same === null ? [`${String(s)}번의 ${String(i + 1)}번째`] : [])));
    return 남은.length === 0 ? '비교를 모두 저장했다' : `저장했다. 남은 것: ${남은.join(' · ')}`;
  }
  const 남은 = 번호들.filter((s) => 확인모으기(줄들, s).length < 상한.확인);
  return `${String(x.seq)}번 ${String(확인모으기(줄들, x.seq).length)}번째 저장. ${남은.length === 0 ? '모두 두 번씩 해 봤다' : `남은 번호: ${남은.join(' · ')}`}`;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { 코드, 글 } = await 실행(process.argv.slice(2));
  console.log(글);
  // 답이 없는 게임 연결이 남아 있을 수 있다
  process.exit(코드);
}
