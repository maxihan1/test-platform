// 러너 POST /execute 호출 (SPEC §5.2). 판정은 러너가 만든다 — 여기서 다시 계산하지 않는다
// 러너가 죽거나 붙지 못해도 던지지 않는다. 한 항목의 고장이 나머지 항목까지 끌고 내려가면 안 된다

import http from 'node:http';
import https from 'node:https';

import { PC항목인가, type ExecuteRequest, type ExecuteResponse, type ScenarioExecuteRequest, type ScenarioExecuteResponse } from '@platform/kit';

import { 케이스판 } from '../apidoc/caseDoc.js';

import { 서명주소 } from './buildFile.js';
import { 거를패키지, 단위잡는분, 팜주소, 팜폰으로, 폰Chrome으로 } from './farm.js';
import { 실행팜토큰, 실행표시 } from './farmToken.js';
import { 항목을보냈다, 항목폰화면, 항목화면을닫는다, 항목화면을연다 } from './live.js';
import { PC화면을단다 } from './pcScreen.js';
import type { 줄결과 } from './runLifecycle.js';
import { runnerUrl, 답하나, 러너머리 } from './runnerAddr.js';
import type { PendingItem } from './store.js';
import type { 못감함수 } from './trialPhone.js';

// 러너는 자기 제한 시간이 지나면 자식을 죽이고 200 + NA로 돌려준다. 이쪽이 먼저 끊으면 그 부분 결과가 사라진다
const RUNNER_GRACE_MS = 30_000;

// 한도 없는 게임 시나리오(0)는 폰 잡기와 같은 120분 — 맥이 잠들어 답이 안 올 때 항목 · 디바이스 줄이 영영 안 풀리지 않게 둔 통신 상한이다
const 한도없음_HTTP_MS = 120 * 60_000;

export function httpTimeoutMs(timeoutMs: number): number {
  return timeoutMs === 0 ? 한도없음_HTTP_MS : timeoutMs + RUNNER_GRACE_MS;
}

export function na(item: Pick<PendingItem, 'historyId'>, message: string, stack?: string): 줄결과 {
  // 판정할 근거가 없으면 NA다. 실패와 구분돼야 러너 고장과 케이스 실패가 섞이지 않는다 (SPEC §3.2)
  return { historyId: item.historyId, status: 'NA', durationMs: 0, steps: [], error: { message, stack } };
}

/** 러너에 못 갔거나 러너가 안 받았다 — 케이스마다 같은 사유의 미실행으로 채운다. 흐른 시간은 케이스가 하나일 때만 그 케이스 것이다 */
export function 못간답(요청: Pick<ExecuteRequest, 'historyId' | 'cases'>, message: string, stack?: string, durationMs = 0): ExecuteResponse {
  const error = { message, ...(stack !== undefined && { stack }) };
  const 케이스ms = 요청.cases.length === 1 ? durationMs : 0;
  return { historyId: 요청.historyId, durationMs, results: 요청.cases.map((c) => ({ tcId: c.tcId, status: 'NA', durationMs: 케이스ms, steps: [], error })), error };
}

const 답없음 = '러너 답에 이 케이스의 결과가 없습니다';

/** 케이스 하나짜리 실행 단위(옛 형태 파일)의 답을 케이스 줄 하나의 결과로 푼다 — 기기 정보 · FPS 도 그 줄 것이다 */
export function 한건(답: ExecuteResponse): 줄결과 {
  const { tcId: _번호, ...것 } = 답.results[0] ?? { tcId: '', status: 'NA', durationMs: 답.durationMs, steps: [], error: 답.error ?? { message: 답없음 } };
  return { ...것, historyId: 답.historyId, ...(답.device !== undefined && { device: 답.device }), ...(답.device2 !== undefined && { device2: 답.device2 }), ...(답.fps !== undefined && { fps: 답.fps }) };
}

// 돌고 있는 자식 프로세스를 그룹째 끊어 달라고 한다. 이미 끝났거나 러너가 모르는 historyId면 false다 —
// 경합이지 고장이 아니므로 던지지 않는다 (SPEC §5.2). 정식 실행은 android 도 서버 러너가 맡는다 (SPEC 실행 §7)
export async function abortRunner(historyId: number): Promise<boolean> {
  try {
    const res = await fetch(`${runnerUrl()}/abort`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...러너머리() },
      body: JSON.stringify({ historyId }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    return ((await res.json()) as { aborted?: boolean }).aborted === true;
  } catch {
    // 러너에 닿지 못해도 멈춤 자체는 성립한다. 항목은 이미 DB에서 닫혔다
    return false;
  }
}

// 진행 묻기는 runnerProgress.ts 로 옮겼다 — 이 파일이 300줄을 넘었다. 부르던 곳이 그대로 쓰게 다시 내보낸다
export { 러너진행, 시험시나리오진행, 시험진행, 진행, type 러너진행답 } from './runnerProgress.js';

// 400·404·500은 전부 { error, detail } 이다. 사람이 읽을 사유로 합쳐 둔다
export function 거절사유(status: number, json: unknown): string {
  const detail = json as { error?: string; detail?: string } | null;
  return detail === null
    ? `러너가 ${status}로 거절했다`
    : `러너가 거절했다: ${detail.error ?? status} — ${detail.detail ?? ''}`.trim();
}

// fetch(undici) 는 응답 머리를 300초까지만 기다린다(headersTimeout). 러너는 판이 끝나야 머리를 보내므로
// 5분 넘는 케이스·시나리오가 그 벽에 끊긴다. 그래서 긴 호출은 node:http 로 보내고 제한은 요청 전체에 한 번만 건다
// 터널로 이은 맥 러너가 잠들었을 때 매달리지 않게 2초 안에 답하는지 먼저 본다 — 못 닿은 것과 같은 길로 접힌다 (SPEC 도메인/러너 §5.2 「러너 토큰 · 파일 내주기」)
export async function 러너에보낸다(경로: string, 본문: unknown, 제한ms: number): Promise<{ status: number; json: unknown }> {
  const 주소 = runnerUrl();
  if (!(await 답하나(주소))) throw new Error(`러너가 2초 안에 /health 에 답하지 않았다 — 꺼졌거나 잠들었을 수 있다 (${주소})`);
  const url = new URL(`${주소}${경로}`);
  const data = JSON.stringify(본문);
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).request(
      url,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...러너머리() },
        // 공용 agent 의 keep-alive 소켓 제한(5초)이 긴 응답에 끼어들지 않게 한 번 쓰고 버린다
        agent: false,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('error', reject);
        res.on('end', () => {
          clearTimeout(timer);
          const status = res.statusCode ?? 0;
          try {
            resolve({ status, json: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
          } catch (err) {
            // 거절 응답의 본문이 JSON 이 아니면 상태만으로 사유를 만든다. 200 인데 못 읽으면 결과가 없는 것이다
            if (status >= 200 && status < 300) reject(new Error(`러너 응답을 JSON 으로 읽지 못했다: ${String(err)}`));
            else resolve({ status, json: null });
          }
        });
      },
    );
    const timer = setTimeout(() => req.destroy(new Error(`러너가 ${제한ms}ms 안에 답하지 않았다`)), 제한ms);
    req.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    req.end(data);
  });
}

/** 디스패처가 실행 하나 동안 한 번 잡은 폰(게임)과 그때 쓴 토큰. 토큰이 undefined 면 서버 계정으로 잡았다 */
export interface 잡은폰 {
  udid: string;
  토큰: string | undefined;
  // 그 폰의 VISION 화면 링크 — 진행 창 카드가 단다
  화면?: string | undefined;
  // 그 폰 모델 이름 — 옛 팜은 안 준다. PC 는 VISION 기기 이름(pc-<이름>)
  이름?: string | undefined;
  // 윈도우 PC 만 — 디스패처가 깐 게임 이름(exe 이름). 러너에 app 으로 싣는다 (도메인/게임 §3.10 「실행 하나의 흐름」 3)
  게임?: string;
  udid2?: string; // 멀티 디바이스 케이스만 — 같이 잡은 둘째 디바이스. 토큰은 두 대에 같다 (공통/3 "멀티 디바이스 타입")
}

/** 요청에 그대로 싣는 칸 — 실행 단위에 한 벌이라 옛 형태 케이스와 프로시저가 같은 것을 싣는다 */
export const 실행칸 = (item: PendingItem): Pick<ExecuteRequest, 'app' | 'previousApp' | 'apiAuths' | 'engine' | 'adminKey' | 'gamePopups' | 'stability'> => ({
  ...(item.app !== undefined && { app: item.app }),
  ...(item.previousApp !== undefined && { previousApp: item.previousApp }),
  ...(item.apiAuths !== undefined && { apiAuths: item.apiAuths }),
  ...(item.engine !== undefined && { engine: item.engine }),
  ...(item.adminKey !== undefined && { adminKey: item.adminKey }),
  ...(item.gamePopups !== undefined && { gamePopups: item.gamePopups }),
  ...(item.stability !== undefined && { stability: item.stability }),
});

// 멈췄나는 디스패처가 넘긴다. 팜에서 폰을 잡는 몇 초 사이에 멈추면 러너는 아직 그 항목을 몰라 중단을 못 받는다 — 잡은 뒤 한 번 더 본다.
// 잡은폰이 오면 여기서 잡지도 놓지도 않는다
export async function callRunner(
  runId: number,
  item: PendingItem,
  멈췄나: () => boolean = () => false,
  잡은폰?: 잡은폰,
): Promise<줄결과> {
  // API 애플리케이션 케이스는 그 케이스 판 원문을 싣는다. 판이 없으면 러너에 안 보내고 미실행으로 닫는다 (도메인/API §3.8 「응답 모양 확인」)
  let 판: Awaited<ReturnType<typeof 케이스판>>;
  try {
    판 = await 케이스판(item.tcId);
  } catch (err) {
    return na(item, 'API 문서 버전을 읽지 못했습니다', err instanceof Error ? err.message : String(err));
  }
  if ('사유' in 판) return na(item, 판.사유);

  // 화면이 있는 항목(PC · 모바일 웹 · 앱 · 게임)은 장면을 찍는다 — API 애플리케이션 케이스는 desktop 이어도 브라우저를 안 연다.
  // 정식 실행은 늦추지 않고 화면만 찍는다(러너가 runId 로 가른다) (도메인/실행 §3.2 「시험 실행 지금 단계 · 중단 · 정식 실행 화면」)
  const 열쇠 = 항목화면을연다(item.historyId, !('apiDoc' in 판), { runId, timeoutMs: item.timeoutMs });
  const body: ExecuteRequest = {
    runId,
    historyId: item.historyId,
    platform: item.platform,
    filePath: item.filePath,
    baseUrl: item.baseUrl,
    cases: [{ tcId: item.tcId, params: item.params, expected: item.expected }],
    timeoutMs: item.timeoutMs,
    ...실행칸(item),
    ...(열쇠 !== undefined && { live: 열쇠 }),
    ...판,
  };
  try {
    return 한건(await 폰에보낸다(runId, { 번호: item.historyId, item, body, 못감: (이유, stack) => 못간답(body, 이유, stack) }, 멈췄나, 잡은폰));
  } finally {
    항목화면을닫는다(item.historyId);
  }
}

/** 폰 · PC 를 잡아 보내는 길에 드는 것 — 옛 형태 케이스와 프로시저가 같은 길을 탄다 */
export interface 보낼것 {
  /** 러너에 가는 번호(실행 단위 번호) — 장면 · 폰 화면 칸의 열쇠다 */
  번호: number;
  item: Pick<PendingItem, 'platform' | '실제폰' | 'buildId' | 'previousBuildId' | 'app'>;
  body: ExecuteRequest;
  /** 러너에 안 보내고 닫을 때의 답 */
  못감: 못감함수;
}

export async function 폰에보낸다(runId: number, 것: 보낼것, 멈췄나: () => boolean, 잡은폰: 잡은폰 | undefined): Promise<ExecuteResponse> {
  const { 번호, item, body, 못감 } = 것;
  // 모바일 웹은 실행 창 「실행 위치」로 고른 항목만 실제 폰이다 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
  const 폰Chrome = item.platform === 'mobile' && item.실제폰 === true;
  // 윈도우 PC 는 디스패처가 실행 하나 동안 잡고 깐 PC 로만 간다 — 러너 · kit 은 Appium 세션을 안 만든다
  if (PC항목인가(item.platform)) {
    if (잡은폰?.게임 === undefined) return 못감('Windows PC 를 할당하지 않은 항목입니다');
    const pc = 잡은폰;
    if (멈췄나()) return 못감('중단된 실행이라 러너에 보내지 않았습니다');
    항목폰화면(번호, pc.화면, pc.이름);
    // PC 는 kit 이 장면 사진을 안 찍는다 — 카드가 VISION 화면 영상을 받아 간다 (도메인/게임 §3.10 「증적 · 결과」)
    PC화면을단다(`item:${String(번호)}`, { serial: pc.udid, 토큰: pc.토큰 });
    try {
      return await 보낸다({ ...body, udid: pc.udid, app: pc.게임!, ...(pc.토큰 !== undefined && { farmToken: pc.토큰 }) });
    } finally {
      항목폰화면(번호, undefined);
      PC화면을단다(`item:${String(번호)}`, undefined);
    }
  }
  if (item.platform !== 'android' && !폰Chrome) return 보낸다(body);
  // 항목은 abortRun 이 이미 닫았다 — 이 NA 는 닫는 쪽이 덮지 않는다(finished_at IS NULL). 폰을 잡는 몇 초 사이에 멈췄는지 잡은 뒤 본다
  const 멈춤 = (): ExecuteResponse | null => (멈췄나() ? 못감('중단된 실행이라 러너에 보내지 않았습니다') : null);
  // 폰을 잡은 토큰을 러너도 써야 팜이 연결을 받는다. 서버 계정이면 안 싣는다 — 러너가 자기 환경값으로 같은 값을 든다
  const 보낸다폰 = async (udid: string, 토큰: string | undefined, udid2?: string): Promise<ExecuteResponse> => {
    const 멈춘 = 멈춤();
    if (멈춘 !== null) return 멈춘;
    // 앞 빌드도 이 설치 한 번에만 쓰는 서명 주소다. 못 만들면 빼고 보낸다 — 옛판에서올리기 만 「앞 빌드가 없다」로 던진다
    const 앞 = item.previousBuildId === undefined ? null : 서명주소(item.previousBuildId);
    const 폰body: ExecuteRequest = { ...body, udid, ...(udid2 !== undefined && { udid2 }), ...(토큰 !== undefined && { farmToken: 토큰 }), ...(앞 !== null && { previousApp: 앞 }) };
    if (item.buildId === undefined) return 보낸다(폰body);
    // 올린 APK 는 폰을 잡은 뒤 서명 주소를 만든다 — 저장하지 않고 이 설치 한 번에만 쓴다 (도메인/실행 §3.11)
    const app = 서명주소(item.buildId);
    if (app === null) return 못감('PLATFORM_PUBLIC_URL 이 비어 있어 Device VISION 이 빌드를 받을 주소를 만들지 못했습니다');
    return 보낸다({ ...폰body, app });
  };
  // 폰을 잡은 동안만 링크를 단다
  const 폰화면과 = async <T>(화면: string | undefined, 일: () => Promise<T>, 이름?: string): Promise<T> => {
    항목폰화면(번호, 화면, 이름);
    try {
      return await 일();
    } finally {
      항목폰화면(번호, undefined);
    }
  };
  if (잡은폰 !== undefined) return 폰화면과(잡은폰.화면, () => 보낸다폰(잡은폰.udid, 잡은폰.토큰, 잡은폰.udid2), 잡은폰.이름);
  // 실제 폰 모바일 항목은 서버 러너가 팜에 붙어 돈다. 폰은 실행 단위마다 잡고 놓는다 — 놓을 때 팜이 Chrome 데이터를 지워 다음 것이 깨끗한 폰에서 연다 (러너 §5.2 「디바이스 팜 접속 방식」). 정식 실행의 앱 · 게임 항목은 디스패처가 잡은 디바이스를 넘긴다(devicesRun.ts).
  // 팜 주소가 없는데 여기까지 왔다면 요청을 받은 뒤 서버를 다시 띄우며 값을 지웠을 때뿐이다 — 실행 요청 통로가 FARM_OFF 로 거절한다
  const 팜 = 팜주소();
  if (팜 === undefined) return 못감('이 서버에는 Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다');
  // 누른 사람 토큰으로 잡는다 — 팜 화면에 그 사람이 쓰는 중으로 뜬다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
  let 토큰: string | undefined;
  try {
    토큰 = await 실행팜토큰(runId);
  } catch (err) {
    return 못감('누른 사람의 Device VISION 토큰을 받지 못했습니다', err instanceof Error ? err.message : String(err));
  }
  const 표시 = await 실행표시(runId); // VISION 목록의 요청한 사람 · 용도 (러너 §5.2 "요청한 사람 · 용도")
  if (폰Chrome) {
    return 폰Chrome으로(
      팜,
      async (칸, 화면, 이름) => 폰화면과(화면, async () => 멈춤() ?? 보낸다({ ...body, ...칸 }), 이름),
      (이유) => 못감(이유),
      토큰, undefined, undefined, 표시,
    );
  }
  // 올린 빌드는 앱 값 없이 번호만 온다 — 빌드가 앞서 APK 를 까니 거르지 않는다 (러너 §5.2 「플레이스토어 앱 — 패키지 이름」).
  // 잡는 시간은 러너 한도보다 긴 가장 짧은 값이다 — 케이스 하나면 30분, 프로시저는 케이스 수만큼 는다 (러너 §5.2 「케이스별 한도」)
  return 팜폰으로(팜, (udid, 화면, 이름) => 폰화면과(화면, () => 보낸다폰(udid, 토큰), 이름), (이유) => 못감(이유), undefined, undefined, 단위잡는분(body.timeoutMs), 토큰, 거를패키지(item.app), 표시);
}

// 러너가 거절하거나 못 닿으면 그 실행 단위의 케이스만 NA 로 접는다 — 정식 실행 · 케이스 테스트 실행 · 호환성 · 기기 성능이 같은 문장으로 접는다
export async function 보낸다(body: ExecuteRequest): Promise<ExecuteResponse> {
  const startedAt = 항목을보냈다(body.historyId);
  try {
    const res = await 러너에보낸다('/execute', body, httpTimeoutMs(body.timeoutMs));
    if (res.status < 200 || res.status >= 300) return 못간답(body, 거절사유(res.status, res.json), undefined, Date.now() - startedAt);
    const 답 = res.json as ExecuteResponse | null;
    // 러너가 아닌 것이 답했다 — 여기서 안 접으면 던져져 나머지 항목과 실행까지 끌고 내려간다
    return 답 !== null && Array.isArray(답.results) ? 답 : 못간답(body, 답없음, undefined, Date.now() - startedAt);
  } catch (err) {
    // 연결 실패·응답 없음. 이 실행 단위만 NA로 접고 디스패처는 다음 항목으로 넘어간다.
    // 사람이 보는 문장은 사유 한 줄이고 원문(주소·포트)은 상세의 접힌 자리로 간다 (SPEC §8.3)
    const reason = err instanceof Error ? err.message : String(err);
    // 한도 없는 게임 시나리오는 러너가 스스로 안 끊는다 — 통신 상한(120분)에 닿았으면 폰을 쥔 자식이 남지 않게 멈춘다
    if (body.timeoutMs === 0) await abortRunner(body.historyId);
    return 못간답(body, '러너에 닿지 못했습니다', reason, Date.now() - startedAt);
  }
}

// 시나리오 한 판을 러너에 맡긴다 (도메인/러너 「시나리오 실행」). 케이스 호출과 같은 문장으로 접는다 (도메인/시나리오 §7).
// 거절·끊김이면 부품을 비워 돌려준다 — 부품마다 NA 를 채우는 것은 짝 없는 행을 닫는 저장 쪽 규칙이 한다
export async function callScenarioRunner(요청: ScenarioExecuteRequest): Promise<ScenarioExecuteResponse> {
  const startedAt = Date.now();
  const 접는다 = (message: string, stack?: string): ScenarioExecuteResponse => ({
    status: 'NA',
    durationMs: Date.now() - startedAt,
    parts: [],
    error: { message, stack },
  });
  try {
    const res = await 러너에보낸다('/execute-scenario', 요청, httpTimeoutMs(요청.timeoutMs));
    if (res.status < 200 || res.status >= 300) return 접는다(거절사유(res.status, res.json));
    return res.json as ScenarioExecuteResponse;
  } catch (err) {
    return 접는다('러너에 닿지 못했습니다', err instanceof Error ? err.message : String(err));
  }
}
