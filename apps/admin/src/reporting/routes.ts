// 리포팅 컨텍스트의 HTTP 라우트 (SPEC §7 Reporting)
// 규약: default export 한 Fastify 플러그인을 app.ts가 /api 접두사로 등록한다


import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { 볼륨파일읽기 } from '../artifactFile.js';
import { 칸되는서비스, type 기능 } from '../auth/permissions.js';
import { 부른이로 } from '../authoring/decisionRoutes.js';
import { 세는항목인가, type 결정항목 } from '../authoring/decisionItems.js';
import { 결정재료읽기 } from '../authoring/decisions.js';
import { AI품질읽기 } from '../bts/quality.js';
import { 정수 } from '../routeParams.js';
import { 대시보드, 대시보드실행중, 좁힌다, 틀린시간대 } from './dashboardResults.js';
import { 펀QA요약읽기, 프로젝트요약읽기 } from './dashboardProjectRead.js';
import { 허용날수 } from './dashboardShape.js';
import { 실패카드 } from './failures.js';
import { generate, 형식표 } from './generate.js';
import { compareWithPrevious } from './insights.js';
import { 통과알림모으기 } from './passNotices.js';
import { EvidenceBusyError, claim, findDocument, recoverPending } from './store.js';
import { 종류조건 } from '../execution/runKind.js';

const 증적본문 = z.object({
  // 형식은 셋뿐이다. 그 밖의 값은 400 — 만들 수 없는 형식으로 PENDING 행을 남기지 않는다 (SPEC §7)
  format: z.enum(['PDF', 'XLSX', 'HTML']),
});

// 모르는 디바이스로 거르면 빈 쪽이 나와 「실패 없음」으로 읽힌다. 400 으로 돌려보낸다 (도메인/리포팅 §7)
const 카드디바이스 = z.enum(['desktop', 'mobile', 'android']).optional();

// DATABASE_URL이 없으면 db/index.ts가 import 시점에 던진다. 풀은 실제로 쓸 때 가져온다 (store.ts와 같은 방식)
// 있는지와 어떤 상태인지를 한 번에 묻는다. 둘로 나누면 같은 행을 두 번 왕복한다.
// 한 건 실행은 상태 대신 'SINGLE' 이다 — 실행으로 서지 않아 결과 화면 · 증적이 없는 기록이다 (도메인/실행 §7 `GET /api/runs/:runId`)
async function 실행상태(runId: number, 시나리오도 = false): Promise<string | null> {
  const { pool } = await import('../db/index.js');
  // 시나리오 실행은 run_item 이 없어 케이스 모양이 비어 나온다. 번호가 맞아도 없는 실행으로 본다 (도메인/시나리오 §3.7 결정 10).
  // 증적 만들기만 예외다 — 시나리오 실행이면 E2E 증적을 만든다 (도메인/리포팅 §8.4 「E2E 시나리오 증적」)
  const rows = await pool.query<{ status: string }>(
    `SELECT CASE WHEN origin = 'SINGLE' THEN 'SINGLE' ELSE status END AS status FROM test_run WHERE run_id = $1 AND (${종류조건('case', '')}${시나리오도 ? ` OR kind = 'SCENARIO'` : ''})`,
    [runId],
  );
  return rows.rows[0]?.status ?? null;
}

// 칸 판정은 last-by-case 와 같은 칸되는서비스 하나로 한다. 그것이 접두사를 주므로 대시보드 질의가 거르는 번호로 바꾼다
// 프로젝트를 주면 그 프로젝트의 앱만 남긴다 — 남의 프로젝트 번호면 빈 목록이라 권한 밖이 새지 않는다
function 읽기되는서비스번호(req: FastifyRequest, 어느기능: 기능, 프로젝트?: number): number[] {
  const 배정 = (req.user?.services ?? []).filter((s) => 프로젝트 === undefined || s.projectId === 프로젝트);
  const 되는곳 = new Set(칸되는서비스(배정, 어느기능, 'read'));
  return 배정.filter((s) => 되는곳.has(s.prefix)).map((s) => s.id);
}

// 결정 목록 통로와 같은 함수 · 같은 사람으로 센다 — 고를 수 있는 항목이 사람마다 달라서다 (§8.12 「검토할 것」).
// 상세(확인 문장 · 실패 이유)는 수에 안 쓰여 읽지 않는다
// 한 애플리케이션을 세다 실패하면 그 애플리케이션만 빼고 서버 기록에 남긴다 — 대시보드 전체가 500 으로 멈추지 않게.
// ponytail: 애플리케이션마다 결정 목록을 통째로 짓는다 — 애플리케이션이 많아 대시보드가 느려지면 수만 세는 질의를 따로 둔다
/** 결정 필요 앞 줄 — 대시보드 「결정 필요」 목록에 앞에서부터 이만큼만 싣는다 */
export const 결정줄수 = 5;

type 결정줄 = { serviceId: number; kind: string; text: string | null };

// 결정 목록 항목 하나를 한 줄로 — 글이 있는 종류(확인 필요 · 실패)만 글을 싣고 나머지는 화면이 종류 이름으로 적는다
function 한줄(serviceId: number, x: 결정항목): 결정줄 {
  if (x.kind === 'CHECK') return { serviceId, kind: x.kind, text: x.text };
  if (x.kind === 'FAIL' || x.kind === 'DIFF') return { serviceId, kind: x.kind, text: x.reqs[0]?.text ?? x.tcId };
  return { serviceId, kind: x.kind, text: null };
}

async function 결정수들(req: FastifyRequest, 작성서비스: number[], 서비스?: number): Promise<{ counts: { serviceId: number; count: number }[]; lines: 결정줄[] }> {
  const 배정 = (req.user?.services ?? []).filter((s) => 작성서비스.includes(s.id) && (서비스 === undefined || s.id === 서비스));
  const 수들 = await Promise.all(
    배정.map(async (s) => {
      try {
        const 누구 = 부른이로(req, s.prefix);
        const 목록 = (await 결정재료읽기(s.id, 누구, false)).목록;
        return { serviceId: s.id, count: 목록.count, lines: 목록.items.filter((x) => 세는항목인가(x, 누구.작성쓰기)).slice(0, 결정줄수).map((x) => 한줄(s.id, x)) };
      } catch (err) {
        req.log.error({ err, serviceId: s.id }, '[dashboard] counting decisions failed; leaving this application out of 결정 필요');
        return null;
      }
    }),
  );
  const 된것 = 수들.filter((x) => x !== null);
  return { counts: 된것.map(({ serviceId, count }) => ({ serviceId, count })), lines: 된것.flatMap((x) => x.lines).slice(0, 결정줄수) };
}

export default async function reportingRoutes(app: FastifyInstance): Promise<void> {
  // 재기동으로 만들던 작업이 사라지면 PENDING 행이 남아 부분 유일 인덱스가 그 형식을 영영 붙잡는다.
  // 뜨는 김에 한 번 닫는다. 실패해도 admin 은 떠야 하므로 사유만 남긴다 (SPEC §8.4)
  void recoverPending()
    .then((n) => {
      if (n > 0) app.log.warn(`[reporting] 재기동 전에 만들던 증적 ${String(n)}건을 실패로 닫았다`);
    })
    .catch((err: unknown) => {
      app.log.error(`[reporting] 재기동 복구가 깨졌다: ${err instanceof Error ? err.message : String(err)}`);
    });

  app.post<{ Params: { runId: string } }>('/runs/:runId/evidence', async (req, reply) => {
    const parsed = 증적본문.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'INVALID_REQUEST', detail: parsed.error.message });
    }

    const runId = 정수(req.params.runId);
    if (runId === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: req.params.runId });
    // claim 앞에서 막는다. 없는 실행을 그냥 넘기면 외래키 위반이 500으로 새어 나간다
    const 상태 = await 실행상태(runId, true);
    if (상태 === null) {
      return reply.code(404).send({ error: 'RUN_NOT_FOUND', detail: req.params.runId });
    }
    if (상태 === 'SINGLE') return reply.code(404).send({ error: 'SINGLE_RUN', detail: req.params.runId });
    // 도는 중에 뽑으면 아직 안 끝난 항목이 빠진 문서가 나온다 — 증적 재현 불변식이 깨진다 (SPEC §3.3 · §7).
    // 화면도 같은 값으로 버튼을 잠그지만(web/runState.ts) 번들이 달라 그 코드를 가져다 쓸 수 없다.
    // 정본은 SPEC §7 이고 양쪽이 그것을 따로 따른다 — 판정 값이 'RUNNING' 하나뿐이라 공유 자리를 만들지 않았다.
    // 상태값이 셋 이상으로 늘면 그때 다시 본다.
    // 중단된 실행(ABORTED)은 막지 않는다. 막는 것은 아직 안 끝난 것뿐이다 (SPEC §8.4)
    if (상태 === 'RUNNING') {
      return reply.code(409).send({ error: 'RUN_NOT_FINISHED', detail: 상태 });
    }

    try {
      const 문서 = await claim(runId, parsed.data.format);

      // 기다리지 않는다. 문서 한 부가 분 단위로 걸리면 응답이 그동안 열려 있게 된다 (SPEC §7).
      // generate()는 던지지 않고 스스로 FAILED로 닫으므로 여기에 잡을 것이 없다
      void generate(문서.id, runId, 문서.format);

      // runId는 싣지 않는다. GET /api/runs/:runId의 evidence와 같은 여섯 칸이어야
      // 화면이 두 응답을 한 모양으로 다룬다 (SPEC §7 · execution/queries.ts EvidenceSummary)
      return {
        id: 문서.id,
        format: 문서.format,
        status: 문서.status,
        filePath: 문서.filePath,
        error: 문서.error,
        generatedAt: 문서.generatedAt,
      };
    } catch (err) {
      // 같은 실행·같은 형식의 PENDING을 막는 것은 DB의 부분 유일 인덱스다 (SPEC §6)
      if (err instanceof EvidenceBusyError) {
        return reply.code(409).send({ error: 'EVIDENCE_BUSY', detail: err.message });
      }
      throw err;
    }
  });

  // 직전 실행과 비교해 무엇이 달라졌는지 (SPEC §7). **GET /api/runs/:runId 와 별개의 조회다** —
  // 상세 응답에 칸을 더하면 그 응답을 읽는 화면·증적이 전부 같이 흔들린다
  app.get<{ Params: { runId: string } }>('/runs/:runId/insights', async (req, reply) => {
    const runId = 정수(req.params.runId);
    if (runId === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: req.params.runId });
    // compareWithPrevious 는 없는 실행에 던진다. 여기서 막아야 500 이 아니라 404 가 나간다
    const 상태 = await 실행상태(runId);
    if (상태 === null) return reply.code(404).send({ error: 'RUN_NOT_FOUND', detail: req.params.runId });
    if (상태 === 'SINGLE') return reply.code(404).send({ error: 'SINGLE_RUN', detail: req.params.runId });
    // 통과 · 알림은 결과 요약 띠만 읽는다 — compareWithPrevious 에 넣으면 실패 카드 쪽마다 헛되이 돈다
    const [견줌, 알림] = await Promise.all([compareWithPrevious(runId), 통과알림모으기(runId)]);
    return { ...견줌, ...알림 };
  });

  // 실행 결과 화면의 실패 카드 재료 (도메인/리포팅 §7). insights 처럼 상세 응답과 따로 둔다
  app.get<{ Params: { runId: string }; Querystring: { page?: unknown; platform?: unknown; autoFix?: unknown; tc?: unknown } }>(
    '/runs/:runId/failures',
    async (req, reply) => {
      const runId = 정수(req.params.runId);
      if (runId === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: req.params.runId });
      // 같은 이름을 두 번 붙이면 배열로 온다. 글자 하나가 아니면 쪽 번호로 읽지 않는다
      const page = typeof req.query.page === 'string' ? 정수(req.query.page) : null;
      if (page === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(req.query.page ?? '') });
      const platform = 카드디바이스.safeParse(req.query.platform);
      if (!platform.success) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(req.query.platform) });
      // 케이스 번호 하나 — 같은 이름을 두 번 붙였거나 빈 값이면 거르는 조건으로 읽지 않고 돌려보낸다
      const tc = req.query.tc;
      if (tc !== undefined && (typeof tc !== 'string' || tc === '')) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(tc) });

      // 실패카드 는 compareWithPrevious 를 거쳐 없는 실행 · 시나리오 실행에 던진다. 여기서 막아야 500 이 아니라 404 다
      const 상태 = await 실행상태(runId);
      if (상태 === null) return reply.code(404).send({ error: 'RUN_NOT_FOUND', detail: req.params.runId });
      if (상태 === 'SINGLE') return reply.code(404).send({ error: 'SINGLE_RUN', detail: req.params.runId });
      // 도는 중이면 실패가 아직 다 안 모였다 — 카드 재료는 끝나야 사실이 된다
      if (상태 === 'RUNNING') return reply.code(409).send({ error: 'RUN_NOT_FINISHED', detail: 상태 });
      // 1 이 아닌 값은 조용히 버린다 — 카탈로그 ?autoFix 와 같다 (도메인/BTS §7)
      return 실패카드(runId, page, platform.data, req.query.autoFix === '1', tc);
    },
  );

  // 서비스에 안 매인다. 문은 「배정 중 하나라도 실행 read」만 보므로 경계는 여기서 넘기는 번호 목록이 건다 (도메인/리포팅 §7 · 인증 §7)
  app.get<{ Querystring: { tz?: unknown; only?: unknown; service?: unknown; days?: unknown; project?: unknown } }>('/dashboard', async (req, reply) => {
    const { tz, only, service, days, project } = req.query;
    // 같은 이름을 두 번 붙이면 배열로 온다. 글자 하나가 아니면 시간대로 읽지 않는다
    if (typeof tz !== 'string' || tz === '') {
      return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(tz ?? '') });
    }
    // service 는 서비스 번호(service.id), days 는 7 · 14 · 30 이다. 안 보내면 볼 수 있는 서비스 전체 · 14일
    const 서비스 = service === undefined ? undefined : typeof service === 'string' ? 정수(service) : null;
    if (서비스 === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(service) });
    const 날수 = days === undefined ? undefined : typeof days === 'string' ? 정수(days) : null;
    if (날수 === null || (날수 !== undefined && !허용날수.includes(날수))) {
      return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(days) });
    }
    // project 는 헤더에서 고른 프로젝트 번호다. 안 보내면 프로젝트를 안 가린다
    const 프로젝트 = project === undefined ? undefined : typeof project === 'string' ? 정수(project) : null;
    if (프로젝트 === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: String(project) });
    const 실행서비스 = 읽기되는서비스번호(req, 'runs', 프로젝트);
    try {
      if (only === 'running') return await 대시보드실행중(tz, 실행서비스, 서비스);
      const 작성서비스 = 읽기되는서비스번호(req, 'authoring', 프로젝트);
      // 프로젝트 요약은 고른 애플리케이션으로 좁히지 않는다 — 대시보드가 프로젝트 요약이다 (§8.12 「프로젝트 요약」)
      const 요약서비스 = (req.user?.services ?? [])
        .filter((s) => 실행서비스.includes(s.id))
        .map((s) => ({ id: s.id, prefix: s.prefix, name: s.name, kind: s.kind }));
      // fun QA 칸은 작성 read 인 게임 애플리케이션만 — fun QA 화면 통로와 같은 권한이다 (§8.12 「fun QA」)
      const 펀QA서비스 = (req.user?.services ?? [])
        .filter((s) => 작성서비스.includes(s.id) && s.kind === 'GAME')
        .map((s) => ({ id: s.id, prefix: s.prefix, name: s.name, kind: s.kind }));
      const [결과, 결정, aiQuality, project, funQa] = await Promise.all([
        대시보드(tz, 실행서비스, 작성서비스, { 서비스, 날수 }),
        결정수들(req, 작성서비스, 서비스),
        // 결정 필요 수처럼 깨져도 대시보드 전체를 500 으로 멈추지 않는다 — 줄만 안 보이고 서버 기록에 남는다
        AI품질읽기(좁힌다(작성서비스, 서비스)).catch((err: unknown) => {
          req.log.error({ err }, '[dashboard] counting AI quality failed; leaving the AI quality line out');
          return null;
        }),
        프로젝트요약읽기(요약서비스, 작성서비스),
        펀QA요약읽기(펀QA서비스),
      ]);
      // 결정 줄은 프로젝트 요약이라 service 로 좁히지 않는다 — 옛 주소가 service 를 실어 와도 다른 애플리케이션 줄이 사라지지 않게
      const 프로젝트결정 = 서비스 === undefined ? 결정 : await 결정수들(req, 작성서비스);
      return { ...결과, decisions: 결정.counts, aiQuality, project: { ...project, decisionItems: 프로젝트결정.lines, funQa } };
    } catch (err) {
      if (err instanceof 틀린시간대) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: err.받은값 });
      throw err;
    }
  });

  // 영구 주소다. 메신저나 컴플라이언스 도구에 붙여 둔 링크가 썩지 않아야 한다 (SPEC §7)
  app.get<{ Params: { id: string } }>('/evidence/:id', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return reply.code(400).send({ error: 'INVALID_REQUEST', detail: req.params.id });

    const 문서 = await findDocument(id);
    if (문서 === null) return reply.code(404).send({ error: 'EVIDENCE_NOT_FOUND', detail: req.params.id });
    // PENDING·FAILED는 아직 파일이 없다. 404로 답하면 「없는 문서」와 「아직 안 된 문서」가 뭉개진다
    if (문서.status !== 'READY' || 문서.filePath === null) {
      return reply.code(409).send({ error: 'EVIDENCE_NOT_READY', detail: 문서.status });
    }

    let 파일: Buffer;
    try {
      // 러너도 이 볼륨에 쓴다 — 바로가기를 따라가면 admin 의 아무 파일이나 증적으로 나간다 (리뷰 M4)
      파일 = await 볼륨파일읽기(문서.filePath);
    } catch {
      // 내보낼 것을 손에 쥔 뒤에 형식을 정한다. 먼저 type()을 박으면 404 본문을 그 형식으로 쓰려다 500이 난다
      return reply.code(404).send({ error: 'EVIDENCE_FILE_NOT_FOUND', detail: req.params.id });
    }
    // 이름에는 실행 번호와 형식만 넣는다. 케이스명·실행 제목·실행자는 넣지 않는다 —
    // 비밀값 칸을 ********로 가려 놓고(SPEC §4.1) 같은 값을 파일 이름으로 흘리면 그 가림이 무의미해진다.
    // 그래서 남는 글자가 ASCII뿐이고 헤더가 깨질 일이 없다. 한글이나 공백을 넣고 싶어지면
    // 그때는 이름을 바꾸기 전에 RFC 5987 인코딩부터 붙여야 한다.
    // attachment가 아닌 이유는 PDF·HTML이 새 창에서 열려야 하기 때문이다 (SPEC §8.4).
    // 엑셀은 브라우저가 못 여는 형식이라 inline이어도 이 이름 그대로 내려받아진다.
    //
    // **HTML 은 새 창에서 열리는 것이 곧 실행되는 것이다.** admin 과 같은 출처라 세션 쿠키가 붙는다.
    // 운영(commander.)은 Caddy 가 `script-src 'self'` CSP 를 붙여 문서 안 인라인 스크립트가 안 돈다(2026-11-03 S26 — Auth_platform 의
    // infra/edge/Caddyfile 이 붙이고 /grafana/* 는 빼며, 앱이 CSP 를 보내면 앱 값). 맥 · 로컬 설치에는 Caddy 가 없어 CSP 도 없다. 그래서 어느 설치에서나 서는 근거는 여전히 htmlItem.ts 의 안전() 이
    // 문서에 실리는 사람 글(실행 제목·케이스명·검증 문장·미실행 사유)을 **하나도 빠짐없이** 가리는 것 하나다.
    // 그 한 곳이라도 빠지는 날 이 줄이 관리 화면 권한으로 가는 길이 된다.
    // **2026-09-20 에 그 맞바꿈을 알고 inline 을 유지하기로 정했다** — 한 번 클릭으로 보는 편의를 택했다.
    // 뒤집을 조건은 「안전() 을 안 거치는 값이 문서에 실리는 것」 하나다. 그때는 HTML 만 attachment 로 내린다
    const 이름 = `evidence-run-${String(문서.runId)}.${형식표[문서.format].ext}`;
    return reply.type(형식표[문서.format].mime).header('content-disposition', `inline; filename="${이름}"`).send(파일);
  });
}
