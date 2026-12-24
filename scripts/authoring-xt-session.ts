// 탐색적 테스트의 세션 하나. 작업 폴더를 새로 만들고 게임 자료를 넣고, claude 를 띄워 PC 에서 플레이하게 하고, PC 를 반납한다 (도메인/탐색적테스트 §3.18 "실행: 세션과 PC")
// 세션마다 폴더가 다르다. 재현 확인 AI 가 탐색 기록을 스스로 열어 보지 못하게, 탐색이 완료된 폴더는 에이전트만 열 수 있는 권한으로 잠근다
import { randomUUID } from 'node:crypto';
import { chmodSync, chownSync, existsSync, mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { 계정환경, 어드민키환경 } from './authoring-accounts.js';
import { 살아있는기록, 잡기늘리기, 잡은기록들 } from './authoring-app-hold.js';
import { PC게임못함, 게임화면받기, 빌드이름기다리기, 앱링크갈기, 요청표시환경, 잡은폰놓기, 잡은폰토큰, 탐색환경, 팜주소 } from './authoring-app-screen.js';
import { 결제환경 } from './authoring-billing.js';
import { 자식환경 } from './authoring-chain.js';
import { PC게임환경, 게임자료환경 } from './authoring-check-game.js';
import { MCP설정쓰기, 사본만들기, 자식거두기, 자식빈환경 } from './authoring-child.js';
import type { 계정 } from './authoring-copy.js';
import { 게임준비 } from './authoring-game.js';
import { 게임파일가져오기 } from './authoring-game-carry.js';
import { 가이드받기 } from './authoring-guide.js';
import type { 박동 } from './authoring-heartbeat.js';
import { type 돌린결과, 돌린다, 쉬기, 친다 } from './authoring-io.js';
import { 도우미가져오기 } from './authoring-learn-helpers.js';
import { 먼저가리기 } from './authoring-masking.js';
import { 한도걸렸나 } from './authoring-model.js';
import type { 모니터 } from './authoring-monitor.js';
import type { 팜 } from './authoring-phone-farm.js';
import { type 진척누적기, 자식제한 } from './authoring-progress.js';
import { 대상환경, 비밀가리기 } from './authoring-reverse.js';
import { type 집은것, MCP붙이기, MCP설정글, 클로드인자 } from './authoring-rules.js';
import type { 판 } from './authoring-run.js';
import type { 서비스설정 } from './authoring-token.js';
import { 넘긴세션, 세션번호, 흐름풀기 } from './authoring-usage.js';
import { 단계환경, 번호환경 } from './authoring-xt.js';
import type { 끝이유, 세션, 세션결과 } from './authoring-xt-flow.js';
import { type 맵, 맵목표쓰기, 맵읽기, 이어걸을맵 } from './authoring-xt-map.js';
import { type 목표, type 알려진것, 알려진글, 알려진파일 } from './authoring-xt-prompt.js';
import { type 단계, 기록폴더, 모으기, 줄들읽기 } from './authoring-xt-record.js';

export interface 한도들 { 세션_ms: number; 잇기_ms: number; 신호_ms: number; /** 종료하라는 답을 받고도 AI 가 계속하면 이만큼 뒤에 끊는다 */ 그만유예_ms: number; /** 반납하기 전에 서버에 알리기를 기다리는 시간. 서버가 답하지 않아도 PC 는 반납한다 */ 알림_ms: number }
export const 기본한도: 한도들 = { 세션_ms: 60 * 60_000, 잇기_ms: 5 * 60_000, 신호_ms: 30_000, 그만유예_ms: 3 * 60_000, 알림_ms: 15_000 };

/** claude 한 번 띄우기에 넘기는 것 */
export interface 띄울것 {
  단계: 단계; 인자: string[]; 글: string; 트리: string; 자료: string;
  환경: Record<string, string | undefined>; 자식: 계정 | null; 신호: AbortSignal; 끊기: AbortSignal; 흘림줄: (줄: string) => string | null;
}
export const 진짜띄우기 = (o: 띄울것): Promise<돌린결과> =>
  돌린다(o.자식 === null ? 'claude' : 'sh', o.자식 === null ? o.인자 : ['-c', 'umask 077 && exec claude "$@"', 'sh', ...o.인자], {
    cwd: o.트리, input: o.글, env: o.환경, uid: o.자식?.uid, gid: o.자식?.gid, 조용한제한: 자식제한, 신호: o.신호, 끊기: o.끊기, 흘림: true, 흘림줄: o.흘림줄,
  });

export interface 한세션 extends 세션 {
  팜: () => 팜;
  /** 서버에 보낼 PC 이름과 할당 여부 */
  할당: () => { device?: string; held: boolean };
  /** 이 뒤로는 할당하지 않은 것으로 알린다. 서버에 알린 뒤에 `놓기` 를 부른다 */
  반납시작(): void;
  놓기(): Promise<void>;
  끄기(): void;
  삭제(): void;
}

export interface 세션입력 {
  주소기지: string; 토큰: string; 서비스: string; 것: 집은것; 판: 판; 자식: 계정 | null; 설정: 서비스설정; 폴더: string;
  /** 이 요청의 세션 폴더들을 두는 곳 · 그 안의 몇 번째 세션 */
  바탕: string; 순번: number; 기준: string; 종류: '탐색' | '확인'; 목표: 목표; 비밀: readonly string[];
  누적: ReturnType<typeof 진척누적기>; 모니터손: ReturnType<typeof 모니터>; 박동: 박동;
  /** 서버에 먼저 알리고 PC 를 반납한다. 신호를 받고 꺼질 때도 같은 것을 부른다 */
  반납: () => Promise<void>;
  알려진: { known: readonly 알려진것[]; notTried: readonly { goal: string; text: string; why: string }[] };
  멈췄나: () => boolean; 낸것: (글: string) => void;
  곁: { 띄우기: (o: 띄울것) => Promise<돌린결과>; 한도: 한도들 };
}

/** 토큰 집계만 남긴 한 줄. 화면 사진이 든 세션 출력은 수십 MB 라, 목표 10개의 것을 다 들고 있으면 메모리가 모자란다 */
export function 사용량만(낸것: string, 일부러끊음: boolean): string {
  const { input, output, cacheRead, cacheWrite, partial, costUsd, model } = 흐름풀기(일부러끊음 ? 넘긴세션(낸것) : 낸것).사용량;
  const usage = { input_tokens: input, output_tokens: output, cache_read_input_tokens: cacheRead, cache_creation_input_tokens: cacheWrite };
  const 턴 = JSON.stringify({ type: 'assistant', message: { id: randomUUID(), ...(model === null ? {} : { model }), usage } });
  return partial ? 턴 : `${턴}\n${JSON.stringify({ type: 'result', result: '', usage, ...(costUsd === null ? {} : { total_cost_usd: costUsd }) })}`;
}

/** 반납 요청이 한 번 끊겼다고 PC 를 30분 더 쥐고 있지 않게 세 번까지 부른다 */
const 끈질긴부르기: typeof fetch = async (주소, 옵션) => {
  for (let 시도 = 1; ; 시도 += 1) {
    try {
      const 답 = await fetch(주소, { ...옵션, signal: AbortSignal.timeout(5_000) });
      if (답.status < 500 || 시도 >= 3) return 답;
    } catch (e) {
      if (시도 >= 3) throw e;
    }
    await 쉬기(500);
  }
};

/** 앞 대화 파일이 있는 곳. 컨테이너에서는 세션마다 집이 달라 폴더째 잠기지만, 맥은 사람의 집을 같이 써서 따로 옮긴다 */
const 대화폴더 = (트리: string): string => join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects', realpathSync(트리).replace(/[^A-Za-z0-9]/g, '-'));

export async function 세션만들기(o: 세션입력): Promise<한세션> {
  const { 것, 판, 자식, 곁 } = o;
  const 서버 = { 주소기지: o.주소기지, 토큰: o.토큰 };
  const 알린다 = (글: string) => console.error(`[탐색] ${String(것.id)}번 — ${비밀가리기(글, o.비밀)}`);
  const 만든 = await 사본만들기(o.순번, o.바탕, 판.원천, 판.원격주소, o.기준, 자식);
  if ('이유' in 만든) throw new Error(만든.이유);
  const { 자리 } = 만든;
  const 화면 = { ...(await 게임화면받기(서버, 것.id, 자리.자료)), PC: { 패드: 것.gamePads ?? [] } };
  const 못함 = PC게임못함(화면);
  if (못함 !== null || 화면.탐색 === undefined) throw new Error(못함 ?? '게임 빌드를 받지 못했다');
  const PC자리 = 화면.탐색;
  // 링크와 토큰은 몇 시간이면 끝난다. 빈 PC 를 기다리는 동안에도 갈아 끼운다
  const 링크끄기 = 앱링크갈기(서버, 것.id, 자리.자료, 화면);

  /** 자료 폴더는 자식 것이라 에이전트가 만든 폴더도 넘긴다 */
  const 새폴더 = (이름: string) => {
    mkdirSync(join(자리.자료, 이름), { mode: 0o700 });
    if (자식 !== null) chownSync(join(자리.자료, 이름), 자식.uid, 자식.gid);
  };
  const 맵목표 = o.종류 === '탐색' && o.목표.mapKey !== null;
  let 이전맵: 맵 | null = null;
  try {
    await 게임준비({ ...서버, 번호: 것.id }, 자리.자료);
    await 가이드받기(서버, o.서비스, 것.id, 자리.자료, (변환, 폴더) => 친다(변환.명령, 변환.인자, 폴더, undefined, 120_000, 자식 === null ? {} : { ...자식, env: 자식빈환경({ HOME: 자리.집, TMPDIR: 자리.임시 }) }), 자식);
    // 이전 작성이 남긴 것을 읽기만 한다. 탐색이 쓴 도우미는 다음 작성에도, 재현 확인 세션에도 넘기지 않는다
    도우미가져오기({ 바탕: 판.게임바탕, 접두사: o.서비스, 트리: 자리.트리, 폴더: o.폴더 }, 자식);
    const 빌드 = await 빌드이름기다리기(자리.자료, 화면);
    게임파일가져오기({ 바탕: 판.게임바탕, 접두사: o.서비스, 자료: 자리.자료 }, 빌드, 자식);
    새폴더(기록폴더);
    if (맵목표) {
      이전맵 = 이어걸을맵(o.목표.walked, 빌드);
      맵목표쓰기(자리.자료, o.목표.mapKey!, 이전맵, 자식);
    }
    if (o.종류 === '탐색') writeFileSync(join(자리.자료, 알려진파일), 알려진글(o.알려진.known, o.알려진.notTried), { flag: 'wx' });
    const 가림 = 먼저가리기(것.id, [], 자리, null, o.비밀);
    if ('사유' in 가림) throw new Error(가림.사유);
  } catch (e) {
    링크끄기();
    throw e;
  }

  const 공통환경 = {
    ...자식환경(process.env, 자리.gh), ...어드민키환경(것.adminKey), ...(자식 === null ? {} : { HOME: 자리.집, TMPDIR: 자리.임시 }),
    ...(것.target === undefined ? {} : 대상환경(것.target)), ...계정환경(것.accounts, 알린다), ...요청표시환경(것.requestedByName),
    [게임자료환경]: 자리.자료, [PC게임환경]: 'windows', AUTHORING_REQUEST: String(것.id),
  };
  // 재현 확인 세션에는 조회 도구를 주지 않는다. 이슈에서 결과를 미리 볼 수 있다
  const MCP = o.종류 === '탐색' ? MCP설정쓰기(자리.임시, MCP설정글(o.주소기지, 것.mcpKey), 자식) : undefined;
  // 반납은 에이전트만 한다. AI 가 먼저 반납하면 서버가 모르는 사이에 다른 실행의 화면이 이 탐색의 것으로 보인다. PC 가 한 대라 보조 AI 도 쓰지 않는다
  const 인자 = [...MCP붙이기(클로드인자(자리.자료, 판.모델, 자리.임시), MCP), 'Bash(npx control-cli release:*)', 'Bash(npx control-cli -s=g release:*)', 'Agent', 'Task'];

  const 할당폴더 = join(자리.트리, '.control-cli');
  let 반납함 = false;
  let 잡음 = false;
  let PC이름: string | undefined;
  let 대화: string | undefined;
  const 할당 = () => {
    const 번호 = !반납함 && 잡은기록들(할당폴더)?.includes('held') === true ? 살아있는기록(join(할당폴더, 'held')) : null;
    if (번호 !== null) [잡음, PC이름] = [true, /^[A-Za-z0-9]/.test(번호) ? 번호 : undefined];
    return { ...(PC이름 === undefined ? {} : { device: PC이름 }), held: 번호 !== null };
  };
  const 줄들 = () => 줄들읽기(자리.자료, o.비밀);

  /** claude 한 번. 마감이 되거나, 종료하라는 답을 받고도 계속하면 끊는다 */
  const 한번 = async (단계: 단계, 글: string, 더할인자: string[], 환경: Record<string, string | undefined>, 번호들: readonly number[], 마감_ms: number): Promise<세션결과> => {
    const 끊기 = new AbortController();
    let 끊은이유: Extract<끝이유, 'TIME' | 'NO_PROGRESS'> = 'TIME';
    const 시작 = Date.now();
    const 마감 = setTimeout(() => 끊기.abort(), 마감_ms);
    let 그만때: number | undefined;
    const 감시 = setInterval(() => {
      할당();
      if (단계 !== '탐색' || !모으기(줄들()).그만) return;
      그만때 ??= Date.now();
      if (Date.now() - 그만때 < 곁.한도.그만유예_ms) return;
      끊은이유 = 'NO_PROGRESS';
      끊기.abort();
    }, 곁.한도.신호_ms);
    const r = await o.박동
      .자식동안(
        () => ({ ...o.누적.스냅샷({ elapsedSec: Math.floor((Date.now() - 시작) / 1000), caseFiles: 0 }), ...o.모니터손.진척() }),
        (신호) => 곁.띄우기({
          단계, 인자: [...인자, ...더할인자], 글: 비밀가리기(글, o.비밀), 트리: 자리.트리, 자료: 자리.자료, 자식, 신호, 끊기: 끊기.signal,
          환경: 결제환경({ ...공통환경, ...환경, [단계환경]: 단계, [번호환경]: 번호들.join(',') }, undefined),
          흘림줄: (줄) => {
            const 낸 = o.누적.먹기(줄);
            o.모니터손.먹기(줄);
            return 낸 === null ? null : `[탐색] ${String(것.id)}번 ${낸}`;
          },
        }),
      )
      .finally(() => (clearTimeout(마감), clearInterval(감시)));
    할당();
    if (r.낸것 !== '') o.낸것(사용량만(r.낸것, r.마감으로끊김 === true));
    대화 = 세션번호(r.낸것) ?? 대화;
    // 남은 자식(조작 도우미)이 반납한 PC 를 계속 조작하지 않게 먼저 거둔다
    await 자식거두기(자식);
    const 결과 = (끝: 세션결과['끝'], 왜 = ''): 세션결과 => ({ 끝, PC잡음: 잡음, 왜: 비밀가리기(왜, o.비밀) });
    if (r.멈춤으로죽음 || o.멈췄나()) return 결과('STOPPED');
    if (r.시간초과) return 결과('ERROR', '세션이 20분 동안 출력이 없어 끊었습니다');
    if (r.마감으로끊김 === true) return 결과(끊은이유);
    if (r.코드 !== 0 && 한도걸렸나(흐름풀기(r.낸것).글, r.오류)) return 결과('LIMIT');
    if (r.코드 !== 0) return 결과('ERROR', r.코드 === null ? `claude 를 시작하지 못했습니다(${r.오류.trim().split('\n').pop() ?? ''})` : `세션이 도중에 끊겼습니다(claude 종료 코드 ${String(r.코드)})`);
    return 결과(단계 === '탐색' && 모으기(줄들()).그만 ? 'NO_PROGRESS' : 'AI');
  };

  return {
    자리: { 자료: 자리.자료, 폴더: o.폴더 },
    줄들, 할당,
    맵: () => {
      const 지금 = 맵목표 ? 맵읽기(자리.자료) : null;
      return 지금 === null ? null : { 지금, 이전: 이전맵 };
    },
    팜: () => ({ 부르기: fetch, 주소: 팜주소(PC자리), 토큰: 잡은폰토큰(화면, 자리.자료) }),
    플레이: async (글, 종류, 번호들) => {
      반납함 = false;
      잡음 = false;
      const 늘리기끄기 = 잡기늘리기(자리.트리, 팜주소(PC자리), () => 잡은폰토큰(화면, 자리.자료), 것.id, '.control-cli');
      try {
        return await 한번(종류, 글, [], 탐색환경(화면, 자리.자료), 번호들, 곁.한도.세션_ms);
      } finally {
        늘리기끄기();
        await o.반납();
      }
    },
    잇기: async (글, 단계, 번호들) => {
      if (대화 === undefined) return { 끝: 'ERROR', PC잡음: false, 왜: '이을 대화가 없습니다' };
      // PC 주소를 주지 않는다. 반납한 뒤라 다시 할당하면 아무도 반납하지 않는다
      return 한번(단계, 글, ['--resume', 대화], { PLATFORM_APPIUM_URL: undefined, PLATFORM_APPIUM_TOKEN: undefined }, 번호들, 곁.한도.잇기_ms);
    },
    반납시작: () => void (반납함 = true),
    놓기: () => 잡은폰놓기(자리.트리, 화면, 것.id, 끈질긴부르기, Date.now(), 자리.자료),
    잠그기: async () => {
      링크끄기();
      await 자식거두기(자식);
      if (자식 === null && existsSync(대화폴더(자리.트리))) renameSync(대화폴더(자리.트리), join(자리.뿌리, 'talk'));
      chmodSync(자리.뿌리, 0o700);
    },
    끄기: 링크끄기,
    삭제: () => rmSync(자리.뿌리, { recursive: true, force: true }),
  };
}
