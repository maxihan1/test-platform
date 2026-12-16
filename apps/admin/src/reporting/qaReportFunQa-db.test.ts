// fun QA 를 빌드 QA 리포트 · 프로젝트 리포트 · 대시보드에 넣기 — 묶음 · 결과 요약 줄 · 구획 · 기간 셈 (DB 접속이 있을 때만 돈다)
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 펀QA요약읽기 } from './dashboardProjectRead.js';
import { 프로젝트숫자 } from './qaProjectReportCollect.js';
import { QA리포트를다시만든다 } from './qaReport.js';
import { 문서재료읽기, 리포트읽기 } from './qaReportDoc.js';
import { renderQaReportHtml } from './qaReportHtml.js';
import type { 첫장 } from './qaReportSummary.js';

const 연결 = process.env.DATABASE_URL;

const 리포트글 = (덮을: Record<string, unknown> = {}) => ({
  summary: '첫 맵은 보스에서 졌어요',
  caveat: 'AI 가 플레이한 기준이에요',
  build: 'AI 가 적은 빌드 999',
  stages: [
    { key: 's1', name: '첫 맵', plays: 12, cleared: 0, line: '보스 웨이브에서 실패' },
    { key: 's2', name: '둘째 맵', plays: 0, cleared: 0 },
    { key: 's3', name: '셋째 맵', plays: 3, cleared: 1, note: '한 번 클리어' },
  ],
  items: [
    { id: 'XFR-FQ-001', stage: 's1', name: '버틴 웨이브', value: '6웨이브 5회', plays: 9, ai: '보스가 어려워요', where: '웨이브 표시', unit: '웨이브', span: '시작 → 실패', agg: '판마다' },
    { id: 'XFR-FQ-002', stage: 's3', name: '클리어 시간', value: '52 → 105초', plays: 1, ai: '한 번뿐이에요', where: '타이머', unit: '초', span: '시작 → 클리어', agg: '판마다' },
  ],
  ...덮을,
});

describe.skipIf(연결 === undefined)('fun QA 를 리포트에 넣기', { timeout: 60_000 }, () => {
  let pool: Pool;
  let 게임 = 0;
  let 웹 = 0;

  const 넣기 = async (o: { service?: number; build: string | null; 끝: string; result?: object; discarded?: boolean }): Promise<number> =>
    Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, started_at, finished_at, build_no, build_env, discarded_at)
           VALUES ($1, 'AUTHOR', '{"funQa":true}', 'xfr-kim', '김검사', 'DONE', $2, $3::timestamptz - interval '3 hours', $3::timestamptz, $4, CASE WHEN $4::text IS NULL THEN NULL ELSE 'qa' END,
                   CASE WHEN $5 THEN now() END)
           RETURNING id`,
          [o.service ?? 게임, JSON.stringify({ funQa: o.result ?? 리포트글() }), o.끝, o.build, o.discarded === true],
        )
      ).rows[0]!.id,
    );
  const 묶음 = async (serviceId: number, build: string) =>
    (
      await pool.query<{ id: string; version: number; funqa_ids: string[]; run_ids: string[]; summary: 첫장; performers: string[] }>(
        'SELECT id, version, funqa_ids, run_ids, summary, performers FROM qa_report WHERE bundle_key = $1 ORDER BY version DESC LIMIT 1',
        [`B:${serviceId}:qa:${encodeURIComponent(build)}`],
      )
    ).rows[0];
  const 펀QA줄 = (s: 첫장) => s.results.nonFunctional.find((x) => x.kind === 'FUNQA');

  const 치우기 = async () => {
    await pool.query(`DELETE FROM qa_report WHERE service_id IN (SELECT id FROM service WHERE prefix IN ('XFR', 'XFRW'))`);
    await pool.query(`DELETE FROM authoring_request WHERE service_id IN (SELECT id FROM service WHERE prefix IN ('XFR', 'XFRW'))`);
    await pool.query(`DELETE FROM test_run WHERE service_id IN (SELECT id FROM service WHERE prefix IN ('XFR', 'XFRW'))`);
    await pool.query(`DELETE FROM service_env WHERE service_id IN (SELECT id FROM service WHERE prefix IN ('XFR', 'XFRW'))`);
    await pool.query(`DELETE FROM service WHERE prefix IN ('XFR', 'XFRW')`);
  };

  beforeAll(async () => {
    ({ pool } = await import('../db/index.js'));
    await 치우기();
    const 프로젝트 = Number((await pool.query<{ id: string }>(`INSERT INTO project (name) VALUES ('XFR 프로젝트') RETURNING id`)).rows[0]!.id);
    const 서비스 = async (prefix: string, name: string, kind: string) =>
      Number(
        (
          await pool.query<{ id: string }>(
            `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, project_id, kind, game_platform)
             VALUES ($1, $2, '#3A5FCD', '', $3, $4, $5, CASE WHEN $5 = 'GAME' THEN 'android' END) RETURNING id`,
            [prefix, name, prefix.toLowerCase(), 프로젝트, kind],
          )
        ).rows[0]!.id,
      );
    게임 = await 서비스('XFR', 'XFR 게임', 'GAME');
    웹 = await 서비스('XFRW', 'XFRW 웹', 'SCREEN');
    await pool.query(`INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', 'https://qa.xfr.test')`, [게임]);
  });

  afterAll(async () => {
    await 치우기();
  });

  it('실행 없이 fun QA 만 돈 빌드도 리포트가 서고, 결과 요약의 fun QA 줄은 스테이지 줄을 세기만 한다', async () => {
    const id = await 넣기({ build: '59', 끝: '2026-11-26T14:00:00Z' });
    expect(await QA리포트를다시만든다({ funqaId: id })).toBe('새 버전');
    const q = (await 묶음(게임, '59'))!;
    expect(q.funqa_ids.map(Number)).toEqual([id]);
    expect(q.run_ids).toEqual([]);
    expect(q.summary.kinds).toEqual(['FUNQA']);
    expect(q.summary.results.nonFunctional.map((x) => x.kind)).toEqual(['COMPAT', 'PERF', 'FUNQA', 'STAB']);
    expect(펀QA줄(q.summary)).toEqual({
      kind: 'FUNQA',
      quality: 'USABILITY',
      result: { requestId: id, finishedAt: '2026-11-26T14:00:00.000Z', stages: 3, cleared: 1, failed: 1, unplayed: 1, plays: 15, items: 2 },
    });
    expect(q.summary.overview).toMatchObject({ serviceName: 'XFR 게임', baseUrl: 'https://qa.xfr.test', buildNo: '59', runs: 0, finishedAt: '2026-11-26T14:00:00.000Z' });
    expect(q.performers).toEqual(['xfr-kim']);
  });

  it('구획은 저장된 fun QA 리포트를 읽어 그리고 로그 · 측정 방법은 싣지 않는다', async () => {
    const q = (await 묶음(게임, '59'))!;
    const 읽음 = (await 리포트읽기(pool, Number(q.id)))!;
    const html = renderQaReportHtml(await 문서재료읽기(pool, 읽음), 'HTML');
    expect(html).toContain('fun QA — 품질 특성 사용성');
    expect(html).toContain('스테이지 3개 중 클리어 1 · 실패 1 · 미플레이 1 · 플레이 15회 · 지표 2개');
    expect(html).toContain('<div class="box-ai">');
    expect(html).toContain('첫 맵은 보스에서 졌어요');
    expect(html).toContain('6웨이브 5회 (9회 플레이)');
    expect(html).toContain('52 → 105초 (1회 플레이 · 횟수 적음)');
    expect(html).toContain('측정 방법과 로그는 Test Commander 「fun QA」 화면에서 볼 수 있습니다');
    expect(html).not.toContain('웨이브 표시');
    expect(html).not.toContain('AI 가 적은 빌드 999');
  });

  it('같은 빌드의 fun QA 가 여럿이면 다 담고 가장 늦게 끝난 하나로 그리며, 폐기한 것은 빠진다', async () => {
    const 앞 = (await 묶음(게임, '59'))!.funqa_ids.map(Number)[0]!;
    const 뒤 = await 넣기({ build: '59', 끝: '2026-11-27T14:00:00Z', result: 리포트글({ stages: [{ key: 's1', name: '첫 맵', plays: 4, cleared: 4 }], items: [] }) });
    expect(await QA리포트를다시만든다({ funqaId: 뒤 })).toBe('고침');
    let q = (await 묶음(게임, '59'))!;
    expect(q.funqa_ids.map(Number)).toEqual([앞, 뒤]);
    expect(펀QA줄(q.summary)?.result).toMatchObject({ requestId: 뒤, stages: 1, cleared: 1, plays: 4, items: 0 });

    await pool.query('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [뒤]);
    await QA리포트를다시만든다({ funqaId: 뒤 });
    q = (await 묶음(게임, '59'))!;
    expect(q.funqa_ids.map(Number)).toEqual([앞]);
    expect(펀QA줄(q.summary)?.result).toMatchObject({ requestId: 앞 });
  });

  it('시뮬 리포트(칸마다 요구 전력)는 구획이 난이도 곡선 · 칸별 표이고 결과 요약 줄이 곡선 요약이다', async () => {
    const 시뮬 = 리포트글({
      stages: [
        { key: 'stage:W@1P', name: '눈사람 1P', plays: 50, cleared: 32, level: '쉬움', power: 0.5, line: '최선 캣피 · 클리어' },
        { key: 'stage:W@2P', name: '눈사람 2P', plays: 50, cleared: 0, level: '쉬움', power: null, line: '최선 루미+캣피 · 1/6웨이브 실패' },
      ],
      items: [{ id: 'XFR-FQ-001', stage: 'stage:W@1P', name: '요구 전력 (Required Power)', value: '0.5×', plays: 50, ai: '현재 전력으로 클리어', where: '시뮬', unit: '×', span: '웨이브 1~6', agg: '최소' }],
    });
    const id = await 넣기({ build: '61', 끝: '2026-11-29T14:00:00Z', result: 시뮬 });
    await QA리포트를다시만든다({ funqaId: id });
    const q = (await 묶음(게임, '61'))!;
    expect(펀QA줄(q.summary)?.result).toMatchObject({ requestId: id, curve: '맵 1곳 · 1P~2P · 시뮬 100회 · 클리어 칸 1/2' });
    const html = renderQaReportHtml(await 문서재료읽기(pool, (await 리포트읽기(pool, Number(q.id)))!), 'HTML');
    expect(html).toContain('난이도 곡선 (Difficulty Curve)');
    expect(html).toContain('<div class="trend curve"><svg');
    expect(html).toContain('128× 초과');
    expect(html).not.toContain('현재 전력으로 클리어</td>');
    await pool.query('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [id]);
  });

  it('fun QA 만 있던 빌드에서 그 fun QA 를 폐기하면 리포트에서도 빠진다', async () => {
    const id = await 넣기({ build: '70', 끝: '2026-11-20T14:00:00Z' });
    await QA리포트를다시만든다({ funqaId: id });
    await pool.query('UPDATE authoring_request SET discarded_at = now() WHERE id = $1', [id]);
    expect(await QA리포트를다시만든다({ funqaId: id })).toBe('고침');
    const q = (await 묶음(게임, '70'))!;
    expect(q.funqa_ids).toEqual([]);
    expect(q.summary.kinds).toEqual([]);
    expect(펀QA줄(q.summary)?.result).toBeNull();
  });

  it('빌드 없이 앱 파일 경로로 간 fun QA 는 어느 리포트에도 들지 않는다', async () => {
    const id = await 넣기({ build: null, 끝: '2026-11-28T14:00:00Z' });
    expect(await QA리포트를다시만든다({ funqaId: id })).toBe('없음');
  });

  it('게임이 아닌 애플리케이션 리포트에는 fun QA 줄이 없다', async () => {
    const run = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, service_name, tests_repo, triggered_by, triggered_by_name, env, base_url, status, service_id, kind, origin, build_no, started_at, finished_at)
           VALUES ('XFRW 실행', 'XFRW 웹', '', 'xfr-kim', '김검사', 'qa', 'https://qa.xfrw.test', 'FINISHED', $1, 'FN', 'MANUAL', '1.0', now() - interval '1 hour', now()) RETURNING run_id`,
          [웹],
        )
      ).rows[0]!.run_id,
    );
    expect(await QA리포트를다시만든다({ runId: run })).toBe('새 버전');
    expect((await 묶음(웹, '1.0'))!.summary.results.nonFunctional.map((x) => x.kind)).toEqual(['COMPAT', 'PERF', 'STAB']);
  });

  it('프로젝트 리포트 비기능 품질은 기간 안에 끝난 fun QA 마다 한 줄이고, 게임이 아니면 null 이다', async () => {
    const 프로젝트 = Number((await pool.query<{ project_id: string }>('SELECT project_id FROM service WHERE id = $1', [게임])).rows[0]!.project_id);
    const 몸 = await 프로젝트숫자(pool, 프로젝트, { from: '2026-11-26', to: '2026-11-28', tz: 'Asia/Seoul' }, null);
    const 줄 = (id: number) => 몸.nonFunctional.find((x) => x.serviceId === id);
    expect(줄(웹)?.funQa).toBeNull();
    const 점들 = 줄(게임)?.funQa ?? [];
    expect(점들.map((x) => x.buildNo)).toEqual(['59', null]);
    expect(점들[0]).toMatchObject({ day: '2026-11-26', stages: 3, cleared: 1, played: 2, plays: 15 });
  });

  it('대시보드 fun QA 칸은 그 게임에서 가장 늦게 끝난 fun QA 하나의 요약과 스테이지 셈만 싣는다', async () => {
    const [칸] = await 펀QA요약읽기([{ id: 게임, prefix: 'XFR', name: 'XFR 게임', kind: 'GAME' }]);
    expect(칸?.report).toMatchObject({ buildNo: null, finishedAt: '2026-11-28T14:00:00.000Z', summary: '첫 맵은 보스에서 졌어요', plays: 15, items: 2, basis: 'map' });
    expect(칸?.report?.stages[0]).toEqual({ key: 's1', name: '첫 맵', plays: 12, cleared: 0 });
    expect(JSON.stringify(칸)).not.toContain('웨이브 표시');
  });
});
