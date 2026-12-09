// 작성 컨텍스트의 HTTP 라우트 (SPEC 도메인/작성 §7)
// 규약: default export 한 Fastify 플러그인을 app.ts가 /api 접두사로 등록한다

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { resolve } from 'node:path';

import { findService } from '../catalog/store.js';
import { 자료상한, 자료목록, 준비세우기 } from './assetStore.js';
import { 겹침상세, 겹침통로 } from './conflict-routes.js';
import { 같이온칸, 이어작성상세, 이어작성세우기 } from './continue.js';
import { 다섯단계인가, 작성예상 } from './eta.js';
import { 행케이스 } from './cases.js';
import { 행커버리지 } from './coverage.js';
import { 피그마주소정규화 } from './figma.js';
import { 피그마막힘 } from './figmaCheck.js';
import { 로그읽기 } from './log.js';
import { 목록요약들 } from './listSummary.js';
import { 보류상세, 보류통로 } from './held-routes.js';
import { 머지세우기 } from './merge.js';
import { API칸판정, 재실행API } from './apiDoc.js';
import { 디바이스판정 } from './devices.js';
import { 패드판정 } from './gamePads.js';
import { 역방향칸판정 } from './reverse.js';
import { 번호, 물려받을값 } from './params.js';
import { 상세읽기, 중단통로 } from './stop.js';
import { 밖화면뿌리읽기 } from './uncovered.js';
import { 열린작성 } from './openRoots.js';
import { 펀QA인가 } from './funQa.js';
import { 선택맞나 } from './funQaOptions.js';
import { 원래측정 } from './funQaPlan.js';
import { 게임인가, 다시플레이맞나, 선택지읽기, 시작할수있나, 펀QA빌드미리적기 } from './funQaStore.js';
import { 도는실행있나, 뿌리, 뿌리잠그고, 실행들, 최신실행, 한쪽 } from './history.js';
import { 서비스프로젝트 } from '../projectNote/events.js';
import { 이어받을수있나, 줄세우기, 한건, type 요청, type 상태 } from './store.js';

/**
 * 사진이 내려앉는 뿌리.
 *
 * **러너 스크린샷·증적 문서와 같은 자리를 쓴다** (`PLATFORM_ARTIFACTS_DIR`). 폴더만 가른다.
 * **새 설정값을 만들지 않는다** — 배포에서 **볼륨으로 묶인 자리는 여기 하나뿐**이고
 * (`docker-compose.yml` 의 `artifacts:/artifacts`), 다른 자리를 쓰면 컨테이너 안 임시 공간에 떨어져
 * **서버를 다시 띄우는 순간 사진이 통째로 사라진다.** 게다가 다음 PR 의 화면은 이 자리에서 찾으므로
 * **처음부터 한 장도 못 띄운다** (2026-09-22 검토가 잡았다).
 *
 * **쓸 때 읽는다** — 맨 위에서 잡으면 검사가 값을 바꿔도 이미 굳은 뒤다.
 */
export function 사진뿌리(): string {
  return process.env.PLATFORM_ARTIFACTS_DIR ?? resolve(process.cwd(), 'artifacts');
}

// 번호 규칙의 정본은 params.ts 다. assets.ts 가 여기서 가져가므로 다시 내보낸다
export { 번호 };

// 피그마 주소 정규화는 figma.ts 로 뗐다 (2026-09-30 — 300줄). 검사가 여기서 가져가므로 다시 내보낸다
export { 피그마주소정규화 } from './figma.js';

// **배정은 여기서 안 본다. 문(auth/gate.ts)이 이미 막았다.**
// 여기서 보는 것은 그 접두사의 서비스가 실재하고 살아 있는가 하나뿐이다 (catalog/routes.ts 와 같은 규칙)
export async function 서비스번호(req: FastifyRequest, reply: FastifyReply): Promise<number | null> {
  const prefix = (req.query as { service?: string }).service ?? '';
  if (prefix === '') {
    await reply.code(400).send({ error: 'SERVICE_REQUIRED' });
    return null;
  }
  const 서비스 = await findService(prefix);
  if (서비스 === null) {
    await reply.code(403).send({ error: 'SERVICE_FORBIDDEN', detail: prefix });
    return null;
  }
  return 서비스.id;
}

/**
 * 본문에 실린 번호가 가리키는 행을 이 서비스 것으로 확인한다.
 *
 * **경로 검사가 안 닿는 자리다.** 문은 주소와 `?service=` 만 보고 본문은 안 읽는다.
 * 안 막으면 남의 서비스 요청을 가리키는 재실행·머지가 줄에 서고, 맥이 그 행의
 * 자료(기획서 파일·피그마)와 그 서비스의 피그마 토큰을 받아 간다 (SPEC §7).
 */
async function 원본확인(
  원본: unknown,
  서비스: number,
  reply: FastifyReply,
): Promise<요청 | null> {
  const id = typeof 원본 === 'number' && Number.isSafeInteger(원본) && 원본 > 0 ? 원본 : null;
  if (id === null) {
    await reply.code(400).send({ error: 'SOURCE_ID_REQUIRED' });
    return null;
  }
  const 행 = await 한건(id);
  if (행 === null) {
    await reply.code(404).send({ error: 'NOT_FOUND' });
    return null;
  }
  // 노트 고치기 줄(과 그 RERUN)은 에이전트만 이어 돌린다 — 그 프로젝트 안이면 400 BAD_KIND, 밖이면 남의 것과 같은 403 (도메인/BTS §7)
  if (행.projectId !== null && 행.projectId === (await 서비스프로젝트(서비스))?.projectId) {
    await reply.code(400).send({ error: 'BAD_KIND', detail: 행.kind });
    return null;
  }
  if (행.serviceId !== 서비스) {
    await reply.code(403).send({ error: 'SERVICE_FORBIDDEN', detail: String(id) });
    return null;
  }
  // PRD 초안 · 수정 AI 는 서버가 세우고 에이전트만 돌린다 — 사람이 다시 돌리면 같은 이슈로 카드 · PR 이 둘 선다 (도메인/BTS §7)
  if (행.kind === 'PRD_DRAFT' || 행.kind === 'BUGFIX') {
    await reply.code(400).send({ error: 'BAD_KIND', detail: 행.kind });
    return null;
  }
  return 행;
}


export default async function authoringRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Querystring: { service?: string }; Body: Record<string, unknown> }>(
    '/authoring/requests',
    async (req, reply) => {
      const 서비스 = await 서비스번호(req, reply);
      if (서비스 === null) return reply;

      const kind = req.body?.kind;
      // **이 통로로는 머지가 절대 안 들어온다.** 경로를 가른 것만으로는 안 닫힌다 —
      // 문은 주소를 보고 통과시키는데 라우트가 본문을 그대로 받으면 실행 등급이
      // 머지 행을 세우고 맥이 집어 저장소를 영구히 바꾼다 (SPEC §7)
      if (kind !== 'AUTHOR' && kind !== 'RERUN') {
        return reply.code(400).send({ error: 'KIND_NOT_ALLOWED', detail: String(kind) });
      }

      const params = req.body?.params;
      const 값 = typeof params === 'object' && params !== null ? (params as Record<string, unknown>) : {};
      // edits 는 케이스 고치기 통로만 싣는다 — 여기로 실으면 서버 검사(비밀값 · 비밀번호 · 겹침)를 건너뛴 고침이 줄에 선다
      if (Object.hasOwn(값, 'edits')) return reply.code(400).send({ error: 'BAD_EDIT', detail: 'params.edits' });
      // procDelete 도 같은 통로만 싣는다 — 여기로 실으면 카탈로그 검사 없이 지울 케이스가 줄에 선다
      if (Object.hasOwn(값, 'procDelete')) return reply.code(400).send({ error: 'BAD_EDIT', detail: 'params.procDelete' });
      // BTS 가 세우는 칸 — testFix 는 BTS 「테스트 수정」 맡기만 싣는다. 사람이 실으면 판정 없이 테스트 고침 요청이 서고 남의 이슈에 댓글이 간다 (도메인/BTS §7).
      // rollback* · redeployed 는 롤백 배포만 싣는다(rollbackKeys 는 집기가 미룬 롤백 판을 세운다) — 사람이 실으면 다음 배포가 그 작성을 거두고 PR 을 닫는다(bts/rollback.ts)
      // heldLater 는 이어 작성 통로가 반영된 실행의 「다음에 작성」 보류에서만 싣는다 — 사람이 실으면 영영 제거한 요구가 다시 작성된다 (§3.6 「★ 보류 케이스」)
      for (const 칸 of ['testFix', 'issueKey', 'repo', 'draft', 'rollbackDeploy', 'rollbackBuild', 'rollbackKeys', 'redeployed', 'heldLater']) {
        if (Object.hasOwn(값, 칸)) return reply.code(400).send({ error: 'BAD_EDIT', detail: `params.${칸}` });
      }
      // prdApply · screenRight 는 결정 진행(POST /api/authoring/decisions/run)만 싣는다 — 여기로 실으면 실행 검사 없이 반영 · 화면이 맞음 요청이 선다
      if (Object.hasOwn(값, 'prdApply') || Object.hasOwn(값, 'screenRight')) return reply.code(400).send({ error: 'BAD_PRD_APPLY' });
      // apiApply 는 「바뀐 API 만 다시 작성」 통로만 싣는다 — 맡길 케이스 목록을 서버가 채운다 (도메인/API §7)
      if (Object.hasOwn(값, 'apiApply')) return reply.code(400).send({ error: 'BAD_API_APPLY' });
      // decision 은 결정 진행(POST /api/authoring/decisions/run)만 싣는다 — 집기가 after 를 기다리고 버전 기록이 「테스트 작성에서 결정」으로 적는다 (§7 「결정 목록 통로」)
      if (Object.hasOwn(값, 'decision')) return reply.code(400).send({ error: 'BAD_DECISION' });
      // fun QA 는 새 작성(AUTHOR)만 연다 — 재실행 · 이어하기 행은 원본의 funQa 를 물려받는다 (params.ts `물려받을값`)
      if (kind === 'RERUN' && Object.hasOwn(값, 'funQa')) return reply.code(400).send({ error: 'BAD_FUNQA' });
      // maps · players 는 fun QA 가 고른 맵 · 인원이다 — fun QA 가 아닌 요청이 싣지 못하고, 다시 실행도 원본 것을 물려받는다
      // replayOf(실제 플레이만 하는 측정의 원래 측정) · play(false 면 실제 플레이를 안 한다)도 fun QA 만 싣는다
      if (!Object.hasOwn(값, 'funQa') && ['maps', 'players', 'replayOf', 'play'].some((칸) => Object.hasOwn(값, 칸))) return reply.code(400).send({ error: 'BAD_FUNQA' });
      // 작성에 쓸 디바이스는 새 작성만 고른다 — 재실행 · 이어하기 · 이어 작성은 원본 것을 물려받는다 (devices.ts)
      const 디바이스 = await 디바이스판정(값, kind === 'AUTHOR' && req.body?.continueFrom === undefined, 서비스);
      if (디바이스 !== null) return reply.code(400).send(디바이스);
      // 부른 사람은 요청에 안 싣는다. 로그인한 세션에서 채운다 — 실행이 triggeredBy 를 그렇게 한다
      const 누가 = req.user?.username ?? '';
      const 이름 = req.user?.displayName ?? '';

      // 남은 요구로 이어 작성 — 원본의 자료 · 대조 설정을 물려받는 새 작성 요청 (§3.6 「★ 원장」 「남은 요구로 이어 작성」)
      if (kind === 'AUTHOR' && req.body?.continueFrom !== undefined) {
        const 막힘 = 같이온칸(req.body);
        if (막힘 !== null) return reply.code(400).send({ error: 막힘 });
        const 원본 = await 원본확인(req.body.continueFrom, 서비스, reply);
        if (원본 === null) return reply;
        return 이어작성세우기(reply, { 서비스, 원본, 누가, 이름 });
      }

      // 기획서는 본문이 아니라 자료로 온다. 행은 DRAFT 로 서고 파일은 뒤따라 올린다 (SPEC §7 「자료」)
      if (kind === 'AUTHOR') {
        const 받은것 = req.body?.figma ?? [];
        if (!Array.isArray(받은것)) return reply.code(400).send({ error: 'BAD_FIGMA_URL' });
        if (받은것.length > 자료상한) return reply.code(400).send({ error: 'TOO_MANY_ASSETS' });
        // fun QA 는 기획서 없이 앞 작성이 남긴 게임 파일로 돈다 — 자료 · 대조 · 패드와 같이 못 온다. 시작 문턱은 GET /authoring/funqa 의 canStart 와 같은 함수다 (게임.md §3.10 결정 42)
        let 다시빌드: { buildNo: string | null; buildEnv: string | null } | null = null;
        if (Object.hasOwn(값, 'funQa')) {
          if (값.funQa !== true || 받은것.length > 0 || req.body?.compare === true || req.body?.gamePads !== undefined || Object.hasOwn(값, 'devices')) return reply.code(400).send({ error: 'BAD_FUNQA' });
          if (!(await 게임인가(서비스))) return reply.code(400).send({ error: 'NOT_GAME_SERVICE' });
          if (!(await 시작할수있나(서비스))) return reply.code(409).send({ error: 'FUNQA_NEEDS_FEATURE' });
          if (Object.hasOwn(값, 'replayOf')) {
            // 실제 플레이만 — 원래 측정에 작전이 저장된 맵 · 1P 만. 빌드는 원래 측정 것으로 적어 같은 빌드로 플레이한다(appScreen 펀QA빌드적기가 덮지 않는다)
            다시빌드 = await 다시플레이맞나(서비스, 값);
            if (다시빌드 === null) return reply.code(400).send({ error: 'BAD_FUNQA' });
          } else if ((Object.hasOwn(값, 'play') && 값.play !== false) || !선택맞나(값, await 선택지읽기(서비스))) return reply.code(400).send({ error: 'BAD_FUNQA' });
        }
        const 피그마: string[] = [];
        for (const 주소 of 받은것) {
          const 정규 = 피그마주소정규화(주소);
          if (정규 === null) return reply.code(400).send({ error: 'BAD_FIGMA_URL', detail: String(주소) });
          피그마.push(정규);
        }
        // 지원 패드는 PC 게임만 받는다 — 값은 DRAFT 를 세울 때 같은 묶음으로 애플리케이션에 남긴다 (도메인/작성 §7)
        const 패드 = await 패드판정(req.body?.gamePads, 서비스);
        if (패드.error !== undefined) return reply.code(400).send({ error: 패드.error });
        // API 애플리케이션은 판 하나와 대상 서버를 받고 역방향 칸을 안 받는다 (§7 「AUTHOR API 문서 버전」)
        const api = await API칸판정(req.body, 서비스);
        if ('error' in api) return reply.code(400).send({ error: api.error });
        // API 판 자료 한 행도 개수 상한에 센다
        if (api.api && 받은것.length + 1 > 자료상한) return reply.code(400).send({ error: 'TOO_MANY_ASSETS' });
        const 대조 = api.api ? ({ compare: false } as const) : await 역방향칸판정(req.body, 서비스);
        if ('error' in 대조) return reply.code(400).send({ error: 대조.error });
        // 반영 안 된 작성이 있으면 초안도 안 남긴다. 둘이 같이 열리는 것은 제출이 잠금 안에서 다시 막는다 (§3.6 「★ 결정 목록」 「서버 막기」)
        const 열린 = await 열린작성(서비스);
        if (열린.length > 0) return reply.code(409).send({ error: 'AUTHORING_OPEN', detail: 열린 });
        // 줄에 선 뒤 몇십 분 기다리다 실패하지 않게 여기서 연다 — 거절하면 DRAFT 도 안 남는다 (§7 「자료」 「미리 열어 보기」)
        const 막힘 = await 피그마막힘(서비스, 피그마);
        if (막힘 !== null) return reply.code(400).send({ error: 'FIGMA_DENIED', detail: 막힘 });
        const id = await 준비세우기({
          서비스,
          누가,
          이름,
          피그마,
          값,
          ...(패드.패드 === undefined ? {} : { 패드: 패드.패드 }),
          ...(대조.compare ? { 대조: { env: 대조.env, startUrl: 대조.startUrl } } : {}),
          ...(api.api ? { api: { env: api.env, 판id: api.판id, version: api.version } } : {}),
        });
        if (다시빌드?.buildNo != null && 다시빌드.buildEnv !== null) await 펀QA빌드미리적기(id, 다시빌드.buildNo, 다시빌드.buildEnv);
        return reply.code(201).send({ id });
      }

      // 본문으로 받는 역방향 칸은 작성 요청에만 — 재실행은 원본 것을 물려받는다(아래)
      if (['compare', 'env', 'startUrl'].some((칸) => req.body?.[칸] !== undefined)) {
        return reply.code(400).send({ error: 'BAD_ENV' });
      }
      const 받은것 = await 원본확인(req.body?.sourceId, 서비스, reply);
      if (받은것 === null) return reply;
      // 이어서 작성 — 받은 것은 멈춘 그 행이고, 그 행의 작업 폴더를 넘겨받는다 (§7 「이어하기」).
      // 멈춘 것이 이어받은 재실행이어도 된다. 자료와 대조 설정은 맨 처음 작성 요청 것이다
      const 이어서 = req.body?.resume === true;
      if (이어서 && !(await 이어받을수있나(받은것.id))) {
        return reply.code(409).send({ error: 'NOT_RESUMABLE' });
      }
      const 행 = 이어서 && 받은것.kind === 'RERUN' && 받은것.sourceId !== null ? await 한건(받은것.sourceId) : 받은것;
      // 재실행은 원본의 자료를 다시 읽는다. 원본이 재실행·머지면 자료가 없고, DRAFT 면 아직 다 안 올라왔다
      // 폐기한 원본도 다시 안 돌린다 — 목록에서 치운 것이 재실행으로 되살아난다 (§7 「중단 · 폐기 · 진척」).
      // 이어서 작성은 멈춘 행의 폐기를 위에서 봤다 — 폐기는 요청 통째라 맨 처음 요청만 폐기된 것은 2026-09-29 전 옛 행뿐이다
      // 원본이 케이스 고치기면 다시 적용이다 — 새 main 위에서 같은 edits 로 다시 고친다 (§3.6 「★ 케이스 고치기」)
      if (행 === null || !['AUTHOR', 'EDIT'].includes(행.kind) || 행.status === 'DRAFT' || (!이어서 && 행.discardedAt !== null)) {
        return reply.code(409).send({ error: 'BAD_SOURCE', detail: `${행?.kind} ${행?.status}` });
      }
      // 병합된 고치기를 다시 적용하면 그 사이 같은 케이스로 선 고치기와 둘 다 열려 EDIT_OPEN 을 비켜 간다
      if (행.kind === 'EDIT' && (await 한건(await 최신실행(행.id)))?.kind === 'MERGE') {
        return reply.code(409).send({ error: 'BAD_SOURCE', detail: 'MERGED' });
      }
      // 대조 원본이면 같은 대상 서버·시작 주소를 물려받는다 — 없으면 정방향으로 돌거나(대조) 읽을 입력이 없어 늘 실패한다(화면만).
      // 만든 뒤 계정이 빠졌을 수 있어 작성 요청과 같은 판정을 다시 한다 — 줄에서 한참 기다린 뒤 실패하지 않게 (2026-09-28 게이트 1)
      const 대조 = 행.compare
        ? await 역방향칸판정({ compare: true, env: 행.env, startUrl: 행.startUrl }, 서비스)
        : ({ compare: false } as const);
      if ('error' in 대조) return reply.code(400).send({ error: 대조.error });
      const api = await 재실행API(서비스, 행);
      if ('error' in api) return reply.code(400).send({ error: api.error });
      try {
        // 같은 뿌리에 도는 실행이 있으면 둘이 같은 브랜치를 서로 덮는다 — 확인과 넣기를 뿌리 잠금 안에서 (§7 「실행 기록」).
        // 다른 뿌리가 열려 있어도 안 세운다 — 그 뿌리 자신의 재실행 · 이어하기만 받는다 (§3.6 「★ 결정 목록」 「서버 막기」)
        const 세움 = await 뿌리잠그고(행.id, async (손) => {
          if (await 도는실행있나(행.id, 손)) return { error: 'RUN_ACTIVE' } as const;
          const 열린 = await 열린작성(서비스, 손, 행.id);
          if (열린.length > 0) return { error: 'AUTHORING_OPEN', detail: 열린 } as const;
          const id = await 줄세우기({
            서비스,
            kind,
            원본: 행.id,
            기획서: null,
            값: 물려받을값(행, 값),
            누가,
            이름,
            ...(대조.compare ? { 대조: { env: 대조.env, startUrl: 대조.startUrl } } : {}),
            ...(api.env === undefined ? {} : { apiEnv: api.env }),
            ...(이어서 ? { 이어받기: 받은것.id } : {}),
          }, 손);
          return { id };
        });
        if ('error' in 세움) return reply.code(409).send(세움);
        return reply.code(201).send({ id: 세움.id });
      } catch (e) {
        // 둘이 동시에 눌렀다 — 위 판정은 둘 다 통과하고 유일 색인이 뒤엣것을 막는다
        if (이어서 && (e as { constraint?: string }).constraint === 'authoring_request_resume_from_once') {
          return reply.code(409).send({ error: 'NOT_RESUMABLE' });
        }
        throw e;
      }
    },
  );

  app.get<{ Querystring: { service?: string; status?: string; discarded?: string; todo?: string; withNote?: string; page?: string } }>(
    '/authoring/requests',
    async (req, reply) => {
      const 서비스 = await 서비스번호(req, reply);
      if (서비스 === null) return reply;

      const 값 = req.query.status;
      const 상태들: 상태[] = ['DRAFT', 'PENDING', 'RUNNING', 'DONE', 'FAILED', 'STOPPED'];
      const 상태 = 상태들.find((s) => s === 값);
      if (값 !== undefined && 상태 === undefined) {
        return reply.code(400).send({ error: 'BAD_STATUS', detail: 값 });
      }

      return 한쪽({
        서비스,
        상태,
        폐기: req.query.discarded === '1',
        할일만: req.query.todo === '1',
        노트도: req.query.withNote === '1',
        쪽: Math.max(1, Number(req.query.page ?? 1) || 1),
      });
    },
  );

  app.get<{ Querystring: { service?: string }; Params: { id: string } }>(
    '/authoring/requests/:id',
    async (req, reply) => {
      const id = 번호(req.params.id);
      if (id === null) return reply.code(400).send({ error: 'BAD_ID' });

      const 행 = await 상세읽기(req, id);
      // 없는 번호는 404 다. 「없는 것」과 「남의 것」이 뭉개지면 안 된다 (SPEC §7).
      // 서비스 경계는 문이 이미 봤다 — 이 틀은 라우트표에서 「번호로 서비스를 찾는」 갈래다
      if (행 === null) return reply.code(404).send({ error: 'NOT_FOUND' });
      const 뿌리번호 = (await 뿌리(행.id)) ?? 행.id;
      // 노트 고치기 줄은 애플리케이션 칸(보류 · 겹침 · 셈 · 요약)이 없다 — 에이전트가 작업 폴더를 남길지 묻는 칸까지만
      const 서비스 = 행.serviceId;
      if (서비스 === null) return { ...행, assets: [], rootId: 뿌리번호, runs: await 실행들(뿌리번호), log: await 로그읽기(뿌리번호) };
      return {
        ...행,
        assets: await 자료목록(행.id),
        rootId: 뿌리번호,
        runs: await 실행들(뿌리번호),
        log: await 로그읽기(뿌리번호),
        ...(await 보류상세({ ...행, serviceId: 서비스 })),
        ...(await 겹침상세(행.id)),
        coverage: 행커버리지(행.result),
        cases: 행케이스(행.result),
        ...(await 이어작성상세(뿌리번호)),
        uncoveredOf: await 밖화면뿌리읽기(뿌리번호),
        // 상세 머리 제목 — 목록 줄과 같은 summary 다 (§7 「목록 줄 summary」)
        summary: (await 목록요약들(서비스, [뿌리번호])).get(뿌리번호)!,
        // 실제 플레이만 하는 측정은 시뮬레이션 시간이 없어 fun QA 예상과 다르다 — 실측이 없어 비운다
        expected: 다섯단계인가(행) && 원래측정(행.params) === null ? await 작성예상(서비스, 펀QA인가(행.params)) : null,
      };
    },
  );

  // 머지만 경로가 갈린다. 같은 경로에 kind 로 얹으면 등급이 **본문 값**에 따라 갈려야 하고
  // 그러려면 문이 본문을 읽어야 한다. 경로가 다르면 경로만 보고 가른다 (SPEC §7)
  app.post<{ Querystring: { service?: string }; Body: { sourceId?: unknown; env?: unknown } }>(
    '/authoring/merges',
    async (req, reply) => {
      const 서비스 = await 서비스번호(req, reply);
      if (서비스 === null) return reply;

      const 행 = await 원본확인(req.body?.sourceId, 서비스, reply);
      if (행 === null) return reply;
      // 판정은 모두 뿌리 잠금 안에서 — 밖에서 보면 판정과 머지 행 사이에 재실행 · 보류 PUT · DELETE 가 끼어든다
      const 뿌리번호 = (await 뿌리(행.id)) ?? 행.id;
      const 세움 = await 뿌리잠그고(뿌리번호, (손) =>
        머지세우기(손, 행, 서비스, req.body?.env, { username: req.user?.username ?? '', displayName: req.user?.displayName ?? '' }),
      );
      if ('error' in 세움) return reply.code(세움.code).send({ error: 세움.error, detail: 세움.detail });
      return reply.code(201).send({ id: 세움.id });
    },
  );

  await 중단통로(app);
  await 보류통로(app);
  await 겹침통로(app);
}
