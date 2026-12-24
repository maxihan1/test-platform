// 작성 에이전트가 AI 를 띄우기 전에 부르는 통로 — 서버 러너가 디바이스 팜의 폰에서 앱 · 게임 첫 화면을 읽어 온다 (도메인/작성 §7 「앱 화면 통로」 · 도메인/게임 §7 「게임 첫 화면」)
// AI 는 러너에 닿지 않는다. 읽는 것은 에이전트이고 이 라우트가 중계한다

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { 깔앱 } from '../execution/buildFile.js';
import { 거를패키지, 팜주소, 팜폰으로, 표시본문 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { PC기다리는실행있나 } from '../execution/pcFarm.js';
import { 폰을놓는다, 폰을바로잡는다 } from '../execution/phone.js';
import { runnerUrl, 러너머리 } from '../execution/runnerAddr.js';
import { 도는집은요청 } from '../prd/agentRoutes.js';
import { 게임서비스인가 } from '../prd/gameMap.js';

import { 펀QA인가 } from './funQa.js';
import { 원래측정 } from './funQaPlan.js';
import { 다시플레이빌드, 이름빌드번호 } from './funQaStore.js';
import { 게임칸읽기 } from './gamePads.js';
import { PC빌드줄고르기, 대상줄들읽기, 앱줄고르기 } from './reverse.js';
import { db } from './store.js';

export type 앱화면답 = { screen: string | null; reason: string | null };
/**
 * 작성 AI 가 appium-cli 로 폰을 눌러 가며 읽을 때 붙을 팜 Appium 주소와 앱 파일 — 첫 화면을 못 읽었어도 준다 (§3.6 「앱 화면」 「눌러 가며 읽기」).
 * token 은 첫 화면의 폰을 잡은 서버 계정 대신 PAT 다. 에이전트가 자식의 PLATFORM_APPIUM_TOKEN 으로 넘긴다 (§7 「앱 화면 통로」 appium.token)
 */
export type 앱탐색 = { url: string; app: string; token?: string };

/** 팜에서 폰을 잡아 그 번호로 일을 맡기고 놓는다 — 라우트는 팜폰으로, 검사는 가짜를 넘긴다 */
export type 폰잡기 = (일: (udid: string) => Promise<앱화면답>, 못잡음: (이유: string) => 앱화면답) => Promise<앱화면답>;

/** 러너의 어느 통로를 얼마나 기다리나. 에이전트의 기다림이 이보다 길어야 러너가 폰을 읽는 중에 에이전트가 먼저 끊지 않는다 —
 * 앞뒤의 팜 잡기 · 놓기(farm.ts — 정리 중 기다림 20초 · 부를 때마다 10초)를 더해도 남게 잡았다 */
export type 읽을곳 = { 길: '/app-screen' | '/game-screen'; 기다림_ms: number };
// 러너의 연결 열기 60초 + 앱 켜기 20초(kit 앱을켠다) + 화면 받기 30초 + 닫기 10초에 여유를 더한다 (에이전트 180초)
export const 앱길: 읽을곳 = { 길: '/app-screen', 기다림_ms: 130_000 };
// 열기 60초 + 앱 켜기 20초 + 게임이 답하기까지 120초(kit openGame — 마지막 ping 이 20초 더 넘길 수 있다) + 트리 20초 + 닫기 10초에 여유를 더한다 (에이전트 360초).
// 먼저 끊으면 아래 finally 가 팜 폰을 놓는데 러너는 아직 그 폰에서 읽고 있다
export const 게임길: 읽을곳 = { 길: '/game-screen', 기다림_ms: 285_000 };
const 이유_상한 = 200;

const 짧게 = (글: string): string => (글.length > 이유_상한 ? `${글.slice(0, 이유_상한)}…` : 글);

/**
 * 러너에 화면을 부탁한다. 읽지 못하면 이유를 돌려줄 뿐 던지지 않는다 — 작성은 화면 없이도 간다.
 * 앱 파일 경로가 없으면 앱이 없는 서비스다 — 이유도 없이 비운다.
 * admin 의 폰 잠금(정식 실행의 디바이스 줄)을 쥐고 읽는다 — 안 쥐면 도는 android 실행의 연결을 가로챈다. 기다리지 않고 바쁘면 이유만 돌려준다.
 * 팜 폰은 잠금 안에서 잡고 놓는다 — 정식 실행과 같은 길이다 (러너 §5.2 「디바이스 팜 접속 방식」).
 * 토큰은 폰을 잡은 팜 토큰이다. 러너가 연결을 열고 닫을 때 같은 주인이어야 팜이 받는다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
 */
export async function 앱화면읽기(
  appPath: string | null,
  러너: string,
  잡기: 폰잡기 | undefined,
  부르기: typeof fetch = fetch,
  곳: 읽을곳 = 앱길,
  토큰?: string,
): Promise<앱화면답> {
  if (appPath === null) return { screen: null, reason: null };
  if (잡기 === undefined) return { screen: null, reason: 'Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않다' };
  if (!폰을바로잡는다()) return { screen: null, reason: '디바이스가 다른 실행에 쓰이는 중이다' };
  try {
    return await 잡기((udid) => 러너에묻는다(appPath, udid, 러너, 부르기, 곳, 토큰), (이유) => ({ screen: null, reason: 이유 }));
  } finally {
    폰을놓는다();
  }
}

async function 러너에묻는다(appPath: string, udid: string, 러너: string, 부르기: typeof fetch, 곳: 읽을곳, 토큰: string | undefined): Promise<앱화면답> {
  try {
    const res = await 부르기(`${러너}${곳.길}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...러너머리() },
      body: JSON.stringify({ app: appPath, udid, ...(토큰 !== undefined && { farmToken: 토큰 }) }),
      signal: AbortSignal.timeout(곳.기다림_ms),
    });
    const 몸 = (await res.json().catch(() => null)) as { screen?: unknown; error?: unknown; detail?: unknown } | null;
    if (res.ok && typeof 몸?.screen === 'string') return { screen: 몸.screen, reason: null };
    if (res.status === 409) return { screen: null, reason: '디바이스가 다른 실행에 쓰이는 중이다' };
    const 말 = typeof 몸?.detail === 'string' ? 몸.detail : typeof 몸?.error === 'string' ? 몸.error : `HTTP ${res.status}`;
    return { screen: null, reason: `러너가 화면을 못 읽었다: ${짧게(말)}` };
  } catch (err) {
    return { screen: null, reason: `러너에 닿지 못했다: ${짧게(err instanceof Error ? err.name : '알 수 없는 오류')}` };
  }
}

/**
 * 앱이 있고 팜이 붙었을 때만. 팜 주소는 admin 이 보는 주소 그대로다 — 작성 컨테이너도 같은 이름으로 닿는다(docker-compose author extra_hosts).
 * DEVICE_FARM_URL 은 `/wd/hub` 가 붙은 형태로 안내한다(SETUP 「디바이스 팜」) — 붙었든 안 붙었든 한 번만 붙인다
 */
export function 앱탐색주소(appPath: string | null, 팜: string | undefined, 토큰?: string): 앱탐색 | null {
  return appPath === null || 팜 === undefined ? null : { url: `${팜.replace(/\/wd\/hub$/, '')}/wd/hub`, app: appPath, ...(토큰 !== undefined && { token: 토큰 }) };
}


const 빌드없음 = '탐색을 시작한 빌드의 파일이 없어 같은 빌드로 플레이할 수 없습니다';
const 비움 = { screen: null, reason: null };
/** 빌드 이름 인자 — 1~100자 글만 받는다(app_build.build_no) */
const 빌드이름 = (v: unknown): string | undefined => (typeof v === 'string' && v.length > 0 && v.length <= 100 ? v : undefined);

/**
 * 작성 에이전트에 줄 앱 — app-screen 과 app-link 가 같은 줄 · 같은 규칙으로 고른다. 줄은 집기 계정 · 대상 서버와 같은 규칙(앱줄고르기)이고
 * 그 줄의 최신 빌드가 앱 파일 경로보다 앞선다 (도메인/실행 §3.11)
 */
async function 작성앱줄(행: { serviceId: number; env: string | null }): Promise<{ env: string; appPath: string | null } | null> {
  if ((await 게임칸읽기(행.serviceId))?.gamePlatform === 'windows') return PC빌드줄(행);
  return 앱줄고르기(await 대상줄들읽기(행.serviceId), 행.env) ?? null;
}

/**
 * fun QA 작성이 처음 받은 게임 빌드와 그 빌드를 고른 대상 서버 줄을 적는다 — 그 빌드의 QA 리포트에 드는 열쇠다.
 * 탐색도 같은 필드에 적는다. 처음 받은 빌드로 끝까지 실행한다 (도메인/탐색적테스트 "실행: 세션과 PC").
 * 한 번 적으면 안 바꾼다. 도중에 빌드가 지워져 다른 빌드로 넘어가도 플레이 대부분을 처음 빌드로 했다 (공통/4-데이터모델 「fun QA 를 리포트에 넣는 칸」)
 */
async function 펀QA빌드적기(행: { id: number; kind: string; params: unknown }, env: string, buildNo: string | null): Promise<void> {
  if (buildNo === null || !(펀QA인가(행.params) || 행.kind === 'EXPLORE')) return;
  await (await db()).query('UPDATE authoring_request SET build_no = $2, build_env = $3 WHERE id = $1 AND build_no IS NULL', [행.id, buildNo, env]);
}

/** 탐색이 처음 받은 빌드. 탐색이 아니거나 아직 받지 않았으면 null 이다. 목표마다 다시 물어도 같은 빌드를 준다 */
async function 탐색빌드(행: { id: number; kind: string }): Promise<{ env: string; buildNo: string } | null> {
  if (행.kind !== 'EXPLORE') return null;
  const r = await (await db()).query<{ build_no: string | null; build_env: string | null }>('SELECT build_no, build_env FROM authoring_request WHERE id = $1', [행.id]);
  const { build_no: buildNo, build_env: env } = r.rows[0] ?? { build_no: null, build_env: null };
  return buildNo === null || env === null ? null : { env, buildNo };
}

/** PC 게임은 app_path 로 물러서지 않는다 — 빌드가 없으면 null 이다. 그 줄 최신 zip 의 서명 주소를 준다 (집기 계정과 같은 PC빌드줄고르기) */
async function PC빌드줄(행: { serviceId: number; env: string | null }): Promise<{ env: string; appPath: null } | null> {
  const 줄 = await PC빌드줄고르기(행.serviceId, await 대상줄들읽기(행.serviceId), 행.env);
  return 줄 === undefined ? null : { env: 줄.env, appPath: null };
}

export default async function appScreenAgentRoutes(app: FastifyInstance): Promise<void> {
  // 게임은 앱 화면을 안 읽는다 — Unity 화면은 Appium 에게 빈 판 하나다. 게임 첫 화면은 아래 game-screen 이 준다 (도메인/게임 §3.10 「작성 — 한 바퀴」 앱 규칙과 다른 곳)
  const 읽어준다 = (게임만: boolean, 곳: 읽을곳, 칸: 'appium' | 'game') => async (req: FastifyRequest<{ Params: { id: string }; Querystring: { buildNo?: string } }>, reply: FastifyReply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if ((await 게임서비스인가(행.serviceId)) !== 게임만) return { ...비움, [칸]: null };
    const PC게임 = 게임만 && (await 게임칸읽기(행.serviceId))?.gamePlatform === 'windows';
    const 처음 = await 탐색빌드(행);
    const 줄 = 처음 === null ? await 작성앱줄(행) : { env: 처음.env, appPath: null };
    // 실제 플레이만 하는 fun QA 측정은 원래 측정의 빌드로만 플레이한다. 그 빌드 파일이 지워졌으면 다른 빌드로 가지 않는다 — 결과가 원래 빌드 리포트에 붙는다 (게임-플레이 "fun QA 작성")
    const 다시 = 게임만 && 원래측정(행.params) !== null;
    // fun QA 측정은 에이전트가 넘긴 빌드 이름(게임 파일을 만든 빌드)으로 설치한다 — 새 빌드가 올라와도 시뮬 입력 · 심기 지도와 같은 빌드다
    const 이름 = 게임만 && !다시 && 펀QA인가(행.params) ? 빌드이름(req.query.buildNo) : undefined;
    const 고정 = 처음 !== null ? await 이름빌드번호(행.serviceId, 처음.env, 처음.buildNo) : 다시 ? await 다시플레이빌드(행.id) : 이름 !== undefined && 줄 !== null ? await 이름빌드번호(행.serviceId, 줄.env, 이름) : undefined;
    if (다시 && 고정 === undefined) return { screen: null, reason: '원래 측정의 빌드 파일이 없어 같은 빌드로 플레이할 수 없다', game: null };
    const 깐 = 줄 === null ? null : await 깔앱(행.serviceId, 줄.env, 줄.appPath, 고정);
    if (처음 !== null && 깐?.buildNo !== 처음.buildNo) return { screen: null, reason: 빌드없음, game: null };
    // 이름을 못 찾아 최신 빌드로 간 측정은 그 빌드를 행에 적지 않는다 — 게임 파일이 없어 시작 검사에서 닫히고, 재지 않은 빌드의 리포트에 들지 않게
    if (게임만 && 줄 !== null && 깐 !== null && !(이름 !== undefined && 고정 === undefined)) await 펀QA빌드적기(행, 줄.env, 깐.buildNo);
    const appPath = 깐?.링크 ?? null;
    // 게임은 앱 파일이 없으면 켤 게임이 없다 — 앱처럼 「앱 없는 서비스」로 비우면 AI 가 이유를 모른다. PC 게임은 에이전트가 이 이유로 PC 를 잡기 전에 멈춘다
    if (게임만 && appPath === null) return { screen: null, reason: PC게임 ? 'Windows 빌드가 없다 — 그 애플리케이션에 Windows 빌드 zip 을 업로드한 뒤 다시 작성한다' : '대상 서버 줄에 게임 앱 파일 경로가 없다', game: null };
    const 팜 = 팜주소();
    // 작성 AI 는 서버 계정이다. 한 번 고른 토큰으로 폰을 잡고 러너가 붙고, AI 가 눌러 가며 읽을 때도 같은 주인으로 붙게 넘긴다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
    const 토큰 = 팜 === undefined || appPath === null ? undefined : await 서버팜토큰();
    // PC 게임은 폰을 안 잡는다 — AI 가 그 팜 주소 · 토큰으로 PC 를 잡고 zip 을 깐 뒤 control-cli 로 첫 화면을 읽는다 (도메인/게임 §3.10 「작성 — PC 게임은 PC 에서 읽고 돌려 본다」)
    if (PC게임) return { screen: null, reason: 'PC 게임은 작성 AI 가 PC 에서 읽는다', game: 앱탐색주소(appPath, 팜, 토큰) };
    // 스토어 앱(패키지 이름)이면 그 앱이 깔린 폰만 잡는다 — 깔지 않고 켜서다 (러너 §5.2 「플레이스토어 앱 — 패키지 이름」)
    // VISION 목록에 작성을 요청한 사람과 "테스트 작성" 을 보인다 — AI 가 뒤에 hold 로 잡는 디바이스도 같은 값이다(자식 환경값 · 러너 §5.2 "요청한 사람 · 용도")
    const 표시 = 표시본문(행.requestedByName, 'authoring');
    const 잡기: 폰잡기 | undefined = 팜 === undefined ? undefined : (일, 못잡음) => 팜폰으로(팜, 일, 못잡음, fetch, undefined, undefined, 토큰, 거를패키지(appPath), 표시);
    const 답 = await 앱화면읽기(appPath, runnerUrl(), 잡기, fetch, 곳, 토큰);
    return { ...답, [칸]: 앱탐색주소(appPath, 팜, 토큰) };
  };
  app.get('/authoring/requests/:id/app-screen', 읽어준다(false, 앱길, 'appium'));
  app.get('/authoring/requests/:id/game-screen', 읽어준다(true, 게임길, 'game'));
  // 링크만 — 서명 링크는 길어야 2시간이라 작성 동안 에이전트가 30분마다 다시 받아 자식의 링크 파일에 갈아 끼운다. 폰을 안 잡고 러너도 안 부른다 (§7 「앱 화면 통로」 app-link)
  // build 는 에이전트가 시작 때 받은 링크의 빌드 번호다 — 그 빌드가 남았으면 같은 빌드로 다시 서명한다(케이스를 쓴 빌드와 돌려 보는 빌드가 같게)
  // 팜 토큰도 같이 준다 — 대신 PAT 는 3시간이라 시작 때 것 하나로는 긴 작성 도중에 401 이다(11-14 MTA #15375). 서버는 2시간 아래로 남으면 새로 받는다
  // buildNo(빌드 이름)는 fun QA 만 받는다 — 게임 파일을 만든 빌드로 설치한다(위 game-screen 과 같다)
  app.get('/authoring/requests/:id/app-link', async (req: FastifyRequest<{ Params: { id: string }; Querystring: { build?: string; buildNo?: string } }>, reply: FastifyReply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const 처음 = await 탐색빌드(행);
    const 번호 =
      처음 !== null ? await 이름빌드번호(행.serviceId, 처음.env, 처음.buildNo) : /^\d{1,12}$/.test(req.query.build ?? '') ? Number(req.query.build) : undefined;
    const 줄 = 처음 === null ? await 작성앱줄(행) : { env: 처음.env, appPath: null };
    // 실제 플레이만 하는 측정은 build 가 없어도 원래 측정 빌드다(game-screen 과 같다)
    const 다시 = 번호 === undefined && 원래측정(행.params) !== null;
    const 이름 = 번호 === undefined && !다시 && 펀QA인가(행.params) ? 빌드이름(req.query.buildNo) : undefined;
    const 고정 = 번호 ?? (다시 ? await 다시플레이빌드(행.id) : 이름 !== undefined && 줄 !== null ? await 이름빌드번호(행.serviceId, 줄.env, 이름) : undefined);
    // buildNo 는 링크가 까는 빌드의 이름 — 에이전트가 crawl 결과를 앱 조작 맵에 올릴 때 「어느 빌드에서 통과」로 단다. 빌드 없이 app_path 면 null (§3.6 「★ 앱 탐색」 · APP-F4-05)
    const 깐 = 줄 === null ? { 링크: null, buildNo: null } : await 깔앱(행.serviceId, 줄.env, 줄.appPath, 고정);
    // 탐색을 시작한 빌드의 파일이 없으면 다른 빌드로 가지 않고 링크를 비운다
    const { 링크, buildNo } = 처음 !== null && 깐.buildNo !== 처음.buildNo ? { 링크: null, buildNo: null } : 깐;
    if (줄 !== null && !(이름 !== undefined && 고정 === undefined)) await 펀QA빌드적기(행, 줄.env, buildNo);
    // 링크가 없어도(도중에 앱 줄이 바뀜) 준다 — 잡은 폰은 그 토큰으로 놓아야 한다
    const 토큰 = 팜주소() === undefined ? undefined : await 서버팜토큰();
    // 게임을 배우느라 PC 를 쥔 작성이 세션 경계에서 보고 비켜 준다 — 기다리는 실행이 있을 때만 싣는다 (도메인/게임 §3.10 「게임 배우기」 양보)
    return { app: 링크, buildNo, ...(토큰 !== undefined && { token: 토큰 }), ...(PC기다리는실행있나() && { pcWaiting: true }) };
  });
}
