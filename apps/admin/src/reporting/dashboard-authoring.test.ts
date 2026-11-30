// Grafana 「작성 현황」 두 패널과 대시보드 계정의 칸 단위 권한을 본다 (도메인/리포팅 §8.5 · 데이터모델 「대시보드 칸 권한」)
// CI에는 postgres가 없을 수 있다. 실접속 검사는 DATABASE_URL이 있을 때만 돈다

import { readFileSync } from 'node:fs';

import { Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

type 패널 = { title: string; targets: { rawSql: string }[] };

const 대시보드 = JSON.parse(
  readFileSync(
    new URL('../../../../infra/grafana/provisioning/dashboards/test-platform.json', import.meta.url),
    'utf8',
  ),
) as { panels: 패널[] };

const 연결 = process.env.DATABASE_URL;

function 읽기전용주소(원본: string): string {
  const 주소 = new URL(원본);
  주소.username = 'grafana_ro';
  주소.password = 'grafana_ro';
  return 주소.toString();
}

function 패널SQL(제목: string): string {
  const 패널 = 대시보드.panels.find((p) => p.title === 제목);
  if (패널 === undefined) throw new Error(`패널 없음: ${제목}`);
  return 패널.targets[0]!.rawSql;
}

describe('작성 토큰 패널의 중단 이유 글', () => {
  it('작성 중 끊김 · 올리기 거절도 사람 말로 가른다 — 모르는 이유는 빈 글이 되어 줄이 뭉개진다', () => {
    const sql = 패널SQL('작성 토큰');
    expect(sql).toContain("WHEN 'CRASH' THEN '작성 중 끊김'");
    expect(sql).toContain("WHEN 'REJECTED' THEN '업로드 거절'");
  });
});

describe.skipIf(연결 === undefined)('Grafana 작성 현황', () => {
  let pool: Pool;
  let 읽기전용: Client;
  let 서비스id: number;

  const 치우기 = async () => {
    await pool.query(
      "DELETE FROM authoring_request WHERE service_id IN (SELECT id FROM service WHERE prefix IN ('XDH', 'XDHOFF'))",
    );
    await pool.query("DELETE FROM service WHERE prefix IN ('XDH', 'XDHOFF')");
  };

  beforeAll(async () => {
    pool = new Pool({ connectionString: 연결 });
    읽기전용 = new Client({ connectionString: 읽기전용주소(연결 as string) });
    await 읽기전용.connect();
    await 치우기();

    const 서비스 = await pool.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, is_active)
       VALUES ('XDH', 'XDH 작성 현황', '#000000', 'https://xdh.example.com', 'tests', true),
              ('XDHOFF', 'XDH 내린 서비스', '#000000', 'https://xdh.example.com', 'tests', false)
       RETURNING id`,
    );
    서비스id = Number(서비스.rows[0]!.id);

    const 요청 = async (
      종류: 'AUTHOR' | 'RERUN',
      상태: 'DONE' | 'FAILED' | 'STOPPED',
      대조: boolean,
      만든때: string,
      집은때: string,
      끝난때: string,
      원본: number | null = null,
      이유: 'USER' | 'TIMEOUT' | null = null,
    ) => {
      const r = await pool.query<{ id: string }>(
        `INSERT INTO authoring_request (service_id, kind, source_id, spec_text, requested_by, requested_by_name, status,
                                        compare, env, created_at, started_at, finished_at, stop_reason, stopped_by)
         VALUES ($1, $2, $3, '기획서 비밀 본문', 'tester', '시험자', $4, $5, CASE WHEN $5 THEN 'qa' END,
                 now() - $6::interval, now() - $7::interval, now() - $8::interval,
                 $9::text, CASE WHEN $9::text = 'USER' THEN 'tester' WHEN $9::text IS NOT NULL THEN 'system' END)
         RETURNING id`,
        [서비스id, 종류, 원본, 상태, 대조, 만든때, 집은때, 끝난때, 이유],
      );
      return Number(r.rows[0]!.id);
    };

    const 첫 = await 요청('AUTHOR', 'DONE', false, '2 days', '2 days - 10 minutes', '2 days - 40 minutes');
    const 둘째 = await 요청('AUTHOR', 'DONE', false, '2 days', '2 days - 10 minutes', '2 days - 70 minutes');
    await 요청('AUTHOR', 'DONE', false, '2 days', '2 days - 10 minutes', '2 days - 100 minutes');
    await 요청('AUTHOR', 'DONE', false, '31 days', '29 days 60 minutes', '29 days');
    const 대조 = await 요청('AUTHOR', 'DONE', true, '1 day', '1 day - 20 minutes', '1 day - 260 minutes');
    const 실패 = await 요청('AUTHOR', 'FAILED', false, '1 day', '1 day - 5 minutes', '1 day - 65 minutes');
    const 재실행 = await 요청('RERUN', 'DONE', false, '1 day', '1 day - 5 minutes', '1 day - 600 minutes', 첫);
    const 옛것 = await 요청('AUTHOR', 'DONE', false, '41 days', '41 days - 5 minutes', '40 days');
    const 재실행실패 = await 요청('RERUN', 'FAILED', false, '1 day', '1 day - 5 minutes', '1 day - 30 minutes', 첫);
    const 시간초과 = await 요청('AUTHOR', 'STOPPED', false, '1 day', '1 day - 5 minutes', '1 day - 65 minutes', null, 'TIMEOUT');
    const 멈춤 = await 요청('AUTHOR', 'STOPPED', false, '1 day', '1 day - 5 minutes', '1 day - 15 minutes', null, 'USER');
    const 펀 = await 요청('AUTHOR', 'DONE', false, '1 day', '1 day - 5 minutes', '1 day - 365 minutes');
    const 다시펀 = await 요청('RERUN', 'DONE', false, '1 day', '1 day - 5 minutes', '1 day - 125 minutes', 펀);
    await pool.query(`UPDATE authoring_request SET params = '{"funQa":true}' WHERE id = ANY($1)`, [[펀, 다시펀]]);

    const 사용량 = [
      [첫, 100, 50, 1000, 200, false, 1.0],
      [둘째, 300, 100, 3000, 0, false, 2.0],
      [실패, 40, 10, 400, 0, true, null],
      [재실행, 10, 5, 0, 0, false, 0.1],
      [옛것, 9000, 9000, 9000, 9000, false, 99],
      [대조, 1000, 1000, 0, 0, false, 5],
      [재실행실패, 7, 3, 0, 0, false, 0.05],
      [시간초과, 60, 20, 0, 0, true, null],
      [멈춤, 4, 1, 0, 0, false, 0.01],
      [펀, 400, 100, 0, 0, false, 1],
      [다시펀, 600, 200, 0, 0, false, 1],
    ] as const;
    for (const [id, 입력, 출력, 캐시읽기, 캐시쓰기, 끊김, 비용] of 사용량) {
      await pool.query(
        `UPDATE authoring_request SET tokens_input = $2, tokens_output = $3, tokens_cache_read = $4,
                tokens_cache_write = $5, tokens_partial = $6, cost_usd = $7, tokens_model = 'claude-opus-5-5'
          WHERE id = $1`,
        [id, 입력, 출력, 캐시읽기, 캐시쓰기, 끊김, 비용],
      );
    }
  });

  afterAll(async () => {
    await 치우기();
    await pool.end();
    await 읽기전용.end();
  });

  describe('칸 단위 권한', () => {
    it.each([
      'SELECT id, name FROM service LIMIT 1',
      'SELECT id, service_id, kind, status, compare, created_at, started_at, finished_at, stop_reason FROM authoring_request LIMIT 1',
    ])('연 칸은 읽힌다 — %s', async (sql) => {
      await expect(읽기전용.query(sql)).resolves.toBeDefined();
    });

    it.each([
      'SELECT prefix FROM service LIMIT 1',
      'SELECT is_active FROM service LIMIT 1',
      'SELECT tokens_model FROM authoring_request LIMIT 1',
    ])('어느 패널도 안 읽는 칸은 거둔다 — %s', async (sql) => {
      await expect(읽기전용.query(sql)).rejects.toThrow(/permission denied/);
    });

    it('test_case 는 어느 칸도 읽지 못한다 — 남은 패널이 안 읽는다', async () => {
      const r = await pool.query<{ 읽나: boolean }>(
        "SELECT has_any_column_privilege('grafana_ro', 'test_case', 'SELECT') AS \"읽나\"",
      );
      expect(r.rows[0]!.읽나).toBe(false);
    });

    it.each([
      'SELECT spec_text FROM authoring_request LIMIT 1',
      'SELECT test_source FROM authoring_request LIMIT 1',
      'SELECT slack_webhook FROM service LIMIT 1',
      'SELECT figma_token FROM service LIMIT 1',
      'SELECT name FROM test_case LIMIT 1',
      'SELECT login_password FROM service_env LIMIT 1',
    ])('기획서 본문·비밀값은 거부된다 — %s', async (sql) => {
      await expect(읽기전용.query(sql)).rejects.toThrow(/permission denied/);
    });
  });

  describe('작성 소요 시간', () => {
    const 줄 = async (방식: string) =>
      (await 읽기전용.query<Record<string, string | number>>(패널SQL('작성 소요 시간'))).rows.find(
        (r) => r['애플리케이션'] === 'XDH 작성 현황' && r['방식'] === 방식,
      );

    it('보통 요청 — 끝난 시각 30일 안의 처음 작성만 세고 대기·작업을 갈라 분으로 낸다', async () => {
      const 보통 = await 줄('보통');
      expect(보통).toBeDefined();
      expect(Number(보통!['완료'])).toBe(4);
      expect(Number(보통!['실패'])).toBe(1);
      expect(Number(보통!['중단'])).toBe(2);
      expect(Number(보통!['대기 중간값 (분)'])).toBe(10);
      expect(Number(보통!['작업 중간값 (분)'])).toBe(60);
      expect(Number(보통!['작업 최대 (분)'])).toBe(90);
    });

    it('화면과 대조한 요청은 따로 한 줄이다', async () => {
      const 대조 = await 줄('화면과 대조');
      expect(대조).toBeDefined();
      expect(Number(대조!['완료'])).toBe(1);
      expect(Number(대조!['실패'])).toBe(0);
      expect(Number(대조!['대기 중간값 (분)'])).toBe(20);
      expect(Number(대조!['작업 중간값 (분)'])).toBe(240);
    });

    it('재실행은 보통 줄에 섞지 않고 따로 한 줄이다 (PRD-F9-23)', async () => {
      const 재실행 = await 줄('다시 실행');
      expect(재실행).toBeDefined();
      expect(Number(재실행!['완료'])).toBe(1);
      expect(Number(재실행!['실패'])).toBe(1);
      expect(Number(재실행!['대기 중간값 (분)'])).toBe(5);
      expect(Number(재실행!['작업 중간값 (분)'])).toBe(595);
    });
  });

  describe('fun QA', () => {
    it('fun QA 와 그 다시 실행은 보통 · 다시 실행 줄에 섞지 않고 소요 시간 · 토큰 모두 fun QA 한 줄이다', async () => {
      const 시간 = (await 읽기전용.query<Record<string, string | number>>(패널SQL('작성 소요 시간'))).rows.find(
        (r) => r['애플리케이션'] === 'XDH 작성 현황' && r['방식'] === 'fun QA',
      );
      expect(Number(시간!['완료'])).toBe(2);
      expect(Number(시간!['작업 중간값 (분)'])).toBe(240);
      const 토큰 = (await 읽기전용.query<Record<string, string | number | null>>(패널SQL('작성 토큰'))).rows.find(
        (r) => r['애플리케이션'] === 'XDH 작성 현황' && r['방식'] === 'fun QA' && r['결과'] === '완료',
      );
      expect([Number(토큰!['실행 수']), Number(토큰!['입력 합계']), Number(토큰!['출력 합계'])]).toEqual([2, 1000, 300]);
    });
  });

  describe('작성 토큰', () => {
    const 줄 = async (방식: string, 결과: string) =>
      (await 읽기전용.query<Record<string, string | number | null>>(패널SQL('작성 토큰'))).rows.find(
        (r) => r['애플리케이션'] === 'XDH 작성 현황' && r['방식'] === 방식 && r['결과'] === 결과,
      );

    it('보통·성공 — 사용량을 알린 실행만 세고 입력 · 출력 · 캐시 읽기 · 캐시 쓰기를 따로 낸다', async () => {
      const 보통 = await 줄('보통', '완료');
      expect(보통).toBeDefined();
      expect(Number(보통!['실행 수'])).toBe(2);
      expect(Number(보통!['입력 중간값'])).toBe(200);
      expect(Number(보통!['출력 중간값'])).toBe(75);
      expect(Number(보통!['캐시 읽기 중간값'])).toBe(2000);
      expect(Number(보통!['캐시 쓰기 중간값'])).toBe(100);
      expect(Number(보통!['입력 합계'])).toBe(400);
      expect(Number(보통!['출력 합계'])).toBe(150);
      expect(Number(보통!['캐시 읽기 합계'])).toBe(4000);
      expect(Number(보통!['캐시 쓰기 합계'])).toBe(200);
      expect(Number(보통!['API 환산 (청구 아님) 합계'])).toBe(3);
      expect(Number(보통!['비용 있는 실행'])).toBe(2);
    });

    it('끊긴 실행은 끊김 줄 — 비용이 없어 비용 있는 실행이 0 이다', async () => {
      const 끊김 = await 줄('보통', '끊김');
      expect(끊김).toBeDefined();
      expect(Number(끊김!['실행 수'])).toBe(1);
      expect(Number(끊김!['입력 합계'])).toBe(40);
      expect(Number(끊김!['출력 합계'])).toBe(10);
      expect(Number(끊김!['캐시 읽기 합계'])).toBe(400);
      expect(Number(끊김!['캐시 쓰기 합계'])).toBe(0);
      expect(Number(끊김!['비용 있는 실행'])).toBe(0);
    });

    it('재실행은 따로 한 줄이고 30일 전에 끝난 실행은 세지 않는다', async () => {
      const 다시 = await 줄('다시 실행', '완료');
      expect(다시).toBeDefined();
      expect(Number(다시!['입력 합계'])).toBe(10);
      expect(Number(다시!['출력 합계'])).toBe(5);
      const 전부 = (await 읽기전용.query<Record<string, string>>(패널SQL('작성 토큰'))).rows.filter(
        (r) => r['애플리케이션'] === 'XDH 작성 현황',
      );
      const 합 = (칸: string) => 전부.reduce((n, r) => n + Number(r[칸]), 0);
      expect(합('입력 합계')).toBe(100 + 300 + 40 + 10 + 1000 + 7 + 60 + 4 + 400 + 600);
      expect(합('출력 합계')).toBe(50 + 100 + 10 + 5 + 1000 + 3 + 20 + 1 + 100 + 200);
      expect(합('캐시 읽기 합계')).toBe(1000 + 3000 + 400);
      expect(합('캐시 쓰기 합계')).toBe(200);
    });

    it('대조는 방식이 따로고, 끊기지 않은 실패는 그 밖 실패다', async () => {
      expect(Number((await 줄('화면과 대조', '완료'))!['입력 합계'])).toBe(1000);
      expect(Number((await 줄('다시 실행', '그 밖 실패'))!['입력 합계'])).toBe(7);
      expect(Number((await 줄('다시 실행', '그 밖 실패'))!['출력 합계'])).toBe(3);
    });

    it('중단은 끊김보다 먼저 이유별로 가른다 — 끊긴 시간초과도 끊김 줄에 들지 않는다', async () => {
      expect(Number((await 줄('보통', '중단 · 시간초과'))!['입력 합계'])).toBe(60);
      expect(Number((await 줄('보통', '중단 · 사용자'))!['출력 합계'])).toBe(1);
      expect(Number((await 줄('보통', '끊김'))!['실행 수'])).toBe(1);
    });
  });
});
