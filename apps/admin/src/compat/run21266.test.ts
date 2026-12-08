// 운영 실행 21266(Cats Go! PC) 자료로 결과의 미점검 화면을 재현한다 (도메인/호환성 §3.13 결정 18 · 진행판 CVR-F3-01)

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { 결과셈, type 상태줄, type 저장화면, type 케이스줄 } from './result.js';
import { 재료셈 } from './store.js';

// 2026-12-08 운영 DB 에서 읽기 전용으로 가져온 행이다. 화면 기록 본문은 빈 창 · 장면 뿌리로만 줄였다
interface 자료 {
  기록: { url: string; name: string }[];
  빈창: string[];
  장면뿌리: Record<string, string[]>;
  화면줄: { tc_id: string; screen_url: string | null; name: string | null; open_urls: string[] }[];
  상태들: { seq: number; serial: string; model: string; name: string; state: 상태줄['state']; skip_reason: string | null }[];
  케이스들: {
    id: number; seq: number; tc_id: string; tc_name: string; status: 케이스줄['status']; failed_step: number | null; check_state: 케이스줄['checkState'];
    started: boolean; finished: boolean; message: string | null; exec_id: number | null; blocked_by: string | null; check_cap: number | null;
  }[];
  화면들: { id: number; case_run_id: number; seq: number; screen_key: string; step: number | null; status: 저장화면['status']; issues: 저장화면['issues']; before: string }[];
}

const 자료 = JSON.parse(readFileSync(new URL('./run21266.fixture.json', import.meta.url), 'utf8')) as 자료;

function 결과() {
  const 재 = 재료셈({
    기록: 자료.기록,
    빈창: new Set(자료.빈창),
    장면뿌리: new Map(Object.entries(자료.장면뿌리).map(([k, v]) => [k, new Set(v)])),
    장소: [],
    케이스: 자료.케이스들.map((c) => ({ tc_id: c.tc_id, name: c.tc_name, proc_id: null, proc_name: null, proc_seq: null })),
    화면줄: 자료.화면줄,
    장소줄: [],
  });
  const 후보 = new Map(재.후보들.map((c) => [c.tcId, c]));
  return 결과셈({
    상태들: 자료.상태들.map((d) => ({ seq: d.seq, serial: d.serial, heldSerial: null, model: d.model, name: d.name, os: null, fold: null, state: d.state, skipReason: d.skip_reason })),
    케이스들: 자료.케이스들.map((c) => ({
      id: c.id, seq: c.seq, tcId: c.tc_id, name: c.tc_name, status: c.status, failedStep: c.failed_step, checkState: c.check_state, started: c.started, startedAt: null,
      finished: c.finished, finishedAt: null, 까닭: c.message, execId: c.exec_id, blockedBy: c.blocked_by, checkCap: c.check_cap,
    })),
    화면들: 자료.화면들.map((s) => ({ id: s.id, caseRunId: s.case_run_id, seq: s.seq, key: s.screen_key, step: s.step, status: s.status, issues: s.issues, before: s.before })),
    판정들: [],
    지나는: new Map(자료.케이스들.map((c) => [c.tc_id, 후보.get(c.tc_id)?.키 ?? []])),
    화면수: new Map(),
    이름: new Map(재.전체.map((u) => [u.key, u.name])),
  });
}

describe('실행 21266 결과의 미점검 화면', () => {
  it('케이스가 화면 파일로 지나는 화면 가운데 찍히지 않은 4건만 미점검이다. 게임 여는 주소 · 같이 쓰는 뿌리의 장면 첫 화면으로 넓혀 세지 않는다', () => {
    const 셈 = 결과();
    expect(셈.rows.filter((r) => r.cells.some((c) => c.value === 'UNCHECKED')).map((r) => r.key)).toEqual([
      'game:*/BossRoomHudCanvas',
      'game:MainMenu/MainMenu UI Canvas/GuideBook',
      'game:MainMenu/MainMenu UI Canvas/PlayerCountPanel',
      'game:Tutorial',
    ]);
    expect(셈.counts.unchecked).toBe(4);
  });
});
