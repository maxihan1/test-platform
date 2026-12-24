// 탐색 요청(EXPLORE) 한 건. 목표를 받아 authoring-xt-flow 의 순서대로 실행하고, 기록 · 그림 · 토큰을 서버로 보내고 닫는다 (도메인/탐색적테스트 §3.18 · §7 "작성 에이전트")
// 세션(작업 폴더 · claude · PC)은 authoring-xt-session 이 맡는다. 케이스 · PRD · PR 을 만들지 않고, 게임 작성이 남긴 파일도 읽기만 한다
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { 비밀번호들 } from './authoring-accounts.js';
import { 받은팜토큰 } from './authoring-app-screen.js';
import { 사본자리 } from './authoring-copy.js';
import { 박동손 } from './authoring-heartbeat.js';
import { type 보고손, type 돌린결과, 거절글, 닫으며, 도는자식, 멈춤, 보고손만들기, 부른다, 쉬기, 인증헤더, 진짜main묻기 } from './authoring-io.js';
import { 빈PC기다리기 } from './authoring-learn-device.js';
import { 도는번호 } from './authoring-keeping.js';
import { 모니터 } from './authoring-monitor.js';
import { 폰목록 } from './authoring-phone-farm.js';
import { 가리기, 진척누적기 } from './authoring-progress.js';
import { 비밀가리기, 사유거르기 } from './authoring-reverse.js';
import { type 집은것, 거절인가, 보고간격 } from './authoring-rules.js';
import type { 판 } from './authoring-run.js';
import { 안전히읽기바이트 } from './authoring-screens-keep-io.js';
import type { 서비스설정 } from './authoring-token.js';
import { 사용량보고 } from './authoring-usage.js';
import { type 끝몸, type 보낼것, type 세션, 탐색흐름 } from './authoring-xt-flow.js';
import { PNG인가, 그림상한 } from './authoring-xt-png.js';
import type { 목표, 알려진것 } from './authoring-xt-prompt.js';
import { 기록폴더 } from './authoring-xt-record.js';
import { type 띄울것, type 한도들, type 한세션, 세션만들기, 기본한도, 진짜띄우기 } from './authoring-xt-session.js';

export const 탐색일인가 = (것: 집은것): boolean => 것.kind === 'EXPLORE';

/** 테스트가 갈아 끼우는 것. claude 를 띄우는 함수와 시간뿐이다. 서버 · Device VISION · 작업 폴더는 테스트에서도 진짜를 쓴다 */
export interface 곁 {
  띄우기: (o: 띄울것) => Promise<돌린결과>;
  한도: 한도들;
  /** 빈 PC 를 기다리며 쉬기 */
  쉬기: (ms: number) => Promise<unknown>;
  /** 신호를 받고 꺼질 때 마지막에 부른다 */
  나가기: (코드: number) => void;
}
const 기본곁: 곁 = { 띄우기: 진짜띄우기, 한도: 기본한도, 쉬기, 나가기: (코드) => process.exit(코드) };

/** 신호를 받고 꺼질 때. 컨테이너는 10초 뒤 강제로 꺼진다 */
const 꺼질때기다림_ms = 4_000;

type 목표칸 = 목표 & { walked?: unknown };
interface 할것 { goals: 목표칸[]; known: 알려진것[]; notTried: { goal: string; text: string; why: string }[] }
function 할것읽기(몸: unknown): 할것 | null {
  const v = 몸 as Partial<할것> | null;
  return Array.isArray(v?.goals) && v.goals.length > 0 && Array.isArray(v.known) && Array.isArray(v.notTried) ? (v as 할것) : null;
}

export async function 탐색한건처리(주소기지: string, 토큰: string, 서비스: string, 것: 집은것, 판: 판, 자리번호: number, 설정: 서비스설정, 곁: 곁 = 기본곁): Promise<void> {
  const 원손 = 보고손만들기(주소기지, 토큰, 서비스, 것.id);
  const 보냄 = 보내는손(주소기지, 토큰, 것.id);
  // 30초 신호마다 기록이 변경되었으면 같이 보낸다. 기록을 먼저 보내야 화면이 이 신호의 단계 글과 맞는 기록을 본다
  const 박동 = 박동손({ ...원손, 단계: async (글, 진척, 기록) => (await 보냄.보내기(), 원손.단계(글, 진척, 기록)) }, 곁.한도.신호_ms);
  await 닫으며(박동.손, (손) => 한건(주소기지, 토큰, 서비스, 것, 판, 자리번호, 설정, 손, 박동, 보냄, 곁)).finally(박동.멈추기);
}

async function 한건(주소기지: string, 토큰: string, 서비스: string, 것: 집은것, 판: 판, 자리번호: number, 설정: 서비스설정, 손: 보고손, 박동: ReturnType<typeof 박동손>, 보냄: ReturnType<typeof 보내는손>, 곁: 곁): Promise<void> {
  const 실패 = (error: string) => 손.끝내기({ status: 'FAILED', error });
  if ('사유' in 설정.폴더) return void (await 실패(설정.폴더.사유));
  if (것.gamePlatform !== 'windows') return void (await 실패('탐색적 테스트는 Windows PC 게임만 실행합니다'));
  await 손.단계('탐색을 준비하는 중');
  const 받음 = await 부른다(주소기지, 토큰, `/authoring/requests/${String(것.id)}/explore`);
  const 할 = 받음.status === 200 ? 할것읽기(받음.몸) : null;
  if (할 === null) return void (await 실패(`탐색 목표를 받지 못했습니다(서버 ${String(받음.status)})`));
  // 탐색 한 번은 같은 코드로 끝까지 실행한다. 세션마다 물으면 도중에 도우미가 달라진다
  const 메인 = 진짜main묻기(판.원천);
  if ('이유' in 메인) return void (await 실패(메인.이유));

  const 자식 = 판.계정?.자식[자리번호] ?? null;
  const 비밀 = [...비밀번호들(것), ...(것.mcpKey === undefined ? [] : [것.mcpKey])];
  const 가릴것 = { 비밀번호들: 비밀, 팜토큰들: 받은팜토큰 };
  const 뿌리 = 사본자리(것.id, 판.바탕).뿌리;
  const 누적 = 진척누적기(곁.한도.세션_ms / 1000, 가릴것);
  const 모니터손 = 모니터({ 가리기: (글) => 가리기(글, 가릴것) });
  박동.기록붙이기(모니터손);
  let 꺼짐 = false;
  const 지금 = { 세션: null as 한세션 | null };
  const 멈췄나 = () => 꺼짐 || 멈춤.이유 !== null || 박동.멈추라했다();
  const 낸것들: string[] = [];

  // 반납한 PC 는 바로 다른 실행이 할당한다. 서버에 먼저 알려 실시간 화면을 끊고 반납한다. 서버가 답하지 않아도 PC 는 반납한다.
  // 이미 기다리던 중에 꺼지는 신호가 오면 기다림을 줄인다. 다 기다리면 반납하기 전에 강제로 꺼진다.
  // 세션이 완료될 때와 꺼지는 신호가 겹칠 수 있다. 하나를 같이 기다려야 한쪽이 폴더를 삭제해 다른 쪽이 할당 기록을 잃지 않는다
  let 꺼짐알림: () => void = () => undefined;
  const 꺼지면 = new Promise<void>((됐다) => (꺼짐알림 = 됐다)).then(() => 쉬기(Math.min(꺼질때기다림_ms, 곁.한도.알림_ms)));
  let 반납중: Promise<void> | null = null;
  const 반납 = (): Promise<void> =>
    (반납중 ??= (async () => {
      const s = 지금.세션;
      if (s === null) return;
      s.반납시작();
      await Promise.race([보냄.보내기().catch(() => undefined), 쉬기(곁.한도.알림_ms), 꺼지면]);
      await s.놓기();
    })().finally(() => (반납중 = null)));
  const 꺼지기 = (): void => {
    if (꺼짐) return;
    꺼짐 = true;
    꺼짐알림();
    // 같은 프로세스의 다른 작성이 자식이 죽은 것을 실패로 닫지 않게 한다. 닫지 않은 요청은 다시 켤 때 이어서 할 수 있는 중단으로 닫힌다
    멈춤.이유 ??= '에이전트가 꺼지는 중이다';
    console.error(`[탐색] ${String(것.id)}번 — 에이전트가 꺼진다. PC 를 반납한다`);
    for (const c of 도는자식) c.kill('SIGKILL');
    void Promise.race([반납(), 쉬기(2 * 꺼질때기다림_ms)]).finally(() => 곁.나가기(143));
  };
  process.on('SIGTERM', 꺼지기);
  process.on('SIGINT', 꺼지기);

  도는번호.add(것.id);
  let 끝: 끝몸;
  try {
    rmSync(뿌리, { recursive: true, force: true });
    mkdirSync(뿌리, { recursive: true, mode: 0o755 });
    let 순번 = 0;
    끝 = await 탐색흐름(할.goals, {
      서비스, 멈췄나, 지금: Date.now,
      // 단계 글 하나를 못 올렸다고 몇 시간 실행한 탐색을 그만두지 않는다. 신호가 같은 글을 다시 보낸다
      단계: async (글) => void (await 손.단계(글).catch((e: unknown) => {
        if (e instanceof Error && e.message.includes('서버가 거절했다')) throw e;
        console.error(`[남김] ${String(것.id)}번 단계 글을 못 올렸다: ${e instanceof Error ? e.message : String(e)}`);
      })),
      목표잡기: 보냄.잡기, 보내기: 보냄.보내기,
      열기: async (종류, 앞의심들) => {
        순번 += 1;
        const s = await 세션만들기({
          주소기지, 토큰, 서비스, 것, 판, 자식, 설정, 폴더: (설정.폴더 as { 폴더: string }).폴더, 바탕: 뿌리, 순번, 기준: 메인.sha, 종류, 비밀, 누적, 모니터손, 박동, 반납,
          알려진: { known: [...앞의심들, ...할.known], notTried: 할.notTried }, 멈췄나, 낸것: (글) => void 낸것들.push(글), 곁: { 띄우기: 곁.띄우기, 한도: 곁.한도 },
        }).catch((e: unknown) => {
          // 이 글이 확인하지 못한 결함 의심의 이유로 화면에 보인다
          throw new Error(비밀가리기(e instanceof Error ? e.message : String(e), 비밀));
        });
        지금.세션 = s;
        보냄.PC(s.할당);
        return s;
      },
      빈PC기다리기: async (남은_ms, 바로) => {
        const 팜 = 지금.세션!.팜;
        if (바로 && ((await 폰목록(팜()))?.some((p) => p.serial.startsWith('pc-') && p.state === 'IDLE') ?? false)) return true;
        // 중단은 신호 응답으로 온다. 쉬는 도중에도 바로 그친다
        return 빈PC기다리기(팜, 멈췄나, 남은_ms, async (ms) => {
          for (let 지남 = 0; 지남 < ms && !멈췄나(); 지남 += 1_000) await 곁.쉬기(1_000);
        });
      },
      치우기: (세션들: readonly 세션[]) => {
        for (const s of 세션들) (s as 한세션).삭제();
      },
    });
  } finally {
    // 어디서 던졌든 PC 를 쥔 채 두지 않는다. 이미 반납했으면 할 것이 없다
    await 반납();
    지금.세션?.끄기();
    process.off('SIGTERM', 꺼지기);
    process.off('SIGINT', 꺼지기);
    rmSync(뿌리, { recursive: true, force: true });
    도는번호.delete(것.id);
  }
  // 꺼지는 중이거나 서버가 거절해 멈추는 중이면 닫지 않는다. 다시 켤 때 중단으로 닫힌다
  if (꺼짐 || 멈춤.이유 !== null) return;
  // 닫은 뒤에는 서버가 토큰을 받지 않는다
  if (낸것들.length > 0 && !박동.줄닫힘()) await 사용량보고({ 주소기지, 토큰 }, 서비스, 것.id, 낸것들.at(-1)!, 낸것들.slice(0, -1));
  await 손.끝내기('error' in 끝 ? { ...끝, error: 가리기(사유거르기(끝.error, 비밀), 가릴것) } : 끝);
}

/** 목표의 기록과 그림을 보낸다. 보낸 것과 같으면 다시 보내지 않고, 보내지 못한 것은 다음 신호에 다시 보낸다 */
export function 보내는손(주소기지: string, 토큰: string, 번호: number) {
  const 길 = `/authoring/requests/${String(번호)}`;
  let 지금: { seq: number; 짓기: () => 보낼것 } | null = null;
  let 할당: () => { device?: string; held: boolean } = () => ({ held: false });
  const 보낸 = new Map<number, string>();
  /** 아직 보내지 못한 기록과 그림. 목표를 넘어가도 남는다 */
  const 남은 = new Map<number, string>();
  const 남은그림 = new Map<string, Buffer>();
  const 보낸그림 = new Set<string>();
  let 줄 = Promise.resolve();

  const 담기 = () => {
    if (지금 === null) return;
    const { 기록, 그림들 } = 지금.짓기();
    // 시작하지 못한 목표에는 앞 목표가 쓴 PC 를 적지 않는다
    const 글 = JSON.stringify({ ...기록, ...(기록.status === 'SKIPPED' ? { held: false } : 할당()) });
    if (보낸.get(지금.seq) !== 글) 남은.set(지금.seq, 글);
    else 남은.delete(지금.seq);
    for (const g of 그림들) {
      if (보낸그림.has(g.이름) || 남은그림.has(g.이름)) continue;
      // 자식이 쓴 파일이다. 링크 · 큰 파일 · PNG 가 아닌 것은 보내지 않는다
      const 그림 = 안전히읽기바이트(join(g.세션.자리.자료, 기록폴더), g.파일, 그림상한);
      if (그림 !== null && PNG인가(그림)) 남은그림.set(g.이름, 그림);
      else 보낸그림.add(g.이름);
    }
  };
  const 거절됐나 = (e: unknown): boolean => e instanceof Error && e.message.includes('서버가 거절했다');
  const 기록하나 = async (seq: number, 글: string) => {
    const 답 = await 부른다(주소기지, 토큰, `${길}/explore/goals/${String(seq)}`, { method: 'PUT', body: JSON.parse(글) as unknown });
    if (답.status >= 500) throw new Error(`목표 ${String(seq)} 의 기록에 서버가 ${String(답.status)} 를 냈다`);
    // 400 은 다시 보내도 같다. 기록이 변경되면 다시 보낸다
    if (답.status !== 204) console.error(`[남김] ${String(번호)}번 목표 ${String(seq)} 의 기록을 서버가 받지 않았다(${String(답.status)}): ${JSON.stringify(답.몸)}`);
    보낸.set(seq, 글);
    남은.delete(seq);
  };
  const 그림하나 = async (이름: string, 그림: Buffer) => {
    const 답 = await fetch(`${주소기지}/api${길}/screenshots?name=${encodeURIComponent(이름)}`, { method: 'POST', headers: { ...인증헤더(토큰), 'content-type': 'application/octet-stream' }, body: new Uint8Array(그림), signal: AbortSignal.timeout(30_000) });
    if (거절인가(답.status)) throw new Error(`(${String(답.status)}) ${거절글}`);
    if (답.status >= 500) throw new Error(`그림 ${이름} 업로드에 서버가 ${String(답.status)} 를 냈다`);
    if (!답.ok) console.error(`[남김] ${String(번호)}번 그림 ${이름} 을 서버가 받지 않았다(${String(답.status)})`);
    보낸그림.add(이름);
    남은그림.delete(이름);
  };
  /** 다시 해 볼 만한 실패면 던진다. 하나가 실패해도 나머지는 보낸다. 앞 목표 하나 때문에 뒤 목표의 기록을 모두 잃지 않게 한다 */
  const 한번 = async () => {
    담기();
    let 실패: unknown;
    for (const 일 of [...[...남은].map(([seq, 글]) => () => 기록하나(seq, 글)), ...[...남은그림].map(([이름, 그림]) => () => 그림하나(이름, 그림))]) {
      try {
        await 일();
      } catch (e) {
        if (거절됐나(e)) throw e;
        실패 ??= e;
      }
    }
    if (실패 !== undefined) throw 실패;
  };
  return {
    잡기: (seq: number, 짓기: () => 보낼것) => void (지금 = { seq, 짓기 }),
    PC: (읽기: typeof 할당) => void (할당 = 읽기),
    /** 한 번에 하나씩 보낸다. 반납 직전의 "할당 안 함"보다 늦게 도착하는 옛 "할당함"이 없게 */
    보내기: (끝까지 = false): Promise<void> => {
      const 이번 = 줄.then(async () => {
        for (let 시도 = 0; ; 시도 += 1) {
          try {
            return await 한번();
          } catch (e) {
            if (거절됐나(e)) throw e;
            const 간격 = 끝까지 ? 보고간격(시도) : null;
            console.error(`[남김] ${String(번호)}번 탐색 기록을 못 보냈다. ${간격 === null ? '다음 신호에 다시 보낸다' : `${String(간격 / 1000)}초 뒤 다시 보낸다`}: ${e instanceof Error ? e.message : String(e)}`);
            if (간격 === null) return;
            await 쉬기(간격);
          }
        }
      });
      줄 = 이번.catch(() => undefined);
      return 이번;
    },
  };
}
