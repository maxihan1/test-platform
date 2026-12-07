// 작성 실행 명령이 케이스 실행 직전에 관리 서버에 준비 · 잠금을 요청하고 실행이 완료되면 푼다. 에이전트의 중계 주소(AUTHORING_PREP_URL)로 부른다 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 에이전트가 자식 환경에 넣는 중계 주소. 없으면(맥에서 손으로 부른 명령 · 옛 에이전트) 준비 없이 지금처럼 실행한다 */
export const 준비중계환경 = 'AUTHORING_PREP_URL';
/** 준비 실패가 이만큼 이어지면 더 부르지 말고 결과 요약에 적고 작성을 완료하라고 안내한다 */
export const 준비실패한도 = 3;
/** 준비 실패의 끝 코드. 3(다시 부른다) · 2(돌릴 수 없음)와 다르게 둬 AI 가 케이스 수정으로 읽지 않게 한다 */
export const 준비실패코드 = 4;
const 유지간격_ms = 60_000;

export type 준비쥠 = { 코드: number } | { 풀기: () => Promise<void> };
type 답 = { state?: string; hold?: string; note?: string; error?: string };

const 없음: 준비쥠 = { 풀기: async () => {} };
const 실패수파일 = (결과폴더: string) => join(결과폴더, 'prep-fail-count');

/**
 * 케이스 실행 직전에 부른다. 같은 준비 주소의 다른 실행이 끝날 때까지 기다리고, 준비가 되면 잠금을 쥔 채 돌아온다 — 실행이 완료되면 풀기를 꼭 부른다.
 * 기한(ms)이 있으면 그 안에 차례를 못 받을 때 줄을 빼고 3(같은 명령을 다시 부른다)이다. 웹 명령은 한 번에 7분 30초라서다. 디바이스 실행은 뒤에서 돌아 기한이 없다.
 * 준비가 실패하면 케이스를 실행하지 않고 4 다. 이 실행은 Fail 누적과 반복 횟수에 넣지 않는다 — 기록이 안 생겨서다
 */
export async function 실행전준비(env: NodeJS.ProcessEnv, 결과폴더: string, 주소: string | null | undefined, 기한_ms: number | null, 부르기: typeof fetch = fetch, 찍기: (글: string) => void = console.log): Promise<준비쥠> {
  const 중계 = env[준비중계환경];
  if (!중계 || !주소) return 없음;
  const 시작 = Date.now();
  const 요청 = async (본문: object): Promise<{ 상태: number; 몸: 답 }> => {
    const r = await 부르기(중계, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(본문), signal: AbortSignal.timeout(90_000) });
    return { 상태: r.status, 몸: ((await r.json().catch(() => ({}))) ?? {}) as 답 };
  };
  const 풀기 = (hold: string) => 부르기(`${중계}/${encodeURIComponent(hold)}`, { method: 'DELETE', signal: AbortSignal.timeout(30_000) }).then(() => undefined, () => undefined);
  const 실패 = (이유: string): 준비쥠 => {
    const 수 = 실패수읽기(결과폴더) + 1;
    writeFileSync(실패수파일(결과폴더), String(수));
    찍기(`준비 실패 — ${이유}`);
    찍기(
      수 >= 준비실패한도
        ? `테스트 데이터 준비가 ${수}번 이어서 실패했다. 데이터 준비 문제라 케이스를 수정하지 않는다. 더 부르지 말고 결과 요약에 "준비 실패로 실행 못 함"과 위 이유를 적고 작성을 완료한다`
        : `케이스는 실행하지 않았고 Fail 로 세지 않는다. 데이터 준비 문제라 케이스를 수정하지 않는다. 잠시 뒤 같은 명령을 다시 부른다(${String(수)}/${String(준비실패한도)})`,
    );
    return { 코드: 준비실패코드 };
  };
  try {
    let { 상태, 몸 } = await 요청({ baseUrl: 주소 });
    let 알린 = 0;
    while (상태 === 200 && 몸.state === 'WAITING' && 몸.hold !== undefined) {
      const 기다림 = Date.now() - 시작;
      if (기한_ms !== null && 기다림 > 기한_ms) {
        await 풀기(몸.hold);
        찍기(`준비 차례 대기 중 — 같은 준비 주소의 다른 실행이 아직 실행 중이다(${String(Math.round(기다림 / 1000))}초 기다림). 같은 명령을 다시 부른다`);
        return { 코드: 3 };
      }
      if (기다림 - 알린 >= 5 * 60_000) {
        알린 = 기다림;
        찍기(`[준비] 같은 준비 주소의 다른 실행을 기다리는 중 — ${String(Math.round(기다림 / 60_000))}분`);
      }
      ({ 상태, 몸 } = await 요청({ hold: 몸.hold }));
    }
    if (상태 === 200 && 몸.state === 'NONE') return 없음;
    if (상태 === 200 && 몸.state === 'FAILED') return 실패(몸.note ?? '이유 없음');
    // 관리 서버가 이 통로를 아직 모른다(배포 전 옛 서버) — 지금처럼 준비 없이 실행한다
    if (상태 === 404 && 몸.error !== 'NO_HOLD') {
      찍기('[준비] 관리 서버에 작성 준비 통로가 없다 — 준비 없이 실행한다');
      return 없음;
    }
    if (상태 !== 200 || 몸.state !== 'READY' || 몸.hold === undefined) return 실패(`관리 서버 응답 ${String(상태)}${몸.error ? ` ${몸.error}` : ''}`);
    const hold = 몸.hold;
    writeFileSync(실패수파일(결과폴더), '0');
    찍기(`[준비] 테스트 데이터 준비 완료 · ${String(Math.round((Date.now() - 시작) / 1000))}초(대기 포함)`);
    // 유지 신호 — 끊기면 관리 서버가 5분 뒤 잠금을 푼다. 실패해도 실행은 계속한다
    const 유지 = setInterval(() => void 요청({ hold }).catch(() => undefined), 유지간격_ms);
    유지.unref();
    return {
      풀기: async () => {
        clearInterval(유지);
        await 풀기(hold);
      },
    };
  } catch (e) {
    return 실패(`관리 서버에 준비를 요청하지 못했다 · ${e instanceof Error ? e.message : String(e)}`);
  }
}

export function 실패수읽기(결과폴더: string): number {
  const 파일 = 실패수파일(결과폴더);
  const 수 = existsSync(파일) ? Number(readFileSync(파일, 'utf8').trim()) : 0;
  return Number.isInteger(수) && 수 > 0 ? 수 : 0;
}
