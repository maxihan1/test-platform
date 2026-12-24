// 가져가기에서 작성과 탐색이 서로 기다리는지, 탐색이 작성 쪽 목록 · 중단 · 삭제 · 노트 사건에 섞이지 않는지 실제 DB 로 본다 (도메인/탐색적테스트 §3.18 "섞이지 않는 곳" · "순서를 기다린다")

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { 집기 as 가져가기 } from '../authoring/agentStore.js';
import { 탐색차리기, type 탐색차림 } from './dbFixture.js';

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('탐색과 작성의 순서', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  const 끝 = (id: number, body: object) => 것.답('agent', 'POST', `/authoring/requests/${String(id)}/finish?service=XVS`, body);
  const 탐색 = async (제목 = '목표') => 것.시작([await 것.목표넣기(제목)]);

  beforeAll(async () => {
    것 = await 탐색차리기('XVS');
  });
  beforeEach(() => 것.비우기());
  afterAll(async () => {
    await 것.비우기();
    await 것.정리();
  });

  it('작성이 실행 중이면 탐색을 주지 않고, 완료되면 준다', async () => {
    const 작성 = await 것.작성넣기({ status: 'RUNNING' });
    const id = await 탐색();
    expect(await 것.집기('only')).toBeNull();
    expect(await 것.집기()).toBeNull();
    expect((await 끝(작성, { status: 'FAILED', error: '검사' }))[0]).toBe(200);
    expect(await 것.집기('only')).toMatchObject({ id, kind: 'EXPLORE' });
  });

  it('fun QA 측정과 다시 실행도 작성이라 탐색이 기다린다', async () => {
    const 측정 = await 것.작성넣기({ status: 'RUNNING', params: { funQa: true, maps: ['stage:A'], players: [1] } });
    await 탐색();
    expect(await 것.집기('only')).toBeNull();
    await 것.pool.query(`UPDATE authoring_request SET status = 'FAILED', finished_at = now() WHERE id = $1`, [측정]);
    await 것.작성넣기({ kind: 'RERUN', status: 'RUNNING', sourceId: 측정 });
    expect(await 것.집기('only')).toBeNull();
  });

  it('탐색이 실행 중이면 작성 · 다시 실행을 주지 않고, 반영 · 케이스 수정 · 그 다시 적용은 준다', async () => {
    const id = await 탐색();
    expect(await 것.집기('only')).toMatchObject({ id });
    const 원본 = await 것.작성넣기({ status: 'DONE' });
    const 작성 = await 것.작성넣기();
    const 다시 = await 것.작성넣기({ kind: 'RERUN', sourceId: 원본 });
    expect(await 것.집기('none')).toBeNull();
    const 반영 = await 것.작성넣기({ kind: 'MERGE', sourceId: 원본 });
    const 수정 = await 것.작성넣기({ kind: 'EDIT', params: { edits: [] } });
    const 다시적용 = await 것.작성넣기({ kind: 'RERUN', sourceId: 수정, params: { edits: [] } });
    const 받은것 = [];
    for (let i = 0; i < 4; i += 1) 받은것.push((await 것.집기('none'))?.id ?? null);
    expect(받은것).toEqual([반영, 수정, 다시적용, null]);

    const 기다림 = async (번호: number) => (await 것.부르기('reader', 'GET', `/authoring/requests/${String(번호)}`)).json<{ waitingExplore: number | null }>().waitingExplore;
    expect([await 기다림(작성), await 기다림(다시), await 기다림(수정), await 기다림(원본), await 기다림(id)]).toEqual([id, id, null, null, null]);
    expect((await 끝(id, { status: 'DONE' }))[0]).toBe(200);
    expect(await 기다림(작성)).toBeNull();
    expect(await 것.집기('none')).toMatchObject({ id: 작성 });
  });

  it('탐색이 대기 중이기만 하면 작성은 기다리지 않는다', async () => {
    await 탐색();
    const 작성 = await 것.작성넣기();
    expect((await 것.부르기('reader', 'GET', `/authoring/requests/${String(작성)}`)).json()).toMatchObject({ waitingExplore: null });
    expect(await 것.집기('none')).toMatchObject({ id: 작성 });
  });

  it('에이전트 둘이 같은 때에 불러도 하나만 받는다', async () => {
    for (let i = 0; i < 15; i += 1) {
      await 것.비우기();
      await 탐색();
      await 것.작성넣기();
      const 받은것 = await Promise.all([가져가기(것.앱.내것, 것.계정이름('agent'), true), 가져가기(것.앱.내것, 것.계정이름('agent'), false)]);
      expect(받은것.filter((x) => x !== null), `${String(i + 1)}번째`).toHaveLength(1);
    }
  });

  it('다른 애플리케이션은 영향을 받지 않는다', async () => {
    const id = await 탐색();
    expect(await 것.집기('only')).toMatchObject({ id });
    const 옆작성 = await 것.작성넣기({ 서비스: 것.앱.옆것 });
    expect(await 것.집기('none', 'XVSW')).toMatchObject({ id: 옆작성 });
    const 옆탐색 = await 것.시작([await 것.목표넣기('옆 목표', { 서비스: 것.앱.옆것 })], 'XVSW');
    expect(await 것.집기('only', 'XVSW')).toBeNull();
    expect(await 것.집기('only')).toBeNull();
    expect(옆탐색).toBeGreaterThan(id);
  });

  it('only 는 측정과 탐색만, none 은 그 밖만 받고 만든 순서를 지킨다', async () => {
    const 측정 = await 것.작성넣기({ params: { funQa: true, maps: ['stage:A'], players: [1] } });
    const id = await 탐색();
    const 작성 = await 것.작성넣기();
    expect(await 것.집기('only')).toMatchObject({ id: 측정 });
    await 것.pool.query(`UPDATE authoring_request SET status = 'FAILED', finished_at = now() WHERE id = $1`, [측정]);
    expect(await 것.집기('none')).toMatchObject({ id: 작성 });
    await 것.pool.query(`UPDATE authoring_request SET status = 'FAILED', finished_at = now() WHERE id = $1`, [작성]);
    expect(await 것.집기('none')).toBeNull();
    expect(await 것.집기('only')).toMatchObject({ id });
  });

  it('응답을 채우다 실패해 대기로 돌린 뒤에도 순서가 같다', async () => {
    const id = await 탐색();
    const 작성 = await 것.작성넣기();
    const { 집기되돌리기 } = await import('../authoring/agentStore.js');
    expect(await 것.집기('only')).toMatchObject({ id });
    expect(await 집기되돌리기(id, 것.계정이름('agent'))).toBe(true);
    expect(await 것.집기('none')).toMatchObject({ id: 작성 });
    expect(await 것.집기('only')).toBeNull();
    expect(await 집기되돌리기(작성, 것.계정이름('agent'))).toBe(true);
    expect(await 것.집기('only')).toMatchObject({ id });
    expect(await 것.집기('none')).toBeNull();
  });

  it('에이전트를 다시 켜 멈춘 탐색을 닫으면 작성을 준다. 닫기 전에는 계속 기다린다', async () => {
    const id = await 탐색();
    await 것.집기('only');
    const 작성 = await 것.작성넣기();
    await 것.신호끊기(id);
    expect(await 것.집기('none')).toBeNull();
    // 다시 켠 에이전트는 이 목록에서 멈춘 줄을 찾는다
    const 목록 = (await 것.부르기('agent', 'GET', '/authoring/requests?service=XVS&status=RUNNING&withNote=1')).json<{ items: { id: number; kind: string }[] }>().items;
    expect(목록).toEqual([expect.objectContaining({ id, kind: 'EXPLORE' })]);
    expect((await 끝(id, { status: 'STOPPED', stopReason: 'AGENT_RESTART' }))[0]).toBe(200);
    expect(await 것.집기('none')).toMatchObject({ id: 작성 });
  });

  it('Issue Bunker 를 연결하지 않은 프로젝트여도 일 키를 준다', async () => {
    await 탐색();
    expect((await 것.집기('only'))?.mcpKey).toMatch(/^mcj_/);
  });

  it('작성 목록 · 결정 목록에 나오지 않고, 알림에는 탐색 줄 하나로만 나오고, 노트 사건도 만들지 않는다', async () => {
    const 사건수 = async () => Number((await 것.pool.query<{ n: string }>('SELECT count(*) AS n FROM project_note_event WHERE project_id = $1', [것.프로젝트])).rows[0]!.n);
    const 전 = await 사건수();
    const 섞였나 = async (id: number) => {
      const 목록 = (await 것.부르기('writer', 'GET', '/authoring/requests?service=XVS')).json<{ total: number }>().total;
      const 결정 = (await 것.부르기('writer', 'GET', '/authoring/decisions?service=XVS')).body;
      const 알림 = (await 것.부르기('writer', 'GET', '/notifications')).json<{ running: { requestId?: number; title: string }[]; recent: { requestId?: number; title: string }[] }>();
      return [목록, 결정.includes(String(id)), [...알림.running, ...알림.recent].filter((x) => x.requestId === id).map((x) => x.title)];
    };
    for (const 닫기 of [{ status: 'DONE' }, { status: 'FAILED', error: '검사' }, { status: 'STOPPED', stopReason: 'LIMIT' }]) {
      const id = await 탐색();
      expect(await 섞였나(id)).toEqual([0, false, ['탐색적 테스트']]);
      await 것.집기('only');
      expect(await 섞였나(id)).toEqual([0, false, ['탐색적 테스트']]);
      expect((await 끝(id, 닫기))[0]).toBe(200);
      expect(await 섞였나(id)).toEqual([0, false, ['탐색적 테스트']]);
    }
    expect(await 사건수()).toBe(전);
  });

  it('작성의 중단 · 삭제 · 다시 실행 · 반영 통로는 탐색을 받지 않고, 상세도 그 버튼을 열지 않는다', async () => {
    const id = await 탐색();
    expect(await 것.답('writer', 'POST', `/authoring/requests/${String(id)}/stop`)).toEqual([409, 'NOT_STOPPABLE']);
    expect((await 것.부르기('writer', 'GET', `/authoring/requests/${String(id)}`)).json()).toMatchObject({ canStop: false, canDiscard: false, expected: null });
    await 것.집기('only');
    expect(await 것.답('writer', 'POST', `/authoring/requests/${String(id)}/stop`)).toEqual([409, 'NOT_STOPPABLE']);
    await 끝(id, { status: 'DONE' });
    expect(await 것.답('writer', 'POST', `/authoring/requests/${String(id)}/discard`)).toEqual([409, 'NOT_DISCARDABLE']);
    expect((await 것.부르기('writer', 'GET', `/authoring/requests/${String(id)}`)).json()).toMatchObject({ canDiscard: false, canResume: false });
    expect(await 것.답('writer', 'POST', '/authoring/requests?service=XVS', { kind: 'RERUN', sourceId: id })).toEqual([400, 'BAD_KIND']);
    expect(await 것.답('writer', 'POST', '/authoring/requests?service=XVS', { kind: 'AUTHOR', continueFrom: id })).toEqual([400, 'BAD_KIND']);
  });

  it('finish 에 result 나 PR 주소가 실리면 거절하고 탐색은 실행 중으로 남는다', async () => {
    const id = await 탐색();
    await 것.집기('only');
    expect(await 끝(id, { status: 'DONE', result: {} })).toEqual([400, 'BAD_RESULT']);
    expect((await 것.상세(id)).status).toBe('RUNNING');
  });

  it('세션 사이라 childRunning 이 거짓이어도 중단 요청을 신호가 알려 준다', async () => {
    const id = await 탐색();
    await 것.집기('only');
    const 신호 = async (progress?: object) => (await 것.부르기('agent', 'PATCH', `/authoring/requests/${String(id)}/stage`, { stage: '빈 PC 기다리기', ...(progress === undefined ? {} : { progress }) })).json<{ stop: boolean }>().stop;
    const 진척 = { childRunning: false, elapsedSec: 1, limitSec: 3600, caseFiles: 0, tokens: 0 };
    expect(await 신호(진척)).toBe(false);
    expect((await 것.부르기('writer', 'POST', `/explore/runs/${String(id)}/stop`)).json()).toEqual({ status: 'RUNNING' });
    expect([await 신호(진척), await 신호()]).toEqual([true, true]);
  });
});
