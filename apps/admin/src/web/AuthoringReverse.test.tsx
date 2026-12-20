// @vitest-environment jsdom
// 역방향 작성 화면 검사 — 새 요청의 대조 칸 · 상세의 대조 설정 · 산출물 · 차이 목록 (도메인/작성 §3.6 「★ 역방향」 · §7)
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, type AuthoringRow, type EnvRow } from './api.js';
import { AuthoringDetail } from './AuthoringDetail.js';
import { AuthoringNew } from './AuthoringNew.js';
import type { 판정 } from './role.js';
import { 물음누름 } from './startConfirm.fixture.js';

// 옛 등급 셋의 판정을 그대로 옮긴 것 — 운영은 전부, 실행까지는 머지·설정 빼고, 보기만은 받기뿐
const 실행까지: 판정 = (무엇) => 무엇 !== '작성머지' && 무엇 !== '설정';

const 부름: { 무엇: string; 값: unknown }[] = [];
let 만들기답: Promise<{ id: number }> = Promise.resolve({ id: 1 });
let 상세답: AuthoringRow;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      createAuthoringRequest: (service: string, body: unknown) => {
        부름.push({ 무엇: '만들기', 값: { service, body } });
        return 만들기답;
      },
      uploadAuthoringAsset: (_service: string, id: number, file: File) => {
        부름.push({ 무엇: '업로드', 값: { id, 이름: file.name } });
        return Promise.resolve({ id: 1 });
      },
      submitAuthoringRequest: (_service: string, id: number) => {
        부름.push({ 무엇: '세우기', 값: { id } });
        return Promise.resolve({ ok: true });
      },
      authoringRequest: () => Promise.resolve(상세답),
      authoringAssetUrl: 진짜.api.authoringAssetUrl,
    },
  };
});

vi.mock('./guideApi.js', () => ({
  guideApi: {
    now: () => Promise.resolve({ version: 1, intro: '결제 앱', policy: '', rules: '', files: [], savedAt: null, savedByName: null }),
  },
}));

const 서버들: EnvRow[] = [
  { env: 'qa', baseUrl: 'https://qa.example.com' },
  { env: 'prod', baseUrl: 'https://example.com' },
];

beforeEach(() => {
  부름.length = 0;
  만들기답 = Promise.resolve({ id: 7 });
});

afterEach(() => {
  cleanup();
});

function 폼(envs: EnvRow[] = 서버들, 운영자 = true) {
  return render(<AuthoringNew service="PAY" envs={envs} 운영자={운영자} on넣었다={() => {}} />);
}

const 다음 = () => fireEvent.click(screen.getByRole('button', { name: '다음' }));
const 다음버튼 = () => screen.getByRole('button', { name: '다음' }) as HTMLButtonElement;

/** 가이드 단계를 넘기고 작성 방법을 고른 뒤 다음 단계로 간다 */
function 방법을(이름: 'PRD 기준' | '화면 대조' | 'PRD + 화면 대조') {
  다음();
  fireEvent.click(screen.getByRole('button', { name: 이름 }));
  다음();
}

function 시작주소를적는다(값: string) {
  fireEvent.change(screen.getByLabelText('시작 주소'), { target: { value: 값 } });
}

function 피그마를적는다(값: string) {
  fireEvent.change(screen.getByLabelText('피그마 주소'), { target: { value: 값 } });
}

/** 지금 단계에서 확인 단계로 넘어가 시작한다 */
function 시작한다() {
  다음();
  fireEvent.click(screen.getByRole('button', { name: '테스트 작성 시작' }));
  물음누름('작성 시작');
}

describe('새 작성 마법사 — 실제 화면과 대조', () => {
  it('작성 방법을 고르기 전에는 다음으로 못 가고, 「기획서로 작성」에는 대상 서버 단계가 없다', () => {
    폼();
    다음();
    expect(within(screen.getByRole('list', { name: '단계' })).getAllByRole('listitem')).toHaveLength(5);
    expect(다음버튼().disabled).toBe(true);
    expect(screen.getByText('작성 방식을 선택하세요')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'PRD 기준' }));
    expect(screen.getByRole('button', { name: 'PRD 기준' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(screen.getByRole('list', { name: '단계' })).queryByText(/대상 서버/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '화면 대조' }));
    expect(within(screen.getByRole('list', { name: '단계' })).getByText(/대상 서버/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'PRD 기준' }));
    다음();
    expect(screen.queryByLabelText('대상 서버')).toBeNull();
    expect(screen.queryByLabelText('시작 주소')).toBeNull();
  });

  it('「화면을 훑어서」는 자료 단계를 건너뛰고 대상 서버를 전부 보인다 — 계정 없는 줄을 미리 거르지 않는다', () => {
    폼();
    방법을('화면 대조');
    expect(screen.queryByLabelText('PRD')).toBeNull();
    const 고르기 = screen.getByLabelText('대상 서버') as HTMLSelectElement;
    expect([...고르기.options].map((o) => o.value)).toEqual(['qa', 'prod']);
    expect(screen.getByLabelText('시작 주소')).toBeTruthy();
  });

  it('시작 주소를 적으면 기획서 없이 그 화면부터 보낸다', async () => {
    폼();
    방법을('화면 대조');
    시작주소를적는다('  https://qa.example.com/orders  ');
    시작한다();
    await waitFor(() => expect(부름.map((b) => b.무엇)).toEqual(['만들기', '세우기']));
    expect(부름[0]?.값).toEqual({
      service: 'PAY',
      body: { kind: 'AUTHOR', figma: [], compare: true, env: 'qa', startUrl: 'https://qa.example.com/orders' },
    });
  });

  it('시작 주소도 자료도 없이 보내면 기획서에 없는 화면만 작성한다', async () => {
    폼();
    방법을('화면 대조');
    다음();
    expect(screen.getByText('미검증 화면의 케이스를 작성합니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '테스트 작성 시작' }));
    물음누름('작성 시작');
    await waitFor(() => expect(부름.map((b) => b.무엇)).toEqual(['만들기', '세우기']));
    expect(부름[0]?.값).toEqual({ service: 'PAY', body: { kind: 'AUTHOR', figma: [], compare: true, env: 'qa' } });
  });

  it('「화면을 훑어서」로 바꾸면 앞에서 넣은 파일 · 피그마를 싣지 않는다', async () => {
    폼();
    방법을('PRD 기준');
    fireEvent.change(screen.getByLabelText('PRD'), { target: { files: [new File(['x'], '기획서.pdf')] } });
    피그마를적는다('https://www.figma.com/design/AbC/');
    fireEvent.click(screen.getByRole('button', { name: '이전' }));
    fireEvent.click(screen.getByRole('button', { name: '화면 대조' }));
    다음();
    시작한다();
    await waitFor(() => expect(부름.map((b) => b.무엇)).toEqual(['만들기', '세우기']));
    expect(부름[0]?.값).toEqual({ service: 'PAY', body: { kind: 'AUTHOR', figma: [], compare: true, env: 'qa' } });
  });

  it('Android 앱은 대상 서버만 고르고 시작 주소 칸 없이 대조를 보낸다 — 앱을 켠 첫 화면에서 시작한다 (APP-F2-05)', async () => {
    render(<AuthoringNew service="MKA" envs={서버들} 운영자 앱종류="APP" on넣었다={() => {}} />);
    방법을('화면 대조');
    expect(screen.getByLabelText('대상 서버')).toBeTruthy();
    expect(screen.queryByLabelText('시작 주소')).toBeNull();
    expect(screen.getByText('디바이스에서 앱을 실행한 첫 화면부터 시작합니다')).toBeTruthy();
    expect(screen.getByText('이 서버의 화면을 탐색합니다')).toBeTruthy();
    다음(); // Android 앱은 대상 서버 뒤에 디바이스 단계가 선다 (도메인/작성 §3.6 "★ 멀티 디바이스")
    시작한다();
    await waitFor(() => expect(부름.map((b) => b.무엇)).toEqual(['만들기', '세우기']));
    expect(부름[0]?.값).toEqual({ service: 'MKA', body: { kind: 'AUTHOR', figma: [], compare: true, env: 'qa' } });
  });

  it('「PRD + 화면 대조」는 확인 단계에서 기획서 화면을 먼저 쓰고 없는 화면이 이어진다고 알린다', () => {
    폼();
    방법을('PRD + 화면 대조');
    피그마를적는다('https://www.figma.com/design/AbC/');
    다음();
    다음();
    expect(screen.getByText('PRD 에 있는 화면을 먼저 작성한 뒤 미검증 화면을 이어서 작성합니다')).toBeTruthy();
    expect(screen.getByText('qa')).toBeTruthy();
  });

  it('대상 서버를 바꿔 고르면 그 서버로 보낸다', async () => {
    폼();
    방법을('화면 대조');
    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'prod' } });
    시작주소를적는다('https://example.com/');
    시작한다();
    await waitFor(() => expect(부름.length).toBeGreaterThan(0));
    expect(부름[0]?.값).toMatchObject({ body: { env: 'prod' } });
  });

  it('애플리케이션을 바꾸면 전에 고른 대상 서버가 남지 않는다 — 보이는 서버로 보낸다', async () => {
    const { rerender } = 폼();
    방법을('화면 대조');
    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'prod' } });
    rerender(<AuthoringNew service="SHOP" envs={[{ env: 'dev', baseUrl: 'https://dev.shop.example.com' }]} on넣었다={() => {}} />);
    expect((screen.getByLabelText('대상 서버') as HTMLSelectElement).value).toBe('dev');
    시작주소를적는다('https://dev.shop.example.com/');
    시작한다();
    await waitFor(() => expect(부름.length).toBeGreaterThan(0));
    expect(부름[0]?.값).toMatchObject({ service: 'SHOP', body: { env: 'dev' } });
  });

  it('대상 서버가 없는 애플리케이션으로 바꾸면 다음으로 못 간다', () => {
    const { rerender } = 폼();
    방법을('화면 대조');
    rerender(<AuthoringNew service="SHOP" envs={[]} on넣었다={() => {}} />);
    expect(다음버튼().disabled).toBe(true);
  });

  it('「기획서로 작성」은 대조 칸을 싣지 않는다 — 정방향 그대로', async () => {
    폼();
    방법을('PRD 기준');
    피그마를적는다('https://www.figma.com/design/AbC/');
    시작한다();
    await waitFor(() => expect(부름.length).toBeGreaterThan(0));
    expect(부름[0]?.값).toEqual({ service: 'PAY', body: { kind: 'AUTHOR', figma: ['https://www.figma.com/design/AbC/'] } });
  });

  it('시작 주소를 비우면 키를 싣지 않는다 — 기획서가 말하는 화면에서 시작한다', async () => {
    폼();
    방법을('PRD + 화면 대조');
    피그마를적는다('https://www.figma.com/design/AbC/');
    다음();
    시작한다();
    await waitFor(() => expect(부름.length).toBeGreaterThan(0));
    expect(부름[0]?.값).toEqual({
      service: 'PAY',
      body: { kind: 'AUTHOR', figma: ['https://www.figma.com/design/AbC/'], compare: true, env: 'qa' },
    });
  });

  it('테스트 계정이 없는 서버면 서버 거절을 사람 말로 보인다', async () => {
    만들기답 = Promise.reject(new ApiError(400, 'BAD_ENV', ''));
    폼();
    방법을('화면 대조');
    시작주소를적는다('https://example.com/');
    시작한다();
    expect(await screen.findByText('대상 서버에 테스트 계정이 없거나 실서비스 서버로 지정되어 있습니다. 설정 › 애플리케이션에서 확인하세요')).toBeTruthy();
  });

  it('Android 앱이면 계정이 아니라 켤 앱이 없다고 알린다 — 앱 대조는 계정 없이도 간다 (APP-F2-05 리뷰)', async () => {
    for (const 운영자 of [true, false]) {
      만들기답 = Promise.reject(new ApiError(400, 'BAD_ENV', ''));
      render(<AuthoringNew service="MKA" envs={서버들} 운영자={운영자} 앱종류="APP" on넣었다={() => {}} />);
      방법을('화면 대조');
      다음(); // 대상 서버 → 디바이스 단계
      시작한다();
      const 뒤 = 운영자 ? '설정 › 애플리케이션에서 확인하세요' : '관리자에게 확인을 요청하세요';
      expect(await screen.findByText(`대상 서버에 디바이스에서 실행할 앱(앱 파일 경로 또는 업로드한 빌드)이 없거나 실서비스 서버로 지정되어 있습니다. ${뒤}`)).toBeTruthy();
      cleanup();
    }
  });

  it('설정 메뉴가 없는 사람에게는 설정 대신 관리자에게 요청하라고 한다 (⑫ 점검 11.3)', async () => {
    만들기답 = Promise.reject(new ApiError(400, 'BAD_ENV', ''));
    폼(서버들, false);
    방법을('화면 대조');
    시작한다();
    expect(await screen.findByText('대상 서버에 테스트 계정이 없거나 실서비스 서버로 지정되어 있습니다. 관리자에게 확인을 요청하세요')).toBeTruthy();
    cleanup();
    폼([], false);
    방법을('화면 대조');
    expect(screen.getByText('등록된 대상 서버가 없습니다. 관리자에게 등록을 요청하세요')).toBeTruthy();
  });

  it('시작 주소가 서버와 다르면 서버 거절을 사람 말로 보인다', async () => {
    만들기답 = Promise.reject(new ApiError(400, 'BAD_START_URL', ''));
    폼();
    방법을('화면 대조');
    시작주소를적는다('https://other.example.com/');
    시작한다();
    expect(await screen.findByText('시작 주소는 선택한 대상 서버와 같은 주소(도메인 · 포트)여야 합니다')).toBeTruthy();
  });

  it('대상 서버가 하나도 없으면 설정으로 안내하고 다음으로 못 간다', () => {
    폼([]);
    방법을('화면 대조');
    expect(screen.getByText('등록된 대상 서버가 없습니다. 설정 › 애플리케이션에서 먼저 등록하세요')).toBeTruthy();
    expect(screen.queryByLabelText('시작 주소')).toBeNull();
    expect(다음버튼().disabled).toBe(true);
  });
});

function 줄(덮을것: Partial<AuthoringRow>): AuthoringRow {
  return {
    id: 7,
    kind: 'AUTHOR',
    sourceId: null,
    status: 'DONE',
    stage: '끝',
    stageAt: new Date().toISOString(),
    requestedByName: '테스터',
    claimedBy: '작성봇',
    prUrl: null,
    error: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    ...덮을것,
  };
}

function 자료(id: number, 덮을것: Partial<NonNullable<AuthoringRow['assets']>[number]>) {
  return { id, position: id, kind: 'FILE' as const, name: `f${id}`, figmaUrl: null, size: 1, role: 'INPUT' as const, sourceAssetId: null, ...덮을것 };
}

async function 상세를연다(행: AuthoringRow, 앱종류?: 'APP' | 'GAME') {
  상세답 = 행;
  render(<AuthoringDetail service="PAY" id={7} 할수={실행까지} 앱종류={앱종류} />);
  await screen.findByText('요청 정보');
}

describe('상세 — 대조 설정 · 산출물 · 차이 목록', () => {
  it('대조 요청은 대상 서버와 시작 주소를 보인다', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: 'https://qa.example.com/orders', assets: [자료(1, { name: '기획서.docx' })] }));
    expect(screen.getByText('대조할 화면')).toBeTruthy();
    expect(screen.getByText('qa · https://qa.example.com/orders')).toBeTruthy();
  });

  it('시작 주소가 없으면 기획서가 말하는 화면에서 시작한다고 적는다', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, assets: [자료(1, { name: '기획서.docx' })] }));
    expect(screen.getByText('qa · 대상 서버 주소에서 시작')).toBeTruthy();
  });

  it('Android 앱 · 게임 대조는 폰에서 켠 첫 화면에서 시작한다고 적는다 (APP-F2-05 · 06)', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, assets: [자료(1, { name: '기획서.docx' })] }), 'GAME');
    expect(screen.getByText('qa · 게임 첫 화면에서 시작')).toBeTruthy();
    cleanup();
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, assets: [자료(1, { name: '기획서.docx' })] }), 'APP');
    expect(screen.getByText('qa · 앱 첫 화면에서 시작')).toBeTruthy();
  });

  it('입력 자료가 없는 대조 요청은 화면만이라고 적는다', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: 'https://qa.example.com/', assets: [] }));
    expect(screen.getByText('화면만 — 기획서 없이 미검증 화면만 작성합니다')).toBeTruthy();
  });

  it('정방향 요청에는 대조 줄이 없다', async () => {
    await 상세를연다(줄({ compare: false, env: null, startUrl: null }));
    expect(screen.queryByText('대조할 화면')).toBeNull();
  });

  it('산출물은 입력 자료와 따로 적고 무엇의 사본인지 보인다', async () => {
    await 상세를연다(
      줄({
        compare: true,
        env: 'qa',
        startUrl: null,
        assets: [
          자료(1, { name: '기획서.docx' }),
          자료(2, { name: '기획서-표시.docx', role: 'MARKED', sourceAssetId: 1 }),
          자료(3, { name: '역기획서.docx', role: 'REVERSE_SPEC' }),
        ],
      }),
    );
    const 산출물 = screen.getByRole('list', { name: '산출물' });
    expect(산출물.textContent).toContain('차이를 표시한 기획서 — 기획서.docx');
    expect(산출물.textContent).toContain('화면에서 읽은 기획서');
    const 입력 = screen.getByRole('list', { name: '입력 자료' });
    expect(입력.textContent).toBe('기획서.docx');
  });

  it('차이 목록은 종류 · 자리 · 기획서 · 화면 · 케이스 다섯 칸만 보이고 번호와 표시 칸은 없다', async () => {
    await 상세를연다(
      줄({
        compare: true,
        env: 'qa',
        startUrl: null,
        result: {
          diffs: [
            { no: 'D1', kind: 'DIFFERENT', where: '기획서.docx · 3쪽', doc: '저장', screen: '확인', tcId: 'PAY-012', marked: true },
            { no: 'D2', kind: 'SCREEN_ONLY', where: '주문 화면', doc: null, screen: '쿠폰 칸', marked: false, markError: '피그마 토큰에 댓글 권한이 없습니다' },
            { no: 'D3', kind: 'DOC_ONLY', where: '기획서.docx · 5쪽', doc: '엑셀 내려받기', screen: null, marked: false },
          ],
        },
      }),
    );
    const 표 = screen.getByRole('table', { name: '기획서와 화면의 차이' });
    const 글 = 표.textContent ?? '';
    expect(within(표).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['종류', '자리', '기획서', '화면', '케이스']);
    for (const 조각 of ['기획서와 다름', '기획서.docx · 3쪽', '저장', '확인', 'PAY-012']) expect(글).toContain(조각);
    expect(글).toContain('화면에만 있음');
    expect(글).toContain('문서에만 있음');
    for (const 뺀것 of ['D1', 'D2', 'D3', '표시함', '표시 못 함', '피그마 토큰에 댓글 권한이 없습니다']) expect(글).not.toContain(뺀것);
  });

  it('차이 표의 케이스는 반영 전에는 글자이고 반영이 끝나야 케이스 상세 고리다', async () => {
    const 차이 = { diffs: [{ no: 'D1', kind: 'DIFFERENT', where: 'x', doc: 'a', screen: 'b', tcId: 'PAY-012', marked: true }] };
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, result: 차이 }));
    expect(screen.getByText('PAY-012').closest('a')).toBeNull();
    cleanup();
    const 때 = new Date().toISOString();
    const 반영 = { id: 7, kind: 'MERGE' as const, resumeFrom: null, status: 'DONE' as const, stopReason: null, error: null, createdAt: 때, startedAt: 때, finishedAt: 때, caseFiles: null, tokens: null, prUrl: null };
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, result: 차이, runs: [반영] }));
    expect(screen.getByRole('link', { name: 'PAY-012' }).getAttribute('href')).toBe('#/cases/fn?q=PAY-012&case=PAY-012&service=PAY');
  });

  it('차이 표 아래 결정 필요 고리는 그 애플리케이션 목록을 열고, 화면에만 있는 차이만 있으면 [요구사항 확인] 탭 · 그 밖은 [결함 판정] 탭이다', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, result: { diffs: [{ no: 'D1', kind: 'DIFFERENT', where: 'x', doc: 'a', screen: 'b', marked: false }] } }));
    expect(screen.getByRole('link', { name: '결정 필요에서 확인하기' }).getAttribute('href')).toBe('#/authoring?todo=1&service=PAY&decide=fail');
    cleanup();
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, result: { diffs: [{ no: 'D2', kind: 'SCREEN_ONLY', where: 'x', doc: null, screen: 'b', marked: false }] } }));
    expect(screen.getByRole('link', { name: '결정 필요에서 확인하기' }).getAttribute('href')).toBe('#/authoring?todo=1&service=PAY&decide=check');
  });

  it('차이 목록 줄에 판정 색을 입히지 않는다 — 차이는 판정이 아니다', async () => {
    await 상세를연다(
      줄({
        compare: true,
        env: 'qa',
        startUrl: null,
        result: { diffs: [{ no: 'D1', kind: 'DIFFERENT', where: 'x', doc: 'a', screen: 'b', marked: false, markError: '이유' }] },
      }),
    );
    const 표 = screen.getByRole('table', { name: '기획서와 화면의 차이' });
    expect(표.querySelector('.error-text, .why, .fail, .pass')).toBeNull();
  });

  it('차이 목록이 모양이 틀려도 깨지지 않는다 — 서버가 모양을 검사하지 않는다', async () => {
    await 상세를연다(
      줄({ compare: true, env: 'qa', startUrl: null, result: { diffs: [null, 3, { no: 5, kind: 'ODD' }, { no: 'D9' }] } }),
    );
    const 표 = screen.getByRole('table', { name: '기획서와 화면의 차이' });
    expect(표.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(표.querySelectorAll('tbody tr')[1]?.textContent).toContain('알 수 없는 종류');
  });

  it('차이 목록이 배열이 아니면 표를 그리지 않는다', async () => {
    await 상세를연다(줄({ compare: true, env: 'qa', startUrl: null, result: { diffs: '없음' } }));
    expect(screen.queryByRole('table', { name: '기획서와 화면의 차이' })).toBeNull();
  });
});
