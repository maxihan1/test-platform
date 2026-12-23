// 게임 항목 결과가 게임 지도의 서버 값과 서비스 지도의 케이스 줄을 채우고 조작 맵 행을 고치며, 지도가 깨져도 판정은 남기는지 본다 (GAME-F1-09 · GAME-F5-06 — DATABASE_URL 이 있을 때만)

import type { StepResult } from '@platform/kit';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createRun, finishItem } from './store.js';

const 연결 = process.env.DATABASE_URL;
const 번호 = 'XGR-FN-001';
const 서비스번호 = "(SELECT id FROM service WHERE prefix = 'XGR')";

describe.skipIf(연결 === undefined)('게임 항목 결과 저장', () => {
  let pool: Pool;

  async function 치운다(): Promise<void> {
    await pool.query(`DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = ${서비스번호})`);
    await pool.query(`DELETE FROM game_element WHERE service_id = ${서비스번호}`);
    await pool.query(`DELETE FROM game_route WHERE service_id = ${서비스번호}`);
    await pool.query(`DELETE FROM service_api WHERE service_id = ${서비스번호}`);
    await pool.query(`DELETE FROM run_exec WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = ${서비스번호})`);
    await pool.query(`DELETE FROM test_run WHERE service_id = ${서비스번호}`);
    await pool.query('DELETE FROM test_case WHERE tc_id = $1', [번호]);
    await pool.query(`DELETE FROM service_env WHERE service_id = ${서비스번호}`);
    await pool.query("DELETE FROM service WHERE prefix = 'XGR'");
  }

  const 시작 = async (): Promise<{ runId: number; historyId: number }> => {
    const { runId, items } = await createRun({
      origin: 'MANUAL',
      triggeredBy: 'tester',
      env: 'qa',
      items: [{ tcId: 번호, platforms: ['android'], params: {}, expected: {} }],
    });
    return { runId, historyId: items[0]!.historyId };
  };

  const 요소 = async (key: string) =>
    (await pool.query<{ server_value: unknown; checked_run: string | null }>(`SELECT server_value, checked_run FROM game_element WHERE service_id = ${서비스번호} AND key = $1`, [key])).rows[0]!;

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    await 치운다();
    await pool.query(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform)
       VALUES ('XGR', 'XGR 게임', '#445566', 'https://xgr.example.com', 'xgr', 'GAME', 'android')`,
    );
    await pool.query(`INSERT INTO service_env (service_id, env, base_url) VALUES (${서비스번호}, 'qa', 'http://127.0.0.1:5080')`);
    await pool.query(
      `INSERT INTO test_case (tc_id, name, platforms, precondition, file_path, param_schema, expected_schema)
       VALUES ($1, $1, '["android"]', '[]', 'xgr/x.spec.ts', '{"type":"object","properties":{}}', '{"type":"object","properties":{}}')`,
      [번호],
    );
    await pool.query(
      `INSERT INTO game_element (service_id, kind, key, name) VALUES (${서비스번호}, 'DATA', 'item:sword_long', '장검'), (${서비스번호}, 'DATA', 'item:potion', '물약')`,
    );
  });

  afterAll(async () => {
    await 치운다();
    await pool.end();
    const { pool: shared } = await import('../db/index.js');
    await shared.end();
  });

  it('요소 대조는 지도에 있는 열쇠의 서버 값과 확인한 실행을 적고, 없는 열쇠는 그냥 지나간다', async () => {
    const { runId, historyId } = await 시작();
    await finishItem(historyId, {
      historyId,
      status: 'PASS',
      durationMs: 1,
      steps: [],
      elementChecks: [
        { key: 'item:sword_long', serverValue: { gold: 120 }, same: true },
        { key: 'item:없는요소', serverValue: 1, same: true },
      ],
    });
    expect(await 요소('item:sword_long')).toEqual({ server_value: { gold: 120 }, checked_run: String(runId) });
    expect((await 요소('item:potion')).server_value).toBeNull();
  });

  it('항목에는 받은 대조 줄을 같은 열쇠까지 그대로 남기고 대조가 없으면 비운다 (WEB-F7-24)', async () => {
    const 칸 = async (historyId: number) =>
      (await pool.query<{ element_checks: unknown }>('SELECT element_checks FROM run_item WHERE history_id = $1', [historyId])).rows[0]!.element_checks;
    const 대조 = [
      { key: 'item:sword_long', serverValue: 10000, same: false },
      { key: 'item:sword_long', serverValue: 9000, same: true },
    ];
    const 첫 = await 시작();
    await finishItem(첫.historyId, { historyId: 첫.historyId, status: 'FAIL', durationMs: 1, steps: [], elementChecks: 대조 });
    expect(await 칸(첫.historyId)).toEqual(대조);
    expect((await 요소('item:sword_long')).server_value).toBe(9000);

    const 둘 = await 시작();
    await finishItem(둘.historyId, { historyId: 둘.historyId, status: 'PASS', durationMs: 1, steps: [], elementChecks: [] });
    expect(await 칸(둘.historyId)).toBeNull();
  });

  it('항목에는 러너가 읽은 FPS 를 빈칸까지 그대로 남기고 다 빈칸이면 비운다 (WEB-F7-25)', async () => {
    const 칸 = async (historyId: number) =>
      (await pool.query<{ fps: unknown }>('SELECT fps FROM run_item WHERE history_id = $1', [historyId])).rows[0]!.fps;
    const fps = [
      { seq: 1, fps: null },
      { seq: 1, fps: 60 },
      { seq: 2, fps: 38.5 },
    ];
    const 첫 = await 시작();
    await finishItem(첫.historyId, { historyId: 첫.historyId, status: 'FAIL', durationMs: 1, steps: [], fps });
    expect(await 칸(첫.historyId)).toEqual(fps);

    const 둘 = await 시작();
    await finishItem(둘.historyId, { historyId: 둘.historyId, status: 'PASS', durationMs: 1, steps: [], fps: [{ seq: 1, fps: null }] });
    expect(await 칸(둘.historyId)).toBeNull();
  });

  it('부른 API 는 서비스 지도의 케이스 줄이 되고 같은 방식 · 주소는 한 줄이다', async () => {
    const { runId, historyId } = await 시작();
    await finishItem(historyId, {
      historyId,
      status: 'PASS',
      durationMs: 1,
      steps: [],
      apiCalls: [
        { method: 'POST', path: '/admin/forced', status: 200 },
        { method: 'POST', path: '/admin/forced', status: 200 },
        { method: 'GET', path: '/admin/players/42', status: 200 },
      ],
    });
    const 줄들 = await pool.query<{ method: string; path: string; ok_status: number | null; run_id: string }>(
      `SELECT a.method, a.path, a.ok_status, u.run_id FROM service_api a JOIN service_api_use u ON u.api_id = a.id
        WHERE a.service_id = ${서비스번호} AND u.tc_id = $1 ORDER BY a.path`,
      [번호],
    );
    expect(줄들.rows).toEqual([
      { method: 'POST', path: '/admin/forced', ok_status: 200, run_id: String(runId) },
      { method: 'GET', path: '/admin/players/:n', ok_status: 200, run_id: String(runId) },
    ]);
  });

  it('미실행 항목과 더 새 실행 뒤에 끝난 옛 실행은 케이스 줄을 바꾸지 않는다', async () => {
    const 경로들 = async () =>
      (
        await pool.query<{ path: string }>(
          `SELECT a.path FROM service_api a JOIN service_api_use u ON u.api_id = a.id WHERE a.service_id = ${서비스번호} AND u.tc_id = $1 ORDER BY a.path`,
          [번호],
        )
      ).rows.map((r) => r.path);
    const 옛 = await 시작();
    const 새 = await 시작();
    await finishItem(새.historyId, { historyId: 새.historyId, status: 'PASS', durationMs: 1, steps: [], apiCalls: [{ method: 'GET', path: '/new', status: 200 }] });
    await finishItem(옛.historyId, { historyId: 옛.historyId, status: 'PASS', durationMs: 1, steps: [], apiCalls: [{ method: 'GET', path: '/old', status: 200 }] });
    expect(await 경로들()).toEqual(['/new']);

    const 끊김 = await 시작();
    await finishItem(끊김.historyId, { historyId: 끊김.historyId, status: 'NA', durationMs: 1, steps: [], apiCalls: [{ method: 'GET', path: '/half', status: 200 }] });
    expect(await 경로들()).toEqual(['/new']);
  });

  describe('정식 실행이 조작 맵을 고친다 (GAME-F5-06)', () => {
    const 행들 = async (): Promise<Record<string, string>> =>
      Object.fromEntries(
        (
          await pool.query<{ action: string; status: string; build_no: string | null }>(`SELECT action, status, build_no FROM game_route WHERE service_id = ${서비스번호}`)
        ).rows.map((r) => [r.action, `${r.status} ${r.build_no ?? '-'}`]),
      );
    const 그대로 = { 공격: 'OK 15', '/gm gold': 'OK 15', '문 지나기': 'OK 15', '함수 없는 행': 'OK 15', '보스 방': 'BLOCKED -' };
    const 맵을차린다 = async (): Promise<void> => {
      await pool.query(`DELETE FROM game_route WHERE service_id = ${서비스번호}`);
      await pool.query(
        `INSERT INTO game_route (service_id, kind, from_key, action, helper, fields, status, reason, build_no) VALUES
           (${서비스번호}, 'MOVE', 'zone:Dungeon', '공격', NULL, '{"fn":"던전화면.공격()"}', 'OK', NULL, '15'),
           (${서비스번호}, 'SETUP', 'game:Main', '/gm gold', 'GM골드', NULL, 'OK', NULL, '15'),
           (${서비스번호}, 'MOVE', 'zone:Dungeon', '문 지나기', NULL, '{"fn":"던전화면.문지나기"}', 'OK', NULL, '15'),
           (${서비스번호}, 'MOVE', 'zone:Dungeon', '함수 없는 행', NULL, NULL, 'OK', NULL, '15'),
           (${서비스번호}, 'MOVE', 'zone:Boss', '보스 방', NULL, '{"fn":"던전화면.공격"}', 'BLOCKED', '두 번째 계정 없음', NULL)`,
      );
    };
    const 빌드로시작 = async (빌드: string | null): Promise<number> => {
      const { runId, historyId } = await 시작();
      await pool.query('UPDATE test_run SET build_no = $2 WHERE run_id = $1', [runId, 빌드]);
      return historyId;
    };
    const 절차 = (x: Partial<StepResult>): StepResult => ({ seq: 1, title: '임프를 공격한다', status: 'PASS', durationMs: 1, assertions: [], ...x });
    const 실패절차 = (message: string): StepResult => 절차({ status: 'FAIL', error: { message }, gameFns: ['GM골드', '던전화면.공격'], gameFailedFns: ['던전화면.공격'] });

    it('통과한 항목이 지난 「확인」 행에 그 실행의 빌드를 적는다 — 함수 칸(괄호 앞까지) · 도우미 칸으로 맞추고 이름이 없는 행 · 진행 불가 행은 그대로다', async () => {
      await 맵을차린다();
      const historyId = await 빌드로시작('16');
      await finishItem(historyId, { historyId, status: 'PASS', durationMs: 1, steps: [절차({ gameFns: ['던전화면.공격'] }), 절차({ seq: 2, gameFns: ['GM골드', '던전화면.공격'] })] });
      expect(await 행들()).toEqual({ ...그대로, 공격: 'OK 16', '/gm gold': 'OK 16' });
    });

    it('빌드 번호가 없는 실행은 통과해도 적을 것이 없다', async () => {
      await 맵을차린다();
      const historyId = await 빌드로시작(null);
      await finishItem(historyId, { historyId, status: 'PASS', durationMs: 1, steps: [절차({ gameFns: ['던전화면.공격'] })] });
      expect(await 행들()).toEqual(그대로);
    });

    it('조작이 실패한 동작의 행은 「재확인 필요」가 되고, 뒤에 온 통과는 그 행을 풀지도 빌드를 적지도 못한다', async () => {
      await 맵을차린다();
      const 실패 = await 빌드로시작('16');
      await finishItem(실패, { historyId: 실패, status: 'FAIL', durationMs: 1, steps: [실패절차('켜진 오브젝트 중에 /Hud/Attack 이 없습니다')] });
      expect(await 행들()).toEqual({ ...그대로, 공격: 'RECHECK 15' });

      const 통과 = await 빌드로시작('16');
      await finishItem(통과, { historyId: 통과, status: 'PASS', durationMs: 1, steps: [절차({ gameFns: ['던전화면.공격', '던전화면.문지나기'] })] });
      expect(await 행들()).toEqual({ ...그대로, 공격: 'RECHECK 15', '문 지나기': 'OK 16' });
    });

    it('기다림 시간 초과도 조작 실패다. 연결 문제 · 그 밖의 오류 · 기대값이 다른 실패는 행을 건드리지 않는다', async () => {
      await 맵을차린다();
      for (const 글 of ['게임 포트 13100 에 붙지 못했습니다', '공격 뒤에 피해 숫자가 뜨지 않았다']) {
        const historyId = await 빌드로시작('16');
        await finishItem(historyId, { historyId, status: 'FAIL', durationMs: 1, steps: [실패절차(글)] });
      }
      const 다름 = await 빌드로시작('16');
      await finishItem(다름, {
        historyId: 다름,
        status: 'FAIL',
        durationMs: 1,
        steps: [절차({ status: 'FAIL', gameFns: ['던전화면.공격'], assertions: [{ statement: '피해가 30 이다', status: 'FAIL', actual: 20, expected: 30 }] })],
      });
      expect(await 행들()).toEqual(그대로);

      const 초과 = await 빌드로시작('16');
      await finishItem(초과, { historyId: 초과, status: 'FAIL', durationMs: 1, steps: [실패절차('/Hud/Attack 이 20초 안에 뜨지 않았습니다')] });
      expect(await 행들()).toEqual({ ...그대로, 공격: 'RECHECK 15' });
    });

    it('앞 케이스에 막힌 항목(Blocked)의 깨진 절차는 행을 건드리지 않는다 — 길이 틀린 것이 아니라 앞 케이스 탓에 화면이 달라졌다', async () => {
      await 맵을차린다();
      const 막힘 = await 빌드로시작('16');
      await finishItem(막힘, { historyId: 막힘, status: 'NA', durationMs: 1, error: { message: 'BLOCKED' }, steps: [실패절차('켜진 오브젝트 중에 /Hud/Attack 이 없습니다')] });
      expect(await 행들()).toEqual(그대로);
    });

    it('디바이스 할당이 종료돼 끊긴 항목의 깨진 절차도 행을 건드리지 않는다. 디바이스가 없어 못 찾은 것이다 (DRS-F2-07)', async () => {
      await 맵을차린다();
      const 끊김 = await 빌드로시작('16');
      await finishItem(끊김, { historyId: 끊김, status: 'NA', durationMs: 1, error: { message: '예약 시간이 지나 실행하지 못했습니다' }, steps: [실패절차('/Hud/Attack 이 20초 안에 뜨지 않았습니다')] });
      expect(await 행들()).toEqual(그대로);
    });
  });

  it('지도를 못 채워도 판정과 절차는 남기고 알린다', async () => {
    const 소리 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { historyId } = await 시작();
    await finishItem(historyId, {
      historyId,
      status: 'FAIL',
      durationMs: 7,
      steps: [{ seq: 1, title: '단계', status: 'FAIL', durationMs: 1, assertions: [] }],
      elementChecks: [{ key: 'item:potion', serverValue: 5, same: false }],
      apiCalls: [{ method: 'GET', path: '//[', status: 500 }],
    });
    const 행 = (await pool.query<{ status: string }>('SELECT status FROM run_item WHERE history_id = $1', [historyId])).rows[0]!;
    const 절차 = await pool.query('SELECT 1 FROM run_item_step WHERE history_id = $1', [historyId]);
    expect(행.status).toBe('FAIL');
    expect(절차.rowCount).toBe(1);
    expect((await 요소('item:potion')).server_value).toBeNull();
    expect(소리).toHaveBeenCalledTimes(1);
    소리.mockRestore();
  });
});
