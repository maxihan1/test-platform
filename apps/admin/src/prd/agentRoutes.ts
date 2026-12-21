// 작성 에이전트가 부르는 표준 기획서 통로 — 그 요청 서비스의 현재 버전 · 기준 버전 읽기 · 옮기기 결과 올리기 · 화면 기록 읽기 · 올리기 · 화면이 맞음 건의 실패 trace · 서비스 지도 · 게임 지도 · 조작 맵 · 앱 조작 맵 · 앱 배운 것 (도메인/작성 §7 「표준 기획서 통로」 · 「앱 조작 맵 통로」 · 「앱 배운 것 통로」 · 도메인/게임 §7)
// 서비스 경계는 문이 요청 번호로 봤다. 여기서는 맥 계정 · 집은 쪽 · 도는 중인지를 본다(authoring/agentRoutes.ts 와 같은 문턱)

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { 집은쪽인가 } from '../authoring/agentRoutes.js';
import { 문서설정읽기 } from '../apidoc/store.js';
import { 대상줄들읽기, 작성계정줄고르기, 폰앱인가 } from '../authoring/reverse.js';
import { 지도를읽는다 } from './apiMap.js';
import { 게임서비스인가, 뒤집힌버그후보, 만든종류읽기, 요소검사, 요소넣기, 지도글 } from './gameMap.js';
import { 고침이팝업을올렸나, 맵글, 조작행검사, 조작행넣기 } from './gameRoute.js';
import { 맵줄검사, 맵줄넣기, 앱맵글, 앱서비스인가 } from './appRoute.js';
import { 배운것글, 배운줄검사, 배운줄넣기, 뒤집힌버그후보 as 앱뒤집힌버그후보 } from './appLearned.js';
import type { 앱요청 } from '../authoring/store.js';
import { TCID } from '../catalog/rules.js';
import { 누가, 판번호, 틀린판번호 } from './routes.js';
import { 본문상한, 항목검사, 화면번호들, 화면이맞음건인가 } from './rules.js';
import { 다봄, 다봄검사, 화면검사, 화면넣기, 화면들 } from './screens.js';
import { 앱실패자료 } from './failItem.js';
import { 게임실패자료 } from './gameFailData.js';
import { 실패요약 } from './screenRight.js';
import { 기준판, 서비스접두사, 옮기기, 읽은판, 지금판, 판하나 } from './store.js';

type 경로 = { Params: { id: string } };
const 서버없음 = { error: 'BAD_SCREEN', detail: 'env' } as const;
const 게임아님 = { error: 'NOT_GAME_SERVICE' } as const;
const 앱아님 = { error: 'NOT_APP_SERVICE' } as const;

/**
 * 화면 기록을 둘 대상 서버 줄 — 요청의 것이다. Android 앱 · 게임은 앱 줄(앱 · 게임 첫 화면을 읽는 줄 — 요청 env 가 먼저고 운영 줄은 건너뛴다)에 둔다.
 * 게임 정방향은 요청에 줄이 없고, 훑기는 그 줄의 앱 파일로 켠 앱을 본 것이다 (도메인/게임 §3.10 「지도」 · GAME-F1-10 · 작성 §3.6 「앱 · 게임 역방향」 4)
 */
async function 화면줄(행: 앱요청): Promise<string | null> {
  const 종류 = (await 문서설정읽기(행.serviceId))?.kind;
  if (!폰앱인가(종류)) return 행.env;
  // PC 게임은 빌드가 있는 줄이다 — 집기 계정 · app-link 와 같은 작성계정줄고르기 (도메인/게임 §3.10 「어느 빌드를 깔까」)
  return (await 작성계정줄고르기(행.serviceId, 종류, await 대상줄들읽기(행.serviceId), 행.env))?.env ?? null;
}

/**
 * 맥 계정 · 집은 쪽 · 도는 중. 본문보다 먼저 본다 — 끝난 요청에는 본문 모양과 상관없이 409 다.
 * 노트 고치기 줄(서비스 칸이 빔)은 애플리케이션 자료가 없어 400 BAD_KIND — 그 일은 집기 note 칸만 읽는다
 */
export async function 도는집은요청(req: FastifyRequest, reply: FastifyReply): Promise<앱요청 | null> {
  const 행 = await 집은쪽인가(req, reply);
  if (행 === null) return null;
  if (행.status !== 'RUNNING') {
    await reply.code(409).send({ error: 'NOT_RUNNING', detail: 행.status });
    return null;
  }
  const 서비스 = 행.serviceId;
  if (서비스 === null) {
    await reply.code(400).send({ error: 'BAD_KIND', detail: 행.kind });
    return null;
  }
  return { ...행, serviceId: 서비스 };
}

export default async function prdAgentRoutes(app: FastifyInstance): Promise<void> {
  app.get<경로>('/authoring/requests/:id/prd', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    // 기준 버전은 반영 요청이 바뀐 항목과 옛 문장(설계가 바뀐 종류)을 알려고 읽는다 — 화면의 「반영 안 됨」과 같은 기준이다.
    // 반영 요청은 집을 때 적은 판을 읽는다 — 그 사이 사람이 저장한 판까지 넣으면 병합 뒤에도 그 고침이 「반영 안 됨」으로 남는다
    const 적은판 = 행.params.prdApply === true ? await 읽은판(행.id) : null;
    const [판, base] = await Promise.all([적은판 === null ? 지금판(행.serviceId) : 판하나(행.serviceId, 적은판), 기준판(행.serviceId)]);
    return { version: 판?.version ?? 0, items: 판?.items ?? [], base };
  });

  app.post<경로 & { Body: Record<string, unknown> | null }>(
    '/authoring/requests/:id/prd',
    { bodyLimit: 본문상한 },
    async (req, reply) => {
      const 행 = await 도는집은요청(req, reply);
      if (행 === null) return reply;
      const baseVersion = 판번호(req.body?.baseVersion);
      if (baseVersion === null) return 틀린판번호(reply, 'baseVersion');
      const 접두사 = await 서비스접두사(행.serviceId);
      const 읽음 = 항목검사(req.body?.items, 접두사);
      if ('error' in 읽음) return reply.code(400).send(읽음);
      // 화면이 맞음 요청이면 그 번호의 바뀐 항목을 서버가 확정 · 사람이 고친 것으로 단다 — 본문이 아니라 요청 행에서 읽는다
      const 결과 = await 옮기기(행.id, 행.serviceId, 접두사, baseVersion, 읽음.items, 누가(req), 화면번호들(행.params));
      if (!('error' in 결과)) return 결과;
      return reply.code(결과.error === 'NOT_RUNNING' ? 409 : 400).send(결과);
    },
  );

  // 화면 기록 — 작업 바탕 디스크 저장본을 대신한다. 본문은 이 통로로만 읽는다(로그인 화면의 이름 · 이메일이 들 수 있다).
  // 대상 서버는 요청 행의 것이다 — 대상 서버가 없는 요청(대조가 아니다)은 저장본이 없고 올리지 못한다 (PRD-F9-29). 게임은 앱 줄이다(위 화면줄)
  app.get<경로>('/authoring/requests/:id/screens', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const env = await 화면줄(행);
    // params.rescanScreens 요청은 저장본을 안 준다 — 크롤러가 전부 「새 화면」으로 보고 다시 훑고, 올릴 때 못 본 화면을 지운다 (이 서비스 화면 기록을 처음부터 다시 훑는 길)
    return env === null || 행.params.rescanScreens === true ? { screens: [], links: [] } : 화면들(행.serviceId, env);
  });

  app.put<경로 & { Body: unknown }>('/authoring/requests/:id/screens', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const env = await 화면줄(행);
    if (env === null) return reply.code(400).send(서버없음);
    const 읽음 = 화면검사(req.body);
    if ('error' in 읽음) return reply.code(400).send(읽음);
    await 화면넣기(행.serviceId, env, 읽음.화면, 읽음.links, 읽음.apis);
    return reply.code(204).send();
  });

  // 「화면이 맞음」 요청의 실패 trace — 그 요청에 실린 실행 · 케이스 것만, 가린 요약 줄로 준다 (작성 §7 「표준 기획서 통로」 · §3.6 "관문이 Fail 하면")
  app.get<경로 & { Querystring: { runId?: string; tcId?: string } }>('/authoring/requests/:id/trace', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const runId = Number(req.query.runId);
    const tcId = req.query.tcId ?? '';
    if (!Number.isSafeInteger(runId) || runId <= 0 || !TCID.test(tcId)) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    // 실린 짝이 아니면 없는 것과 같다 — 번호로 다른 실행의 기록을 떠보지 못하게
    if (!화면이맞음건인가(행.params, runId, tcId)) return reply.code(404).send({ error: 'NO_TRACE', detail: '이 요청의 화면이 맞음 건이 아니다' });
    // 게임 · Android 앱 항목은 브라우저 trace 를 안 남긴다 — 게임은 실패한 절차 · 오류 원문 · 오브젝트 목록 · 게임 오류 로그를 준다 (도메인/게임 §3.10 「실패 자동 수정」 3)
    // 앱은 실패한 절차 · 오류 · 먼저 Fail 한 확인 문장이다. 네 종류 모두 정식 실행 Fail 자료(fail)를 같이 준다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
    const 결과 = (await 게임서비스인가(행.serviceId))
      ? await 게임실패자료(행.serviceId, runId, tcId)
      : (await 앱서비스인가(행.serviceId))
        ? await 앱실패자료(행.serviceId, runId, tcId)
        : await 실패요약(행.serviceId, runId, tcId);
    return 'error' in 결과 ? reply.code(404).send(결과) : 결과;
  });

  // 서비스 지도 — 자식이 조작 뒤 기다릴 API 를 고르고 Fail 한 관문을 가른다. 기대값의 근거로는 안 쓴다 (작성 §3.6 「서비스 지도」)
  app.get<경로>('/authoring/requests/:id/apis', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    return 지도를읽는다(행.serviceId);
  });

  // 게임 지도 — 게임 애플리케이션만. 지도는 화면에 보이지 않고 AI 가 다음 작성 때 읽는다 (도메인/게임 §3.10 「게임에만 있는 지도 넷」)
  app.put<경로 & { Body: unknown }>('/authoring/requests/:id/game-elements', { bodyLimit: 본문상한 }, async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 게임서비스인가(행.serviceId))) return reply.code(400).send(게임아님);
    const 읽음 = 요소검사(req.body, await 만든종류읽기(행.serviceId), await 뒤집힌버그후보(행.serviceId));
    if ('error' in 읽음) return reply.code(400).send(읽음);
    await 요소넣기(행.serviceId, 읽음.elements, 읽음.remove);
    return reply.code(204).send();
  });

  app.get<경로>('/authoring/requests/:id/game-map', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 게임서비스인가(행.serviceId))) return reply.code(400).send(게임아님);
    return { text: await 지도글(행.serviceId) };
  });

  // 조작 맵 — 게임 애플리케이션만. 탐색 플레이가 해 본 동작을 행으로 올리고 다음 작성의 경로 검색이 맵 글을 읽는다 (도메인/게임 §3.10 「탐색 플레이 · 조작 맵」)
  app.put<경로 & { Body: unknown }>('/authoring/requests/:id/game-route', { bodyLimit: 본문상한 }, async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 게임서비스인가(행.serviceId))) return reply.code(400).send(게임아님);
    const 읽음 = 조작행검사(req.body);
    if ('error' in 읽음) return reply.code(400).send(읽음);
    const 팝업 = 고침이팝업을올렸나(행.params, 읽음.rows);
    if (팝업 !== null) return reply.code(400).send(팝업);
    await 조작행넣기(행.serviceId, 읽음.rows, 읽음.remove);
    return reply.code(204).send();
  });

  app.get<경로>('/authoring/requests/:id/game-route', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 게임서비스인가(행.serviceId))) return reply.code(400).send(게임아님);
    return { text: await 맵글(행.serviceId) };
  });

  // 앱 조작 맵 — Android 앱만. 앱 탐색이 배운 길 · 데이터 세팅 · API 를 줄로 올리고 다음 작성의 경로 검색이 맵 글을 읽는다 (도메인/작성 §3.6 「★ 앱 탐색」)
  app.put<경로 & { Body: unknown }>('/authoring/requests/:id/app-route', { bodyLimit: 본문상한 }, async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 앱서비스인가(행.serviceId))) return reply.code(400).send(앱아님);
    const 읽음 = 맵줄검사(req.body);
    if ('error' in 읽음) return reply.code(400).send(읽음);
    await 맵줄넣기(행.serviceId, 읽음.rows, 읽음.remove);
    return reply.code(204).send();
  });

  app.get<경로>('/authoring/requests/:id/app-route', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 앱서비스인가(행.serviceId))) return reply.code(400).send(앱아님);
    return { text: await 앱맵글(행.serviceId) };
  });

  // 앱 배운 것 — Android 앱만. 배우기가 「이걸 하면 어떻게 되나」를 줄로 올리고 다음 작성의 찾기 명령이 글을 읽는다 (도메인/작성 §3.6 「★ 앱 배우기」)
  app.put<경로 & { Body: unknown }>('/authoring/requests/:id/app-learned', { bodyLimit: 본문상한 }, async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 앱서비스인가(행.serviceId))) return reply.code(400).send(앱아님);
    const 읽음 = 배운줄검사(req.body, await 앱뒤집힌버그후보(행.serviceId));
    if ('error' in 읽음) return reply.code(400).send(읽음);
    await 배운줄넣기(행.serviceId, 읽음.rows);
    return reply.code(204).send();
  });

  app.get<경로>('/authoring/requests/:id/app-learned', async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    if (!(await 앱서비스인가(행.serviceId))) return reply.code(400).send(앱아님);
    return { text: await 배운것글(행.serviceId) };
  });

  // seen 5,000개에 화면 크기 차이(화면 하나 최대 13KB)까지 실려 기본 1MiB 를 넘을 수 있다 (PRD-F10-07)
  app.post<경로 & { Body: unknown }>('/authoring/requests/:id/screens/done', { bodyLimit: 본문상한 }, async (req, reply) => {
    const 행 = await 도는집은요청(req, reply);
    if (행 === null) return reply;
    const env = await 화면줄(행);
    if (env === null) return reply.code(400).send(서버없음);
    const 읽음 = 다봄검사(req.body);
    if ('error' in 읽음) return reply.code(400).send(읽음);
    return 다봄(행.serviceId, env, 읽음.seen, 읽음.complete);
  });
}
