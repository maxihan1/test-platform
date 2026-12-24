// 탐색에서 [결함 확정]해 등록한 이슈를 배포와 닫힘 알림이 결함으로 처리하는지 실제 DB 로 본다. Issue Bunker 는 가짜다 (도메인/BTS §3.12 "버그인지 가르기")

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { BTS자리 } from '../bts/client.js';
import { 배포실행걸기 } from '../bts/deployFlow.js';
import { BTS알림처리 } from '../bts/inbound.js';
import { 기록, 의심, 탐색차리기, type 탐색차림 } from './dbFixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('탐색으로 등록한 이슈의 배포와 닫힘', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  // 유형을 싣지 않고 등록해 Issue Bunker 에는 모두 기본값 task 로 있다. 1 은 탐색 이슈, 2 는 다른 프로젝트의 탐색에 같은 번호가 있는 이슈, 3 은 일반 작업
  const 이슈들 = ['XVW-1', 'XVW-2', 'XVW-3'];
  const 부르기 = async (_자리: BTS자리, _method: string, 경로: string) =>
    경로 === '/api/v1/search/aql'
      ? { status: 200, json: { data: 이슈들.map((key) => ({ key, typeKey: 'task', summary: `${key} 제목` })) } }
      : { status: 200, json: { data: { key: 경로.split('/').pop(), currentStateKey: 'closed', typeKey: 'task', summary: '제목', resolution: { name: '고침' } } } };

  const 배포 = async (buildNo: string) => {
    const id = await 것.하나('INSERT INTO bts_deploy (project_id, build_no, service_ids) VALUES ($1, $2, $3) RETURNING id', [것.프로젝트, buildNo, [것.앱.내것]]);
    const 빌드 = await 것.하나(`INSERT INTO app_build (service_id, env, build_no, uploaded_by) VALUES ($1, 'qa', $2, '검사') RETURNING id`, [것.앱.내것, buildNo]);
    await 배포실행걸기(id, [{ serviceId: 것.앱.내것, prefix: 'XVW', env: 'qa', buildId: 빌드, buildNo }], { username: '검사', displayName: '검사' }, 부르기);
    return (await 것.pool.query<{ state: string }>('SELECT state FROM bts_deploy WHERE id = $1', [id])).rows[0]!.state;
  };
  const 줄들 = async (sql: string) => (await 것.pool.query<Record<string, unknown>>(sql, [것.프로젝트])).rows.map((r) => Object.values(r));
  const 댓글들 = () => 줄들(`SELECT issue_key, split_part(payload->>'body', E'\\n', 1) FROM bts_outbox WHERE project_id = $1 AND kind = 'COMMENT' ORDER BY id`);
  const 초안들 = () => 줄들(`SELECT r.params->'issueKeys' FROM authoring_request r JOIN service s ON s.id = r.service_id WHERE s.project_id = $1 AND r.kind = 'PRD_DRAFT' ORDER BY r.id`);

  beforeAll(async () => {
    것 = await 탐색차리기('XVW');
    await 것.pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by) VALUES ($1, 'https://bunker.test/', 'XVW', 'qahub-xvw', 'x', '{"QA_REQUEST":"qa-req","CLOSED":"closed"}', '{}', '검사')`,
      [것.프로젝트],
    );
    await 것.pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'https://xvw.example', false)`, [것.앱.내것]);
    // 등록까지 완료한 의심. 판정과 등록 자체는 verdict-db.test.ts 가 본다
    const 탐색 = await 것.시작([await 것.목표넣기('목표')]);
    await 것.집기();
    expect(await 것.보내기(탐색, 1, 기록({ findings: [의심(1)] }))).toEqual([204, undefined]);
    await 것.pool.query(`UPDATE explore_finding SET repro = 'REPRODUCED', verdict = 'CONFIRMED', judged_by = '검사', judged_at = now(), issue_key = 'XVW-1' WHERE id = $1`, [(await 것.상세(탐색)).findings[0]!.id]);
    const 남의탐색 = await 것.작성넣기({ kind: 'EXPLORE', status: 'DONE', 서비스: 것.앱.남의것 });
    const 남의목표 = await 것.하나(`INSERT INTO explore_run_goal (request_id, seq, angle, title, how, watch) VALUES ($1, 1, 'RULE', '목표', '방법', '볼 것') RETURNING id`, [남의탐색]);
    await 것.pool.query(
      `INSERT INTO explore_finding (run_goal_id, seq, title, steps, look, expected, actual, basis, basis_text, tries, hits, repro, verdict, judged_by, judged_at, issue_key) VALUES ($1, 1, '의심', '[]', '', '', '', 'ERROR', '', 1, 1, 'REPRODUCED', 'CONFIRMED', '검사', now(), 'XVW-2')`,
      [남의목표],
    );
  });
  afterAll(async () => {
    await 것.비우기();
    await 것.pool.query('DELETE FROM app_build WHERE service_id = $1', [것.앱.내것]);
    await 것.pool.query('DELETE FROM service_env WHERE service_id = $1', [것.앱.내것]);
    await 것.정리();
  });

  it('배포하면 PRD 초안 없이 결함으로 맡고 사람에게 확인을 부탁하는 댓글을 하나만 단다. 다른 프로젝트의 같은 번호와 일반 작업은 task 다', async () => {
    expect(await 배포('1')).toBe('CLAIMED');
    const 맡음 = () => 줄들('SELECT issue_key, issue_type FROM bts_claim WHERE project_id = $1 AND released_at IS NULL ORDER BY id');
    const 처음 = [['XVW-1', 'BUG'], ['XVW-2', 'TASK'], ['XVW-3', 'TASK']];
    const 댓글 = [['XVW-1', '딸린 테스트 없음 — 사람이 확인해 주세요']];
    expect(await 맡음()).toEqual(처음);
    expect(await 댓글들()).toEqual(댓글);
    expect(await 초안들()).toEqual([[['XVW-2', 'XVW-3']]]);

    expect(await 배포('2')).toBe('CLAIMED');
    expect(await 맡음()).toEqual(처음);
    expect(await 댓글들()).toEqual(댓글);
    expect(await 초안들()).toHaveLength(1);
  });

  it('닫히면 노트에 결함의 닫힘으로 남는다. 다른 프로젝트의 같은 번호와 일반 작업은 작업 완료다', async () => {
    for (const issueKey of 이슈들) {
      await BTS알림처리({ projectId: 것.프로젝트, baseUrl: 'https://bunker.test/', 봇: 'qahub-xvw', btsProject: 'XVW' }, { event: 'issue.transitioned', deliveryId: `xvw-${issueKey}`, data: { issueKey } }, 부르기);
    }
    expect(await 줄들(`SELECT kind, payload->>'issueKey' FROM project_note_event WHERE project_id = $1 AND kind IN ('ISSUE_CLOSE', 'TASK_DONE') ORDER BY id`)).toEqual([
      ['ISSUE_CLOSE', 'XVW-1'],
      ['TASK_DONE', 'XVW-2'],
      ['TASK_DONE', 'XVW-3'],
    ]);
  });
});
