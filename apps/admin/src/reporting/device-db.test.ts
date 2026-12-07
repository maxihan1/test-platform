// 러너가 준 폰 · 앱 판을 항목에 저장하고 증적 머리 · 항목에 싣는지 본다 (도메인/리포팅 §8.4 · APP-F1-05 — DATABASE_URL 이 있을 때만)

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FARM_EVIDENCE_DIR, runDir } from '@platform/kit';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { findRun } from '../execution/queries.js';
import { finishItem } from '../execution/store.js';
import { collectRun } from './collect.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('증적의 기기 정보', () => {
  let pool: Pool;
  let 서비스: number;
  let 실행: number;

  async function 지운다(): Promise<void> {
    await pool.query('DELETE FROM run_item WHERE run_id IN (SELECT run_id FROM test_run WHERE service_id = $1)', [서비스]);
    await pool.query('DELETE FROM test_run WHERE service_id = $1', [서비스]);
    await pool.query('DELETE FROM service WHERE id = $1', [서비스]);
  }

  async function 항목(tcId: string, platform: string): Promise<number> {
    const row = await pool.query<{ history_id: string }>(
      `INSERT INTO run_item (run_id, tc_id, platform, attempt, tc_name, file_path, timeout_ms,
                             precondition, params, expected, param_schema, expected_schema, status)
       VALUES ($1, $2, $3, 1, $2, 'xdm/a.spec.ts', 300000, '[]', '{}', '{}', '{}', '{}', 'NA')
       RETURNING history_id`,
      [실행, tcId, platform],
    );
    return Number(row.rows[0]!.history_id);
  }

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    await pool.query("DELETE FROM service WHERE prefix = 'XDM'");
    서비스 = Number(
      (
        await pool.query<{ id: string }>(
          `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
           VALUES ('XDM', 'XDM 서비스', '#445566', 'https://github.com/example/xdm-tests', 'xdm') RETURNING id`,
        )
      ).rows[0]!.id,
    );
    실행 = Number(
      (
        await pool.query<{ run_id: string }>(
          `INSERT INTO test_run (title, triggered_by, triggered_by_name, status, env, base_url, service_id, service_name, tests_repo)
           VALUES ('XDM 실행', 'tester', '홍길동', 'RUNNING', 'qa', 'https://qa.example.com', $1, 'XDM 서비스', 'https://github.com/example/xdm-tests')
           RETURNING run_id`,
          [서비스],
        )
      ).rows[0]!.run_id,
    );
  });

  afterAll(async () => {
    await 지운다();
    await pool.end();
    const { pool: shared } = await import('../db/index.js');
    await shared.end();
  });

  it('앱 항목은 기기 한 줄이 항목과 머리에 실리고, 같은 기기는 머리에 한 번만, 브라우저 항목은 없다', async () => {
    const 기기 = { model: 'SM-G996N', osVersion: '14', appVersion: null };
    const 앱1 = await 항목('XDM-001', 'android');
    const 앱2 = await 항목('XDM-002', 'android');
    const 웹 = await 항목('XDM-003', 'desktop');
    await finishItem(앱1, { historyId: 앱1, status: 'PASS', durationMs: 5, steps: [], device: 기기 });
    await finishItem(앱2, { historyId: 앱2, status: 'PASS', durationMs: 5, steps: [], device: 기기 });
    await finishItem(웹, { historyId: 웹, status: 'PASS', durationMs: 5, steps: [] });

    const 문서 = await collectRun(실행);
    expect([문서?.header.devices, 문서?.items.map((i) => i.device)]).toEqual([
      ['SM-G996N · Android 14 · 앱 버전 모름'],
      ['SM-G996N · Android 14 · 앱 버전 모름', 'SM-G996N · Android 14 · 앱 버전 모름', null],
    ]);
  });

  it('실행 상세는 빌드 번호가 있는 실행만 앱 항목이 읽은 앱 판 · 빌드 코드를 겹침 없이 싣고, 둘 다 못 읽은 폰과 브라우저 항목은 뺀다 (도메인/실행 §7)', async () => {
    const 깔린 = { model: 'SM-G996N', osVersion: '14', appVersion: '1.4.2', appBuild: '123' };
    const 앱1 = await 항목('XDM-011', 'android');
    const 앱2 = await 항목('XDM-012', 'android');
    await finishItem(앱1, { historyId: 앱1, status: 'PASS', durationMs: 5, steps: [], device: 깔린 });
    await finishItem(앱2, { historyId: 앱2, status: 'PASS', durationMs: 5, steps: [], device: 깔린 });

    const 빌드없이 = (await findRun(실행))?.installedApps;
    await pool.query("UPDATE test_run SET build_no = '124' WHERE run_id = $1", [실행]);
    expect([빌드없이, (await findRun(실행))?.installedApps]).toEqual([[], [{ appVersion: '1.4.2', appBuild: '123' }]]);
  });

  it('멀티 디바이스 항목은 증적 항목에 둘째 디바이스 글이, 머리와 실행 상세 devices 에 두 모델이 다 들고, 실행 상세는 선택한 serial 을 싣는다 (도메인/실행 §3.2 "멀티 디바이스 실행")', async () => {
    const 첫째 = { model: 'SM-G996N', osVersion: '14', appVersion: null };
    const 둘째 = { model: 'SM-S918N', osVersion: '15', appVersion: null };
    const 멀티 = await 항목('XDM-031', 'android');
    await finishItem(멀티, { historyId: 멀티, status: 'PASS', durationMs: 5, steps: [], device: 첫째 });
    await pool.query('UPDATE run_item SET device2 = $2 WHERE history_id = $1', [멀티, JSON.stringify(둘째)]);
    await pool.query("UPDATE test_run SET device_serials = ARRAY['P1', 'P2'] WHERE run_id = $1", [실행]);

    const 문서 = await collectRun(실행);
    expect(문서?.items.find((i) => i.tcId === 'XDM-031')).toMatchObject({ device: 'SM-G996N · Android 14 · 앱 버전 모름', device2: 'SM-S918N · Android 15 · 앱 버전 모름' });
    expect(문서?.header.devices).toContain('SM-S918N · Android 15 · 앱 버전 모름');
    const 상세 = await findRun(실행);
    expect(상세?.devices).toEqual(['SM-G996N', 'SM-S918N']);
    expect(상세?.deviceSerials).toEqual(['P1', 'P2']);
  });

  it('실제 폰 Chrome 에서 돈 모바일 항목은 기기 줄에 Chrome 판을 적고 러너가 받은 .webm 을 팜 기록 줄로 센다 — 흉내 모바일 항목은 둘 다 없다', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xdm-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    try {
      const 실제 = await 항목('XDM-021', 'mobile');
      const 흉내 = await 항목('XDM-022', 'mobile');
      await finishItem(실제, {
        historyId: 실제,
        status: 'FAIL',
        durationMs: 5,
        steps: [],
        device: { model: 'SM-G996N', osVersion: '15', appVersion: null, browser: '156.0.7339.51' },
      });
      await finishItem(흉내, { historyId: 흉내, status: 'FAIL', durationMs: 5, steps: [] });
      const 팜 = join(runDir(String(실행), String(실제)), FARM_EVIDENCE_DIR);
      mkdirSync(팜, { recursive: true });
      writeFileSync(join(팜, 'video-1.webm'), 'webm');
      writeFileSync(join(팜, 'logcat.txt'), 'I/chromium: 열림');

      const 항목들 = (await collectRun(실행))?.items.filter((i) => i.tcId === 'XDM-021' || i.tcId === 'XDM-022');
      expect(항목들?.map((i) => [i.tcId, i.device, i.farm])).toEqual([
        ['XDM-021', 'SM-G996N · Android 15 · Chrome 156.0.7339.51', '화면 영상 1개 · logcat.txt — 실행 화면의 이 항목에서 받는다'],
        ['XDM-022', null, null],
      ]);
    } finally {
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('데스크톱 항목도 테스트 실행기가 남긴 탭 영상을 팜 기록 줄로 센다 (러너 §5.2 "데스크톱 웹 · 에뮬레이션 모바일 웹 실패 영상")', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xdm-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    try {
      const 웹 = await 항목('XDM-041', 'desktop');
      await finishItem(웹, { historyId: 웹, status: 'FAIL', durationMs: 5, steps: [] });
      const 팜 = join(runDir(String(실행), String(웹)), FARM_EVIDENCE_DIR);
      mkdirSync(팜, { recursive: true });
      writeFileSync(join(팜, 'video-1.webm'), 'webm');

      expect((await collectRun(실행))?.items.find((i) => i.tcId === 'XDM-041')?.farm).toBe('화면 영상 1개 — 실행 화면의 이 항목에서 받는다');
    } finally {
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('윈도우 PC 항목도 admin 이 녹화한 mp4 를 팜 기록 줄로 센다 (도메인/게임-연결 §3.10 "증적 · 결과")', async () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'xdm-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    try {
      const pc = await 항목('XDM-051', 'windows-ps5');
      await finishItem(pc, { historyId: pc, status: 'FAIL', durationMs: 5, steps: [] });
      const 팜 = join(runDir(String(실행), String(pc)), FARM_EVIDENCE_DIR);
      mkdirSync(팜, { recursive: true });
      writeFileSync(join(팜, 'video-1.mp4'), 'mp4');

      expect((await collectRun(실행))?.items.find((i) => i.tcId === 'XDM-051')?.farm).toBe('화면 영상 1개 — 실행 화면의 이 항목에서 받는다');
    } finally {
      vi.unstubAllEnvs();
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});
