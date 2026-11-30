// 남은 요구로 이어 작성 — 원본의 입력 자료를 복사해 새 작성 요청을 줄에 세운다 (SPEC 도메인/작성 §3.6 「★ 원장」 「남은 요구로 이어 작성」 · §7)

import { readdirSync, statSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 자료폴더 } from './assets.js';
import { type 판, 판차리기, 셈있음 } from './continue-fixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('이어 작성 — 자료 복사 · 줄 세우기', () => {
  let 판: 판;

  beforeAll(async () => {
    판 = await 판차리기('XWQ');
  });

  beforeEach(async () => {
    await 판.치우기();
  });

  afterAll(async () => {
    await 판.닫기();
  });

  const 행 = async (id: number) => {
    const { pool } = await import('../db/index.js');
    return (
      await pool.query(
        `SELECT kind, status, source_id, continue_from, compare, env, start_url, params, spec_text FROM authoring_request WHERE id = $1`,
        [id],
      )
    ).rows[0] as Record<string, unknown>;
  };

  it('새 작성 요청이 원본을 물려받아 곧장 줄에 선다 — 자기가 뿌리다', async () => {
    const { 뿌리 } = await 판.원본({ coverage: 셈있음, compare: true, params: { 값: 1 }, specText: '옛 본문' });
    const 답 = await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 });
    expect(답.statusCode).toBe(201);
    const id = 답.json<{ id: number }>().id;
    expect(await 행(id)).toEqual({
      kind: 'AUTHOR',
      status: 'PENDING',
      source_id: null,
      continue_from: String(뿌리),
      compare: true,
      env: 'qa',
      start_url: 'https://qa.xwq.test/start',
      params: { 값: 1 },
      spec_text: '옛 본문',
    });
    const 몸 = await 판.상세(id);
    expect(몸.rootId).toBe(id);
    expect(몸.continueFrom).toBe(뿌리);
  });

  it('남은 요구가 없어도 「다음에 작성」한 보류가 있으면 서고 그 tcId 를 params.heldLater 로 싣는다', async () => {
    const 누가 = { by: 'xcont', at: '2026-11-30T00:00:00.000Z' };
    const { 뿌리 } = await 판.원본({
      coverage: { ...셈있음, cased: 3, excluded: {}, missing: [], later: [] },
      params: { 값: 1, heldLater: ['XWQ-FN-009'] },
      heldInput: { 'XWQ-FN-002': { removed: true, later: true, ...누가 }, 'XWQ-FN-003': { removed: true, ...누가 }, 'XWQ-FN-001': { removed: true, later: true, ...누가 } },
    });
    const 답 = await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 });
    expect(답.statusCode).toBe(201);
    expect((await 행(답.json<{ id: number }>().id)).params).toEqual({ 값: 1, heldLater: ['XWQ-FN-001', 'XWQ-FN-002'] });
    expect(await 판.상세(뿌리)).toMatchObject({ canContinue: false });
  });

  it('입력 자료가 없는 화면 대조(화면만) 원본도 「다음에 작성」 보류가 있으면 선다 · 없으면 NOTHING_LEFT', async () => {
    const 누가 = { by: 'xcont', at: '2026-11-30T00:00:00.000Z' };
    const 셈 = { ...셈있음, cased: 3, excluded: {}, missing: [], later: [] };
    const { 뿌리: 없음 } = await 판.원본({ coverage: 셈, compare: true, 자료: [] });
    expect((await 판.이어작성({ kind: 'AUTHOR', continueFrom: 없음 })).json()).toMatchObject({ error: 'NOTHING_LEFT' });
    await 판.치우기();
    const { 뿌리 } = await 판.원본({ coverage: 셈, compare: true, 자료: [], heldInput: { 'XWQ-FN-002': { removed: true, later: true, ...누가 } } });
    const 답 = await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 });
    expect(답.statusCode).toBe(201);
    expect(await 행(답.json<{ id: number }>().id)).toMatchObject({ status: 'PENDING', compare: true, params: { heldLater: ['XWQ-FN-002'] } });
  });

  it('입력 자료(파일 · 피그마)만 새 번호로 복사되고 파일 바이트가 같다 — 표시 사본은 안 온다', async () => {
    const { 뿌리, 자료 } = await 판.원본({ coverage: 셈있음, 자료: ['FILE', 'FIGMA', 'FILE'] });
    const id = (await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 })).json<{ id: number }>().id;
    const 새자료 = (await 판.상세(id)).assets as { id: number; kind: string; name: string; role: string; figmaUrl: string | null }[];
    expect(새자료.map((a) => [a.kind, a.name, a.role, a.figmaUrl])).toEqual([
      ['FILE', '기획서0.docx', 'INPUT', null],
      ['FIGMA', 'https://www.figma.com/design/Key1/', 'INPUT', 'https://www.figma.com/design/Key1/'],
      ['FILE', '기획서2.docx', 'INPUT', null],
    ]);
    expect(새자료.every((a) => !자료.includes(a.id))).toBe(true);
    for (const [i, a] of 새자료.entries()) {
      if (a.kind !== 'FILE') continue;
      expect(await readFile(join(자료폴더(id), `${String(a.id)}.docx`), 'utf8')).toBe(`본문${String(i)}`);
      const 받음 = await 판.app.inject({ method: 'GET', url: `/api/authoring/requests/${String(id)}/assets/${String(a.id)}` });
      expect(받음.statusCode).toBe(200);
      expect(받음.body).toBe(`본문${String(i)}`);
    }
  });

  it('동시에 둘을 누르면 하나만 선다', async () => {
    const { 뿌리 } = await 판.원본({ coverage: 셈있음 });
    const 답들 = await Promise.all([1, 2].map(() => 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 })));
    expect(답들.map((d) => d.statusCode).sort()).toEqual([201, 409]);
    expect(답들.find((d) => d.statusCode === 409)?.json()).toEqual({ error: 'ALREADY_CONTINUED' });
  });

  it('파일 복사가 실패하면 500 이고 새 요청 · 자료 행이 남지 않아 다시 누를 수 있다', async () => {
    const { pool } = await import('../db/index.js');
    const { 뿌리, 자료 } = await 판.원본({ coverage: 셈있음 });
    const 파일 = join(자료폴더(뿌리), `${String(자료[0])}.docx`);
    await rm(파일);
    const 폴더들 = () => readdirSync(join(자료폴더(뿌리), '..')).sort();
    const 앞 = 폴더들();
    const 답 = await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 });
    expect(답.statusCode).toBe(500);
    expect(폴더들()).toEqual(앞);
    const 남음 = await pool.query('SELECT 1 FROM authoring_request WHERE continue_from = $1', [뿌리]);
    expect(남음.rowCount).toBe(0);
    await writeFile(파일, '본문0');
    expect((await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 })).statusCode).toBe(201);
  });

  it('파일은 하드링크로 옮긴다 — 누르고 멈추고 폐기하기를 되풀이해도 디스크가 두 벌로 늘지 않는다', async () => {
    const { 뿌리, 자료 } = await 판.원본({ coverage: 셈있음 });
    const id = (await 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 })).json<{ id: number }>().id;
    const 새자료 = (await 판.상세(id)).assets as { id: number }[];
    const 옛 = statSync(join(자료폴더(뿌리), `${String(자료[0])}.docx`));
    const 새 = statSync(join(자료폴더(id), `${String(새자료[0]!.id)}.docx`));
    expect(새.ino).toBe(옛.ino);
  });

  it('서로 다른 원본 열둘을 한꺼번에 눌러도 서버가 서지 않고 하나만 선다 — 잠금 안에서 풀 연결을 또 잡지 않는다', async () => {
    const 원본들 = await Promise.all(Array.from({ length: 12 }, () => 판.원본({ coverage: 셈있음 })));
    const 답들 = await Promise.all(원본들.map(({ 뿌리 }) => 판.이어작성({ kind: 'AUTHOR', continueFrom: 뿌리 })));
    const 선것 = 답들.filter((d) => d.statusCode === 201).map((d) => d.json<{ id: number }>().id);
    expect(선것).toHaveLength(1);
    expect(답들.filter((d) => d.statusCode !== 201).map((d) => d.json())).toEqual(Array(11).fill({ error: 'AUTHORING_OPEN', detail: 선것 }));
    const { pool } = await import('../db/index.js');
    const 초안 = await pool.query("SELECT 1 FROM authoring_request WHERE service_id = $1 AND status = 'DRAFT'", [판.서비스]);
    expect(초안.rowCount).toBe(0);
  }, 20_000);
});

