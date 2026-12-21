// @vitest-environment jsdom
// 반영 실패 글의 종류 나누기와 그 밖의 글에 다시 반영부터 권하는 안내를 검사한다 (DESIGN.md "반영 실패 칸" · 2026-12-19 AHI-F2-08)
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthoringRun } from './api.js';
import { AuthoringMergeFailed, 반영실패까닭of } from './AuthoringMergeFailed.js';

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return { ...진짜, api: { createAuthoringRequest: vi.fn(() => Promise.resolve({ id: 9 })) } };
});

afterEach(cleanup);

const 반영실패 = (error: string): AuthoringRun => ({
  id: 8,
  kind: 'MERGE',
  resumeFrom: null,
  status: 'FAILED',
  stopReason: null,
  error,
  createdAt: '2026-12-19T05:00:00.000Z',
  startedAt: null,
  finishedAt: null,
  caseFiles: null,
  tokens: null,
  prUrl: null,
});

describe('반영 실패 글의 종류', () => {
  it('반영 충돌 · 닫힌 PR · 에이전트가 다시 작성하라고 한 글만 같은 자료로 다시 작성을 권한다', () => {
    expect(반영실패까닭of('반영이 안 됐다 (OPEN): merge conflict')).toBe('CLASH');
    expect(반영실패까닭of('PR 이 열려 있지 않다 (CLOSED)')).toBe('CLASH');
    expect(반영실패까닭of('tests/pay/a.spec.ts 에서 procId PAY-TP-001 를 못 찾았다 — 다시 작성한다')).toBe('CLASH');
    expect(반영실패까닭of('중복 케이스 파일이 작업 폴더에 없거나 보통 파일이 아니다 — tests/pay/a.spec.ts')).toBe('CLASH');
  });

  it('다시 반영해도 같은 자리에서 거절되는 글도 같은 자료로 다시 작성을 권한다', () => {
    expect(반영실패까닭of('원본 요청 번호가 없다 — 어느 PR 인지 확인할 수 없다')).toBe('CLASH');
    expect(반영실패까닭of('이 PR 은 에이전트가 올린 author-16842 가 아니다 (feature-x) — 병합하지 않는다')).toBe('CLASH');
    expect(반영실패까닭of('이 PR 은 케이스만 바꾼 것이 아니다 — 맥은 병합하지 않는다')).toBe('CLASH');
    expect(반영실패까닭of('반영할 검토용 PR 주소가 없다')).toBe('CLASH');
    expect(반영실패까닭of('반영할 대상 서버가 없다')).toBe('CLASH');
    expect(반영실패까닭of('시작 주소가 대상 서버와 어긋난다(도메인·포트) — 설정이 바뀌었으면 새 요청으로 넣어라')).toBe('CLASH');
    expect(반영실패까닭of('대상 서버 stage 가 운영 서버로 체크돼 작성이 가지 않는다 — 다른 대상 서버로 새 요청을 넣어라')).toBe('CLASH');
  });

  it('반영 전 검사 · 3번 실행 · 사람이 등록한 커밋 · 처음 보는 글은 다시 반영부터 권한다', () => {
    expect(반영실패까닭of('타입 검사가 실패했다 (종료 2): npm notice Changelog')).toBe('OTHER');
    expect(반영실패까닭of('케이스 규칙 검사가 실패했다 (종료 1): > tsx apps/admin/src/catalog/check.ts --no-held')).toBe('OTHER');
    expect(반영실패까닭of('3회 실행에서 실패했다 — Test timeout of 30000ms exceeded.')).toBe('OTHER');
    expect(반영실패까닭of('author-16842 의 마지막 커밋이 에이전트 것이 아니다(사람이 푸시한 커밋) — 대체하지 않는다')).toBe('OTHER');
    expect(반영실패까닭of('처음 보는 실패')).toBe('OTHER');
  });

  it('CI 검사 실패 글은 지금 문구와 저장된 옛 문구를 같은 종류로 읽는다', () => {
    expect(반영실패까닭of('CI 가 Fail 했다 (failure): https://github.com/o/r/actions/runs/12')).toBe('CHECK');
    expect(반영실패까닭of('CI 가 빨갛다 (failure): https://github.com/o/r/actions/runs/12')).toBe('CHECK');
    expect(반영실패까닭of('CI 가 17분 안에 Pass 하지 못했다 (pending).')).toBe('BLIP');
    expect(반영실패까닭of('CI 가 17분 안에 초록이 안 됐다 (pending).')).toBe('BLIP');
  });
});

describe('그 밖의 반영 실패 안내', () => {
  it('다시 반영을 주 버튼으로, 같은 자료로 다시 작성을 보조 버튼으로 같이 둔다', () => {
    render(<AuthoringMergeFailed service="PAY" 실행={반영실패('타입 검사가 실패했다 (종료 2): npm notice')} 원본={7} 권한 반영권한 운영자={false} 겹침수={0} reload={vi.fn()} />);
    expect(screen.getByText('반영 전 타입 검사를 통과하지 못했습니다')).toBeTruthy();
    expect(screen.getByText('다시 반영해 보고, 같은 문제가 또 나오면 같은 자료로 다시 작성하세요.')).toBeTruthy();
    expect(screen.getByRole('button', { name: '다시 반영' }).className).toBe('btn');
    expect(screen.getByRole('button', { name: '같은 자료로 다시 작성' }).className).toBe('btn ghost');
  });

  it('반영 권한이 없으면 누가 하는지 적고 다시 작성은 남긴다', () => {
    render(<AuthoringMergeFailed service="PAY" 실행={반영실패('처음 보는 실패')} 원본={7} 권한 반영권한={false} 운영자={false} 겹침수={0} reload={vi.fn()} />);
    expect(screen.queryByRole('button', { name: '다시 반영' })).toBeNull();
    expect(screen.getByText('반영할 권한이 없습니다. 관리자에게 요청하세요.')).toBeTruthy();
    expect(screen.getByRole('button', { name: '같은 자료로 다시 작성' })).toBeTruthy();
  });

  it('PR 이 닫혔으면 같은 자료로 다시 작성이 주 버튼이고 다시 반영은 없다', () => {
    render(<AuthoringMergeFailed service="PAY" 실행={반영실패('PR 이 열려 있지 않다 (CLOSED)')} 원본={7} 권한 반영권한 운영자={false} 겹침수={0} reload={vi.fn()} />);
    expect(screen.getByRole('button', { name: '같은 자료로 다시 작성' }).className).toBe('btn');
    expect(screen.queryByRole('button', { name: '다시 반영' })).toBeNull();
  });
});
