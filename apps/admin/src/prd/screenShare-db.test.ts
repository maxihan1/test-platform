// 화면 기록을 내려보낼 때 거르기 · 같은 프로젝트 같은 사이트 로그아웃 기록 빌리기 · 낡은 기록 지우기 (도메인/작성 §3.6 「바뀐 화면만 다시 훑는다」 · 2026-11-30 AIM-F7-01)
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { db } from '../settings/store.js';
import { 다봄, 화면들 } from './screens.js';

const 연결 = process.env.DATABASE_URL;
const 접두사들 = ['XHH', 'XHHB', 'XHHC'] as const;
const 사이트 = 'https://qa.xhh.test';

describe.skipIf(연결 === undefined)('화면 기록 내려보내기 · 낡은 기록 지우기', () => {
  let 번호: Record<(typeof 접두사들)[number], number>;

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => (await (await db()).query<T & Record<string, unknown>>(sql, 값));
  const 넣기 = (서비스: number, env: string, state: string, url: string, 주소: string, 며칠전: number) =>
    q(
      `INSERT INTO screen_record (service_id, env, state, url, name, text_fp, struct_fp, record, crawled_at)
       VALUES ($1, $2, $3, $4, $4, 'aaaa', 'bbbb', $5, now() - ($6 || ' days')::interval)`,
      [서비스, env, state, url, `# ${주소}\n본문`, String(며칠전)],
    );
  const 열쇠들 = async (서비스: number, env: string) => (await 화면들(서비스, env)).screens.map((x) => `${x.state} ${x.url}`).sort();
  const 치우기 = async () => {
    const ids = Object.values(번호 ?? {});
    for (const 표 of ['screen_found', 'screen_link', 'screen_record', 'service_env']) await q(`DELETE FROM ${표} WHERE service_id = ANY($1::bigint[])`, [ids]);
  };

  beforeAll(async () => {
    번호 = { XHH: 0, XHHB: 0, XHHC: 0 };
    for (const 접두 of 접두사들) {
      const 같은프로젝트 = 접두 === 'XHHB' ? ', (SELECT project_id FROM service WHERE prefix = \'XHH\')' : '';
      const r = await q<{ id: string }>(
        `INSERT INTO service (prefix, name, color, tests_repo, tests_dir${접두 === 'XHHB' ? ', project_id' : ''})
         VALUES ($1, $2, '#3A5FCD', '', 'xhh'${같은프로젝트}) ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
        [접두, `${접두} 화면 기록 거르기 검사용`],
      );
      번호[접두] = Number(r.rows[0]!.id);
    }
  });

  beforeEach(async () => {
    await 치우기();
    for (const id of Object.values(번호)) await q(`INSERT INTO service_env (service_id, env, base_url) VALUES ($1, 'qa', $2)`, [id, 사이트]);
  });

  afterAll(async () => {
    await 치우기();
    await q('DELETE FROM service WHERE id = ANY($1::bigint[])', [Object.values(번호)]);
  });

  it('옛 서버 기록은 내리지 않고, 같은 프로젝트 같은 사이트 로그아웃 기록은 빌린 표시를 달아 빌려 오되 다른 프로젝트 · 로그인 기록은 안 온다', async () => {
    const 나 = 번호.XHH;
    await 넣기(나, 'qa', '로그아웃', '/', `${사이트}/`, 3);
    await 넣기(나, 'qa', '로그아웃', '/old', `${사이트}/old`, 40);
    await 넣기(나, 'qa', '로그아웃', '/gone', 'http://demo:3002/gone', 3);
    await 넣기(번호.XHHB, 'qa', '로그아웃', '/', `${사이트}/`, 1);
    await 넣기(번호.XHHB, 'qa', '로그아웃', '/faq', `${사이트}/faq`, 2);
    await 넣기(번호.XHHB, 'qa', '로그인:일반 회원', '/my', `${사이트}/my`, 2);
    await 넣기(번호.XHHC, 'qa', '로그아웃', '/other', `${사이트}/other`, 2);
    expect(await 열쇠들(나, 'qa')).toEqual(['로그아웃 /', '로그아웃 /faq', '로그아웃 /old']);
    const 받은 = (await 화면들(나, 'qa')).screens;
    const 내것 = 받은.find((x) => x.url === '/')!;
    expect(Date.now() - Date.parse(내것.crawledAt)).toBeGreaterThan(2 * 86_400_000);
    expect(받은.map((x) => `${x.url} ${x.shared === true ? '빌림' : '내것'}`)).toEqual(['/ 내것', '/faq 빌림', '/old 내것']);
  });

  it('done 이 이제 없는 대상 서버의 기록과 옛 서버 주소로 훑은 기록을 그 화면 연결 · 찾은 화면과 같이 지운다 — 남의 서비스는 그대로다', async () => {
    const 나 = 번호.XHH;
    await 넣기(나, 'qa', '로그아웃', '/', `${사이트}/`, 3);
    await 넣기(나, 'qa', '로그아웃', '/gone', 'http://demo:3002/gone', 60);
    await 넣기(나, 'prod', '로그아웃', '/', 'https://prod.xhh.test/', 60);
    await 넣기(번호.XHHB, 'qa', '로그아웃', '/faq', `${사이트}/faq`, 2);
    await 넣기(번호.XHHB, 'old', '로그아웃', '/x', 'http://demo:3002/x', 2);
    await q(`INSERT INTO screen_link (service_id, env, state, from_url, to_url, via) VALUES ($1, 'qa', '로그아웃', '/gone', '/', '링크'), ($1, 'qa', '로그아웃', '/', '/gone', '링크')`, [나]);
    await q(`INSERT INTO screen_found (service_id, env, state, url, name) VALUES ($1, 'qa', '로그아웃', '/gone', 'g'), ($1, 'prod', '로그아웃', '/', 'p'), ($1, 'qa', '로그아웃', '/', 'h')`, [나]);

    expect((await 다봄(나, 'qa', [], [])).deleted).toBe(0);
    expect((await q('SELECT env, url FROM screen_record WHERE service_id = $1 ORDER BY env, url', [나])).rows).toEqual([{ env: 'qa', url: '/' }]);
    expect((await q('SELECT from_url FROM screen_link WHERE service_id = $1', [나])).rows).toEqual([{ from_url: '/' }]);
    expect((await q('SELECT env, url FROM screen_found WHERE service_id = $1 ORDER BY env, url', [나])).rows).toEqual([{ env: 'qa', url: '/' }]);
    expect((await q('SELECT count(*)::int AS n FROM screen_record WHERE service_id = $1', [번호.XHHB])).rows).toEqual([{ n: 2 }]);
  });

  it('대상 서버 줄이 없는 요청은 낡았는지 몰라 아무것도 안 지운다', async () => {
    const 나 = 번호.XHH;
    await q('DELETE FROM service_env WHERE service_id = $1', [나]);
    await 넣기(나, 'qa', '로그아웃', '/', 'http://demo:3002/', 60);
    await 다봄(나, 'qa', [], []);
    expect((await q('SELECT count(*)::int AS n FROM screen_record WHERE service_id = $1', [나])).rows).toEqual([{ n: 1 }]);
  });
});
