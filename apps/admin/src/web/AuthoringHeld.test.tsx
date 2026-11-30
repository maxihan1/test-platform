// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthoringHeld as 보류줄, AuthoringRow } from './api.js';
import { AuthoringHeld } from './AuthoringHeld.js';
import { AuthoringTodo } from './AuthoringTodo.js';
import type { 판정 } from './role.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 운영: 판정 = () => true;

const { 넣기, 지우기, 머지 } = vi.hoisted(() => ({
  넣기: vi.fn((_s: string, _id: number, _tc: string, _body: unknown) => Promise.resolve({ ok: true as const })),
  지우기: vi.fn((_s: string, _id: number, _tc: string) => Promise.resolve({ ok: true as const })),
  머지: vi.fn((_s: string, _id: number, _env?: string) => Promise.resolve({ id: 2 })),
}));

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: { putAuthoringHeld: 넣기, deleteAuthoringHeld: 지우기, createAuthoringMerge: 머지, authoringAssetUrl: 진짜.api.authoringAssetUrl },
  };
});

const 토스트: 보류줄 = {
  tcId: 'MKT-030',
  name: '알림 토스트가 정해진 시간 뒤 사라진다',
  file: 'tests/mkt/toast.spec.ts',
  kind: 'UNDECIDABLE',
  reason: '판정 불가 — 알림이 사라졌다고 볼 기준이 기획서에 없다',
  fields: [
    { side: 'params', key: 'waitSec', description: '기다릴 시간(초)', type: 'number' },
    { side: 'expected', key: 'shownSec', description: '토스트가 보이는 시간(초)', type: 'number' },
  ],
  input: { params: { waitSec: 5 }, by: 'maxi', at: '2026-09-29T05:10:00.000Z' },
};
const 배너: 보류줄 = {
  tcId: 'MKT-033',
  file: 'tests/mkt/banner.spec.ts',
  kind: 'ON_HOLD',
  reason: '보류 — 관리자 화면이 훑기 범위 밖이다',
  fields: [{ side: 'expected', key: 'title', description: '배너 제목', type: 'string' }],
  input: null,
};
const 삭제글: 보류줄 = {
  tcId: 'MKT-035',
  file: 'tests/mkt/delete.spec.ts',
  kind: 'ON_HOLD',
  reason: '보류 — 글을 지워 전제가 무너진다',
  fields: [],
  input: { removed: true, by: 'maxi', at: '2026-09-29T05:16:00.000Z' },
};

function 줄(덮을것: Partial<AuthoringRow>): AuthoringRow {
  return {
    id: 7,
    kind: 'AUTHOR',
    sourceId: null,
    status: 'DONE',
    stage: '끝',
    stageAt: new Date().toISOString(),
    requestedByName: '테스터',
    claimedBy: '맥',
    prUrl: 'https://github.com/x/y/pull/3',
    error: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    ...덮을것,
  };
}

const reload = vi.fn();

beforeEach(() => {
  넣기.mockClear();
  지우기.mockClear();
  머지.mockClear();
  reload.mockClear();
});

afterEach(() => cleanup());

describe('보류 케이스 표', () => {
  it('보류가 없으면 표를 그리지 않는다', () => {
    const { container } = render(<AuthoringHeld service="MKT" 요청번호={7} held={[]} 편집 reload={reload} />);
    expect(container.innerHTML).toBe('');
  });

  it('줄마다 케이스 번호 · 칩 · 머리를 뗀 사유 · 상태를 보인다', () => {
    render(<AuthoringHeld service="MKT" 요청번호={7} held={[토스트, 배너, 삭제글]} 편집 reload={reload} />);
    expect(screen.getByRole('table', { name: '입력이 필요한 케이스' })).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('MKT-030')).toBeTruthy();
    expect(screen.getByText('기대 결과 없음')).toBeTruthy();
    expect(screen.getAllByText('테스트 데이터 없음')).toHaveLength(2);
    expect(screen.getByText('확인 내용')).toBeTruthy();
    expect(screen.getByText('입력이 필요한 것')).toBeTruthy();
    expect(screen.getByText('알림이 사라졌다고 볼 기준이 기획서에 없다')).toBeTruthy();
    expect(screen.getByText('알림 토스트가 정해진 시간 뒤 사라진다')).toBeTruthy();
    expect(screen.queryByText('tests/mkt/toast.spec.ts')).toBeNull();
    expect(screen.getByText('tests/mkt/banner.spec.ts')).toBeTruthy();
    expect(screen.getAllByText('입력 전')).toHaveLength(2);
    expect(screen.getByText('제외함')).toBeTruthy();
  });

  it('입력으로 펼치고 칸을 벗어나면 그 케이스의 입력 전체를 PUT 으로 보낸다', async () => {
    render(<AuthoringHeld service="MKT" 요청번호={7} held={[토스트]} 편집 reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '입력' }));
    expect(screen.getByText('넣을 값')).toBeTruthy();
    expect(screen.getByText('기대 결과')).toBeTruthy();
    const 칸 = screen.getByLabelText('토스트가 보이는 시간(초)');
    fireEvent.change(칸, { target: { value: '3' } });
    fireEvent.blur(칸);
    await vi.waitFor(() => expect(넣기).toHaveBeenCalledTimes(1));
    expect(넣기).toHaveBeenCalledWith('MKT', 7, 'MKT-030', { params: { waitSec: 5 }, expected: { shownSec: 3 } });
    expect(await screen.findByText('저장했습니다')).toBeTruthy();
    expect(reload).toHaveBeenCalled();
  });

  it('숫자 칸에 숫자가 아닌 것을 넣으면 보내지 않고 한 줄로 말한다', () => {
    render(<AuthoringHeld service="MKT" 요청번호={7} held={[토스트]} 편집 reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '입력' }));
    const 칸 = screen.getByLabelText('토스트가 보이는 시간(초)');
    fireEvent.change(칸, { target: { value: '셋' } });
    fireEvent.blur(칸);
    expect(넣기).not.toHaveBeenCalled();
    expect(screen.getByText('숫자를 넣으세요')).toBeTruthy();
  });

  it('케이스 제외는 확인 창을 거쳐 removed 를 보낸다', async () => {
    render(<AuthoringHeld service="MKT" 요청번호={7} held={[배너]} 편집 reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '케이스 제외' }));
    expect(넣기).not.toHaveBeenCalled();
    물음누름('제외');
    await vi.waitFor(() => expect(넣기).toHaveBeenCalledWith('MKT', 7, 'MKT-033', { removed: true }));
  });

  it('다음에 작성은 확인 창을 거쳐 removed 와 later 를 보내고, 줄은 「다음에 작성」 상태로 보인다', async () => {
    const { rerender } = render(<AuthoringHeld service="MKT" 요청번호={7} held={[배너]} 편집 reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '다음에 작성' }));
    expect(넣기).not.toHaveBeenCalled();
    물음누름('다음에 작성');
    await vi.waitFor(() => expect(넣기).toHaveBeenCalledWith('MKT', 7, 'MKT-033', { removed: true, later: true }));
    rerender(<AuthoringHeld service="MKT" 요청번호={7} held={[{ ...배너, input: { removed: true, later: true, by: 'maxi', at: '2026-11-30T05:16:00.000Z' } }]} 편집 reload={reload} />);
    expect(screen.getByText('다음 이어 작성에서 작성')).toBeTruthy();
    expect(screen.getByRole('button', { name: '복원' })).toBeTruthy();
  });

  it('복원은 확인 창을 거쳐 DELETE 를 부른다', async () => {
    render(<AuthoringHeld service="MKT" 요청번호={7} held={[삭제글]} 편집 reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '복원' }));
    expect(지우기).not.toHaveBeenCalled();
    물음누름('복원');
    await vi.waitFor(() => expect(지우기).toHaveBeenCalledWith('MKT', 7, 'MKT-035'));
  });

  it('칸이 없는 케이스는 입력 없이 케이스 제외만 있다 · 편집 권한이 없으면 버튼이 없다', () => {
    const { rerender } = render(<AuthoringHeld service="MKT" 요청번호={7} held={[{ ...삭제글, input: null }]} 편집 reload={reload} />);
    expect(screen.queryByRole('button', { name: '입력' })).toBeNull();
    expect(screen.getByRole('button', { name: '케이스 제외' })).toBeTruthy();
    rerender(<AuthoringHeld service="MKT" 요청번호={7} held={[토스트]} 편집={false} reload={reload} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('다음 단계의 보류 진척과 반영', () => {
  it('남은 보류가 있으면 반영을 막고 이유를 한 줄로 말한다', () => {
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [토스트, 배너, 삭제글], heldOpen: 2 })} 할수={운영} 차이수={0} reload={reload} />);
    expect(screen.getByText('입력이 필요한 케이스 3건 중 1건 완료')).toBeTruthy();
    expect(screen.getByText('입력 완료 0 · 제외 1')).toBeTruthy();
    const 버튼 = screen.getByRole('button', { name: '테스트 반영하기' });
    expect((버튼 as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('입력이 필요한 케이스 2건이 남아 있어 아직 반영할 수 없습니다.')).toBeTruthy();
    expect(screen.queryByText(/3번 실행/)).toBeNull();
    expect(screen.queryByLabelText('대상 서버')).toBeNull();
  });

  it('입력이 필요한 케이스 표는 그 단계 안에 펴져 있어 따로 내려가는 단추가 없다', () => {
    window.location.hash = '#/authoring/7';
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [배너], heldOpen: 1 })} 할수={운영} 차이수={0} reload={reload} />);
    expect(screen.queryByRole('button', { name: '보류 케이스로 가기' })).toBeNull();
    expect(screen.queryByRole('button', { name: '입력이 필요한 케이스로 가기' })).toBeNull();
    expect(screen.getByRole('table', { name: '입력이 필요한 케이스' })).toBeTruthy();
    expect(window.location.hash).toBe('#/authoring/7');
  });

  it('보류 목록을 못 읽었으면 반영을 막고 다시 작성하라고 말한다', () => {
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [], heldOpen: 0, heldUnknown: true })} 할수={운영} 차이수={0} reload={reload} />);
    expect((screen.getByRole('button', { name: '테스트 반영하기' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('입력이 필요한 케이스를 읽지 못했습니다. 같은 자료로 다시 작성하세요.')).toBeTruthy();
  });

  it('테스트 계정 있는 대상 서버가 없으면 고르기 대신 한 줄로 말하고 반영을 막는다', () => {
    const 채운토스트 = { ...토스트, input: { params: { waitSec: 5 }, expected: { shownSec: 3 }, by: 'maxi', at: '2026-09-29T05:10:00.000Z' } };
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [채운토스트], heldOpen: 0, mergeEnvs: [] })} 할수={운영} 차이수={0} reload={reload} />);
    expect(screen.queryByLabelText('대상 서버')).toBeNull();
    expect(screen.getByText('테스트 계정을 넣은 대상 서버가 없습니다. 설정 › 애플리케이션에서 넣으세요.')).toBeTruthy();
    expect((screen.getByRole('button', { name: '테스트 반영하기' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/3번 실행/)).toBeTruthy();
  });

  it('보류가 없으면 진척도 설명도 없고 반영은 대상 서버 없이 보낸다', async () => {
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [], heldOpen: 0 })} 할수={운영} 차이수={0} reload={reload} />);
    expect(screen.queryByText(/입력이 필요한 케이스/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '테스트 반영하기' }));
    물음누름('테스트 반영하기');
    await vi.waitFor(() => expect(머지).toHaveBeenCalledWith('MKT', 7, undefined));
  });

  it('정방향이고 값을 채웠으면 대상 서버를 골라 함께 보낸다', async () => {
    const 채운토스트 = { ...토스트, input: { params: { waitSec: 5 }, expected: { shownSec: 3 }, by: 'maxi', at: '2026-09-29T05:10:00.000Z' } };
    render(
      <AuthoringTodo service="MKT" 요청={줄({ held: [채운토스트, 삭제글], heldOpen: 0, mergeEnvs: ['dev', 'stg'] })} 할수={운영} 차이수={0} reload={reload} />,
    );
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['dev', 'stg']);
    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'stg' } });
    fireEvent.click(screen.getByRole('button', { name: '테스트 반영하기' }));
    expect(screen.getByText(/대상 서버 stg 에서 값을 채운 케이스를 먼저 실행합니다/)).toBeTruthy();
    물음누름('테스트 반영하기');
    await vi.waitFor(() => expect(머지).toHaveBeenCalledWith('MKT', 7, 'stg'));
  });

  it('대조 요청은 원본의 대상 서버를 쓰므로 고르지 않는다', () => {
    const 채운토스트 = { ...토스트, input: { params: { waitSec: 5 }, expected: { shownSec: 3 }, by: 'maxi', at: '2026-09-29T05:10:00.000Z' } };
    render(
      <AuthoringTodo
        service="MKT"
        요청={줄({ compare: true, env: 'stg', held: [채운토스트], heldOpen: 0 })}
        할수={운영}
        차이수={0}
        reload={reload}
      />,
    );
    expect(screen.queryByLabelText('대상 서버')).toBeNull();
  });

  it('서버가 HELD_OPEN 으로 막으면 코드 대신 한 줄 문장을 낸다', async () => {
    const { ApiError } = await vi.importActual<typeof import('./api.js')>('./api.js');
    머지.mockRejectedValueOnce(new ApiError(409, 'HELD_OPEN', ''));
    render(<AuthoringTodo service="MKT" 요청={줄({ held: [삭제글], heldOpen: 0 })} 할수={운영} 차이수={0} reload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: '테스트 반영하기' }));
    물음누름('테스트 반영하기');
    expect(await screen.findByText('입력이 필요한 케이스가 남아 있어 아직 반영할 수 없습니다. 새로고침해 보세요')).toBeTruthy();
  });
});
