// 시나리오 실행 통로 — 실행 요청 · 결과 조회 · 사진 (SPEC 도메인/시나리오 §7)
// 배정과 권한은 문(auth/gate.ts)이 이미 봤다. routes.ts 검사 파일이 300줄에 닿아 실행 통로만 뗐다

import { join } from 'node:path';

import type { DeviceInfo, ItemStatus, JsonSchema, Platform, ScenarioCleanup, ScenarioPart, StepResult } from '@platform/kit';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';

import { 증적목록 } from '../execution/queries.js';
import { 볼륨파일읽기 } from '../artifactFile.js';
import { 팜증적목록 } from '../execution/farmEvidence.js';
import { 시나리오화면, 장면을건넨다 } from '../execution/live.js';
import { artifactsDir, 시나리오실행인가 } from '../execution/routes.js';
import { 가린다, 긴것부터 } from '../execution/trial.js';
import { 항목실패를가른다 } from '../reporting/itemFailure.js';
import { 정수 } from '../routeParams.js';
import { 가린값들 } from '../web/mask.js';

import { type 박제부품, 단계앱 } from './mixed.js';
import { 케이스줄들, type 박제케이스 } from './procRun.js';
import { 시나리오분배 } from './runResult.js';
import { 실행만들기, 시나리오실행오류 } from './runStore.js';
import { type 부품기록, 부품비밀 } from './runTrace.js';

// 대상 서버 키. 주소는 요청이 싣지 않는다 — runStore 가 그 서비스의 service_env 에서 찾는다.
// 모바일 실행 위치는 케이스 실행 요청과 같다 — 기본은 서버 흉내 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
const 실행본문 = z.object({ env: z.string().min(1), mobileOn: z.enum(['server', 'vision']).default('server') });

const 오류응답: Record<시나리오실행오류['code'], [number, string]> = {
  NOT_FOUND: [404, 'SCENARIO_NOT_FOUND'],
  ARCHIVED: [409, 'SCENARIO_ARCHIVED'],
  SERVICE_INACTIVE: [400, 'INVALID_REQUEST'],
  ENV_NOT_FOUND: [400, 'ENV_NOT_FOUND'],
  NOT_RUNNABLE: [409, 'SCENARIO_NOT_RUNNABLE'],
  FARM_OFF: [409, 'FARM_OFF'],
  RUNNER_NO_PROCEDURE: [409, 'RUNNER_NO_PROCEDURE'],
};

const 잘못 = (reply: FastifyReply, detail: string) => reply.code(400).send({ error: 'INVALID_REQUEST', detail });

interface 부품행 {
  id: string;
  seq: number;
  kind: ScenarioPart['kind'];
  tc_id: string | null;
  tc_name: string | null;
  part: 박제부품;
  status: ItemStatus;
  duration_ms: number | null;
  skipped_steps: string[];
  mocks: string[];
  error: { message: string; stack?: string } | null;
  // case 부품만 찬다 — 표의 CHECK 가 막는다
  param_schema: JsonSchema | null;
  expected_schema: JsonSchema | null;
  precondition: string[];
  unconfirmed: string | null;
  bound: Record<string, unknown>;
  cleanup: Omit<ScenarioCleanup, 'fromSeq'>[];
  // 실패한 case 부품만 찬다 (도메인/시나리오 §7 「실패 기록」)
  trace: 부품기록 | null;
  // 프로시저 단계만 찬다 — 돈 프로시저와 그 케이스의 박제 · 결과 (결정 17)
  proc_id: string | null;
  proc_name: string | null;
  cases: 박제케이스[] | null;
  finished_at: Date | null;
}

interface 절차행 {
  part_id: string;
  seq: number;
  title: string;
  status: ItemStatus;
  skipped: boolean;
  duration_ms: number | null;
  assertions: StepResult['assertions'];
  line: number | null;
  screenshot_path: string | null;
  http_trace: StepResult['httpTrace'] | null;
  error: StepResult['error'] | null;
  shape_checks: StepResult['shapeChecks'] | null;
  tc_id: string | null;
}

// execution/queries.ts 의 toStep 과 같은 모양이다. 건너뜀 칸이 하나 더 있다
function 절차로(row: 절차행): StepResult {
  return {
    seq: row.seq,
    title: row.title,
    status: row.status,
    durationMs: row.duration_ms ?? 0,
    assertions: row.assertions,
    ...(row.line === null ? {} : { line: row.line }),
    ...(row.screenshot_path === null ? {} : { screenshotPath: row.screenshot_path }),
    ...(row.http_trace === null ? {} : { httpTrace: row.http_trace }),
    ...(row.error === null ? {} : { error: row.error }),
    ...(row.shape_checks === null ? {} : { shapeChecks: row.shape_checks }),
    ...(row.skipped ? { skipped: true as const } : {}),
    ...(row.tc_id === null ? {} : { tcId: row.tc_id }),
  };
}

async function db() {
  const { pool } = await import('../db/index.js');
  return pool;
}

// kind 가 UI · FN 인 번호는 없는 것으로 본다 (§7). E2E 증적(reporting/collectScenario.ts)도 이 값을 그대로 그린다 —
// 가린 글자가 화면과 서류에서 갈리지 않게 한 자리에서 읽는다
export async function 시나리오결과(runId: number) {
  const pool = await db();
  const 머리 = await pool.query<{
    scenario_id: string;
    scenario_version: number;
    status: string;
    prefix: string;
    platform: Platform;
    title: string;
    env: string;
    base_url: string;
    triggered_by: string;
    triggered_by_name: string | null;
    started_at: Date;
    finished_at: Date | null;
    device: DeviceInfo | null;
    prep_note: string | null;
  }>(
    `SELECT r.scenario_id, r.scenario_version, r.status, v.platform, s.prefix,
            r.title, r.env, r.base_url, r.triggered_by, r.triggered_by_name, r.started_at, r.finished_at, r.device, r.prep_note
       FROM test_run r
       JOIN service s ON s.id = r.service_id
       JOIN scenario_version v ON v.scenario_id = r.scenario_id AND v.version = r.scenario_version
      WHERE r.run_id = $1 AND r.kind = 'SCENARIO'`,
    [runId],
  );
  const 행 = 머리.rows[0];
  if (행 === undefined) return null;
  const 화면 = 시나리오화면.본다(runId);

  const 부품 = await pool.query<부품행>(
    `SELECT id, seq, kind, tc_id, tc_name, part, status, duration_ms, skipped_steps, mocks, error,
            param_schema, expected_schema, precondition, unconfirmed, bound, cleanup, trace, proc_id, proc_name, cases, finished_at
       FROM scenario_run_part WHERE run_id = $1 ORDER BY seq`,
    [runId],
  );
  const 절차 = await pool.query<절차행>(
    `SELECT s.part_id, s.seq, s.title, s.status, s.skipped, s.duration_ms, s.assertions, s.line, s.screenshot_path,
            s.http_trace, s.error, s.shape_checks, s.tc_id
       FROM scenario_run_step s JOIN scenario_run_part p ON p.id = s.part_id
      WHERE p.run_id = $1 ORDER BY s.seq`,
    [runId],
  );

  // 키로 가린 칸 밖에도 같은 값이 실린다 — 절차 기록의 요청 본문 · 오류 문장 · 뒷정리 주소 · 실패 기록. 시험 실행(scenario/trial.ts)과 같은 규칙으로 모아 글자째 가린다
  const 비밀 = 부품비밀(부품.rows);

  const 본것 = {
    scenarioId: Number(행.scenario_id),
    version: 행.scenario_version,
    status: 행.status,
    platform: 행.platform,
    parts: 부품.rows.map((p) => {
      const 부품절차 = 절차.rows.filter((s) => s.part_id === p.id).map(절차로);
      return {
      seq: p.seq,
      kind: p.kind,
      tcId: p.tc_id,
      tcName: p.tc_name,
      // 부품 행에는 사람이 본 적 없는 저장 비밀번호가 채워져 있다. 화면만 가리면 개발자 도구로 원문이 보인다 (실행 §8.2)
      part:
        p.part.kind === 'case'
          ? { ...p.part, params: 가린값들(p.part.params, p.param_schema), expected: 가린값들(p.part.expected, p.expected_schema) }
          : p.part,
      status: p.status,
      durationMs: p.duration_ms,
      skippedSteps: p.skipped_steps,
      mocks: p.mocks,
      paramSchema: p.param_schema,
      expectedSchema: p.expected_schema,
      precondition: p.precondition,
      unconfirmed: p.unconfirmed,
      bound: 가린값들(p.bound, p.param_schema),
      cleanup: p.cleanup,
      steps: 부품절차,
      error: p.error,
      trace: p.trace,
      // 프로시저 단계만 — 옛 꼴 케이스 · 다른 부품에는 이 칸이 없다. 값 · 명세는 안 싣는다
      ...(p.proc_id !== null && { procId: p.proc_id, procName: p.proc_name ?? p.proc_id, cases: 케이스줄들(p.cases ?? []) }),
      failure: 항목실패를가른다(
        {
          status: p.status,
          finished: p.finished_at !== null,
          error: p.error,
          steps: 부품절차,
        },
        (글) => 가린다(글, 긴것부터(비밀)) as string,
      ),
      };
    }),
  };
  // 머리 칸은 비밀이 아니다. 글자째 가리기에 넣으면 숫자 비밀(2026)이 시각 · 주소의 글자까지 지운다
  const 가린것 = 가린다(본것, 긴것부터(비밀)) as typeof 본것;
  return {
    ...가린것,
    // 애플리케이션 이름표와 돈 주소는 글자째 가리기에서 뺀다 — 머리 칸과 같은 까닭이다 (§3.7 결정 13)
    parts: 가린것.parts.map((p, i) => ({ ...p, ...단계앱(부품.rows[i]!.part, 행.prefix, 행.base_url) })),
    title: 행.title,
    env: 행.env,
    baseUrl: 행.base_url,
    triggeredBy: 행.triggered_by,
    triggeredByName: 행.triggered_by_name,
    startedAt: 행.started_at.toISOString(),
    finishedAt: 행.finished_at?.toISOString() ?? null,
    // 준비 실패 까닭 — 서버가 가린 뒤 300자로 넣은 값이라 글자째 가리기에 안 넣는다 (도메인/실행 §3.2 「실행 전 준비」)
    prepNote: 행.prep_note,
    // 앱 · 게임 단계가 있는 시나리오만 찬다 — 폰 연결이 하나라 시나리오에 한 벌이다 (§3.7 결정 16)
    device: 행.device,
    // 러너 볼륨을 훑는 일이라 폰을 쓴 시나리오와 끝난 시나리오만 본다 — 웹 시나리오도 Fail 이면 탭 영상이 남는다. 도는 동안의 결과 조회마다 러너를 두드리지 않게
    // (테스트 실행기 §5.2 "데스크톱 웹 · 에뮬레이션 모바일 웹 실패 영상")
    farm: 행.platform === 'android' || 행.device !== null || 행.finished_at !== null ? await 팜증적목록(runId, 'scenario') : [],
    // 케이스 결과 응답(GET /api/runs/:runId)과 같은 모양이다 — 화면이 증적 칸 하나로 둘 다 그린다 (§7)
    evidence: await 증적목록(runId),
    // 도는 동안의 화면 — 진행 창 항목(GET /api/runs/:runId/progress)의 live · vision 과 같은 뜻이다. 끝났거나 admin 이 다시 떴으면 false (도메인/실행 §3.2)
    live: 화면?.열쇠 !== undefined,
    ...(화면?.vision !== undefined && { vision: { url: 화면.vision, ...(화면.폰이름 !== undefined && { name: 화면.폰이름 }) } }),
  };
}

export default async function scenarioRunRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { id: string } }>('/scenarios/:id/runs', async (req, reply) => {
    const id = 정수(req.params.id);
    if (id === null) return 잘못(reply, req.params.id);
    const parsed = 실행본문.safeParse(req.body);
    if (!parsed.success) return 잘못(reply, parsed.error.message);

    // 문 없이 라우트만 띄우는 검사에서만 사람이 빈다 (scenario/routes.ts 의 누가 와 같다)
    const 사람 = { username: req.user?.username ?? '알 수 없음', displayName: req.user?.displayName ?? '알 수 없음' };
    try {
      const { runId, 요청, 폰 } = await 실행만들기(id, parsed.data.env, 사람, parsed.data.mobileOn);
      // 기다리지 않는다. 시나리오 하나가 수십 분이면 응답이 그동안 열려 있게 된다 (§7)
      void 시나리오분배(runId, 요청, 폰).catch((err: unknown) => {
        app.log.error(`[scenario] 실행 ${runId} 분배가 깨졌다: ${err instanceof Error ? err.message : String(err)}`);
      });
      return reply.code(201).send({ runId });
    } catch (err) {
      if (!(err instanceof 시나리오실행오류)) throw err;
      const [code, error] = 오류응답[err.code];
      return reply.code(code).send({ error, detail: err.message });
    }
  });

  app.get<{ Params: { runId: string } }>('/runs/:runId/scenario', async (req, reply) => {
    const runId = 정수(req.params.runId);
    if (runId === null) return 잘못(reply, req.params.runId);
    const 본것 = await 시나리오결과(runId);
    if (본것 === null) return reply.code(404).send({ error: 'RUN_NOT_FOUND', detail: req.params.runId });
    return 본것;
  });

  // 도는 E2E 정식 실행의 마지막 장면 한 장. 권한은 항목 장면과 같은 (실행, read) 다 — 열쇠는 이 runId 로 연 것뿐이라 남의 실행 장면이 나갈 길이 없다 (도메인/실행 §3.2)
  app.get<{ Params: { runId: string } }>('/runs/:runId/scenario/live', async (req, reply) => {
    const runId = 정수(req.params.runId);
    if (runId === null) return 잘못(reply, req.params.runId);
    const 열쇠 = 시나리오화면.본다(runId)?.열쇠;
    if (열쇠 === undefined) return reply.code(404).send({ error: 'LIVE_NOT_FOUND', detail: String(runId) });
    return 장면을건넨다(reply, 열쇠);
  });

  // :seq 는 절차 순번이다 — 시나리오 전체에서 이어지고 부품 순번이 아니다 (§7)
  app.get<{ Params: { runId: string; seq: string } }>('/runs/:runId/scenario/screenshots/:seq', async (req, reply) => {
    // 경로를 정수로만 조립한다. 볼륨 밖으로 올라가는 경로가 애초에 만들어지지 않는다
    const runId = 정수(req.params.runId);
    const seq = 정수(req.params.seq);
    if (runId === null || seq === null) return 잘못(reply, req.url);
    // 케이스 실행 폴더에 scenario 가 있을 리 없지만, 통로가 약속한 것은 시나리오 실행의 사진뿐이다
    if (!(await 시나리오실행인가(runId))) return reply.code(404).send({ error: 'SCREENSHOT_NOT_FOUND', detail: req.url });

    let png: Buffer;
    try {
      png = await 볼륨파일읽기(join(artifactsDir(), 'runs', String(runId), 'scenario', `${seq}.png`));
    } catch {
      // 내보낼 것을 손에 쥔 뒤에 형식을 정한다. 먼저 image/png 로 박으면 404 본문을 png 로 쓰려다 500 이 난다
      return reply.code(404).send({ error: 'SCREENSHOT_NOT_FOUND', detail: req.url });
    }
    return reply.type('image/png').send(png);
  });
}
