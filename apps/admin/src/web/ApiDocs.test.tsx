// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApiCoverage, ApiDocChange, ApiDocList } from './apiDocApi.js';
import { ApiError, type ServiceRow } from './api.js';
import { ApiDocs } from './ApiDocs.js';
import type { 판정 } from './role.js';
import { 물음누름 } from './startConfirm.fixture.js';

const { 목록, 덮음, 원문, 비교, 받기, 올리기 } = vi.hoisted(() => ({
  목록: vi.fn((_id: number): Promise<ApiDocList> => Promise.reject(new Error('목록을 정하지 않았다'))),
  덮음: vi.fn((_id: number): Promise<ApiCoverage> => Promise.reject(new Error('커버리지를 정하지 않았다'))),
  원문: vi.fn((_id: number, v: number) => Promise.resolve({ version: v, doc: {} as object })),
  비교: vi.fn((_id: number, _from: number, _to: number): Promise<{ changes: ApiDocChange[] }> => Promise.resolve({ changes: [] })),
  받기: vi.fn((_id: number) => Promise.resolve({ version: 3, created: false })),
  올리기: vi.fn((_id: number, _f: File) => Promise.resolve({ version: 4, created: true })),
}));

vi.mock('./apiDocApi.js', () => ({
  apiDocApi: { list: 목록, coverage: 덮음, doc: 원문, compare: 비교, fetch: 받기, upload: 올리기 },
}));

const 앱 = {
  id: 7,
  prefix: 'NTF',
  name: '데모마켓 알림',
  envs: [
    { env: 'dev', baseUrl: 'https://dev.notify.example' },
    { env: 'stg', baseUrl: 'https://stg.notify.example' },
  ],
} as unknown as ServiceRow;

const 버전줄 = (version: number, 덧: Partial<ApiDocList['versions'][number]> = {}) => ({
  version,
  source: 'URL' as const,
  env: 'stg',
  fileName: null,
  createdAt: '2026-10-21T00:12:00.000Z',
  createdBy: 'qa01',
  ...덧,
});

const 커버리지: ApiCoverage = {
  version: 3,
  total: 5,
  covered: 3,
  operations: [
    { method: 'POST', path: '/v1/pushes', codes: [{ status: 202, seen: true, noShape: false, lastRunId: 9 }, { status: 400, seen: false, noShape: false, lastRunId: null }] },
    { method: 'POST', path: '/v1/oauth/revoke', codes: [{ status: 200, seen: true, noShape: true, lastRunId: 9 }, { status: 401, seen: true, noShape: false, lastRunId: 9 }, { status: 400, seen: false, noShape: false, lastRunId: null }] },
  ],
};

const 바뀜: ApiDocChange[] = [
  { method: 'POST', path: '/v1/pushes', change: 'CHANGED', breaking: true, notes: ['요청 필수 필드 channel 추가'] },
  { method: 'POST', path: '/v1/pushes/{id}/cancel', change: 'NEW', breaking: false, notes: [] },
  { method: 'GET', path: '/v1/devices/{id}', change: 'REMOVED', breaking: true, notes: ['API 삭제'] },
];

const 쓰는사람: 판정 = () => true;
const 보는사람: 판정 = () => false;

beforeEach(() => {
  vi.clearAllMocks();
  목록.mockResolvedValue({ docPath: '/openapi.json', docEnv: 'stg', versions: [버전줄(3, { createdBy: null }), 버전줄(2, { source: 'FILE', env: null, fileName: 'notify.json' })] });
  덮음.mockResolvedValue(커버리지);
  원문.mockResolvedValue({ version: 3, doc: { paths: { '/v1/pushes': { post: { summary: '푸시 보내기', tags: ['푸시'] } } } } });
  비교.mockResolvedValue({ changes: 바뀜 });
});

afterEach(() => {
  cleanup();
});

describe('API 문서', () => {
  it('API 애플리케이션이 아니면 안내 한 줄이고, 설정 고리는 운영 계정에게만 보인다', async () => {
    목록.mockRejectedValue(new ApiError(400, 'NOT_API_SERVICE', 'NOT_API_SERVICE'));
    const { rerender } = render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나={false} />);
    expect(await screen.findByText('API 애플리케이션을 선택하면 API 문서가 보입니다')).toBeTruthy();
    expect(screen.queryByRole('link', { name: '설정에서 종류 보기' })).toBeNull();
    rerender(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    expect(screen.getByRole('link', { name: '설정에서 종류 보기' })).toBeTruthy();
  });

  it('버전이 없으면 그렇다고 말하고 받기 · 첨부만 남는다', async () => {
    목록.mockResolvedValue({ docPath: '/openapi.json', docEnv: 'stg', versions: [] });
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    expect(await screen.findByText(/문서 가져오기로 기준 서버에서 가져오거나/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '문서 가져오기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '파일 첨부' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '버전 기록' })).toBeNull();
  });

  it('머리에 현재 버전 · API 수 · 받은 곳을 적고, 전체 API 를 태그로 묶어 ● ○ 와 응답 형식 없음을 보인다', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    expect(await screen.findByText('버전 3 · API 2개 · stg 서버')).toBeTruthy();
    const 표 = await screen.findByRole('region', { name: '전체 API' });
    expect(within(표).getByText('푸시')).toBeTruthy();
    expect(within(표).getByText('태그 없음')).toBeTruthy();
    expect(within(표).getByLabelText('202 확인함')).toBeTruthy();
    expect(within(표).getAllByLabelText('400 아직 안 받음')).toHaveLength(2);
    expect(within(표).getByText('응답 형식 없음')).toBeTruthy();
    expect(within(표).getByText('확인한 응답 3/5')).toBeTruthy();
  });



  it('바뀐 API 를 테스트에 반영하는 카드는 이제 없다 — 결정 필요 한 곳으로 옮겼다. 확인하지 않은 응답 카드는 그대로다', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    expect(await screen.findByRole('region', { name: '케이스가 확인하지 않은 응답 2개' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: /반영 안 됨/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /테스트에 반영/ })).toBeNull();
  });

  it('작성 read 만 있으면 받기 · 첨부 버튼이 없다', async () => {
    render(<ApiDocs service={앱} 할수={보는사람} 설정보나={false} />);
    await screen.findByRole('region', { name: '케이스가 확인하지 않은 응답 2개' });
    expect(screen.queryByRole('button', { name: '문서 가져오기' })).toBeNull();
    expect(screen.queryByRole('button', { name: '파일 첨부' })).toBeNull();
    expect(screen.queryByRole('button', { name: /테스트에 반영/ })).toBeNull();
  });

  it('지금 받은 문서가 현재 버전과 같으면 새 버전을 만들지 않았다고 알린다', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    fireEvent.click(await screen.findByRole('button', { name: '문서 가져오기' }));
    물음누름('가져오기');
    expect(await screen.findByText('현재 버전과 같아 새 버전을 만들지 않았습니다 (버전 3)')).toBeTruthy();
    expect(받기).toHaveBeenCalledWith(7);
  });

  it('가져오기 · 파일 첨부는 확인 창을 거치고 취소하면 서버를 부르지 않는다', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    fireEvent.click(await screen.findByRole('button', { name: '문서 가져오기' }));
    물음누름('취소');
    expect(받기).not.toHaveBeenCalled();
    const 파일 = new File(['{}'], 'notify.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('API 문서 파일'), { target: { files: [파일] } });
    expect(screen.getByRole('dialog', { name: '선택한 파일을 새 버전으로 저장할까요?' })).toBeTruthy();
    물음누름('취소');
    expect(올리기).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('API 문서 파일'), { target: { files: [파일] } });
    물음누름('업로드');
    await waitFor(() => expect(올리기).toHaveBeenCalledWith(7, 파일));
  });

  it('작성 상세에서 버전을 짚고 오면 버전 기록을 펴고 그 버전 원문을 보인다', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 버전={2} 설정보나 />);
    const 기록 = await screen.findByRole('region', { name: '버전 기록' });
    expect(within(기록).getByText('파일 notify.json')).toBeTruthy();
    expect(within(기록).getByText('정기 실행')).toBeTruthy();
    await waitFor(() => expect(원문).toHaveBeenCalledWith(7, 2));
    expect(within(기록).getByRole('group', { name: '버전 2 원문' })).toBeTruthy();
  });

  it('「바뀐 API 만 다시 작성」은 비교할 앞 버전이 있을 때만 서고 결정 필요 목록으로 보낸다 (11차 시안 · WEB-F7-18)', async () => {
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    expect((await screen.findByRole('link', { name: '변경된 API 만 다시 작성' })).getAttribute('href')).toBe('#/authoring?todo=1');
    cleanup();
    목록.mockResolvedValue({ docPath: '/openapi.json', docEnv: 'stg', versions: [버전줄(1)] });
    render(<ApiDocs service={앱} 할수={쓰는사람} 설정보나 />);
    await screen.findByText(/버전 1/);
    expect(screen.queryByRole('link', { name: '변경된 API 만 다시 작성' })).toBeNull();
  });
});
