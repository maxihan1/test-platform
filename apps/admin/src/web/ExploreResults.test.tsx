// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 다시읽기 } from './Explore.js';
import { 가짜서버, 목록, 상세, 실행목표, 의심, 줄 } from './explore.fixture.js';
import type { 탐색상세 } from './exploreApi.js';
import { ExploreResults } from './ExploreResults.js';
import { 언어함 } from './i18n.js';
import { 물음누름 } from './startConfirm.fixture.js';

let 서버: ReturnType<typeof 가짜서버>;
const 원래간격 = { ...다시읽기 };
type 의심값 = 탐색상세['findings'][number];

const 재현 = (id: number, goalSeq = 1, 덮어: Partial<의심값> = {}): 의심값 =>
  의심(id, goalSeq, { repro: { state: 'REPRODUCED', seen: [{ text: '고기가 줄지 않았다', same: true }, { text: '고기가 하나 줄었다', same: false }], why: null, image: false, video: null }, ...덮어 });
const 결과 = (덮어: Partial<탐색상세> = {}): 탐색상세 =>
  상세(17004, { status: 'DONE', finishedAt: new Date().toISOString(), goals: [실행목표(1, { status: 'DONE', endReason: 'AI', device: 'pc-pc1', finishedAt: new Date().toISOString() })], ...덮어 });

beforeEach(() => {
  서버 = 가짜서버();
  서버.목록 = 목록({ runs: [줄(17030, { status: 'RUNNING' }), 줄(17004), 줄(16988)] });
  window.history.replaceState(null, '', '#/explore/runs/17004?service=CAT');
  다시읽기.탐색ms = 15;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.assign(다시읽기, 원래간격);
});

const 그린다 = async (run: 탐색상세, 덮어: { 쓰나?: boolean; finding?: number; id?: number } = {}) => {
  서버.상세 = run;
  const 것 = render(<ExploreResults service="CAT" id={17004} 쓰나 {...덮어} />);
  await screen.findByRole('tablist');
  return 것;
};
const 영역 = (name: string) => within(screen.getByRole('region', { name }));
const 버튼 = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const 판정요청 = () => 서버.변경들().filter((r) => r.path.endsWith('/verdict'));
/** 다시 읽기가 두 번 더 지나갈 때까지 */
const 다시읽힘 = async () => {
  const 앞 = 서버.읽은번;
  await waitFor(() => expect(서버.읽은번).toBeGreaterThan(앞 + 4));
};

describe('[결과] 여는 곳 (도메인/탐색적테스트 §8.22)', () => {
  it('번호 없이 열면 가장 최근에 종료된 탐색을 읽는다. 실행 중인 것과 시작 전에 중단한 것은 건너뛴다', async () => {
    서버.목록 = 목록({ runs: [줄(17031, { status: 'RUNNING' }), 줄(17020, { status: 'STOPPED', startedAt: null }), 줄(17004)] });
    await 그린다(결과(), { id: undefined });
    expect(서버.요청들.map((r) => r.path)).toEqual(['/api/explore?service=CAT', '/api/explore/runs/17004']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('탐색 #17004 결과');
  });

  it('번호 없이 연 뒤에 다른 탐색이 종료되어도 보던 탐색을 다시 읽는다', async () => {
    window.history.replaceState(null, '', '#/explore/runs');
    await 그린다(결과({ findings: [재현(1)] }), { id: undefined });
    서버.목록 = 목록({ runs: [줄(17030), 줄(17004)] });
    서버.요청들.length = 0;
    fireEvent.click(버튼('결함 아님'));
    물음누름('결함 아님');
    await waitFor(() => expect(버튼('결함 확정').disabled).toBe(false));
    expect(서버.요청들.map((r) => r.path)).toContain('/api/explore/runs/17004');
    expect(서버.요청들.map((r) => r.path)).not.toContain('/api/explore/runs/17030');
  });

  it('종료된 탐색이 없으면 탐색 기록 표만 보인다', async () => {
    서버.목록 = 목록();
    render(<ExploreResults service="CAT" 쓰나 />);
    expect(await screen.findByText('아직 탐색 기록이 없습니다')).toBeTruthy();
  });

  it('주소의 결함 의심을 연다. 재현되지 않은 것이면 [재현 안 됨] 탭이고, 없는 번호면 첫 미판정이다', async () => {
    const run = 결과({ findings: [재현(1, 1, { verdict: 'ASK' }), 재현(2), 재현(3), 의심(4, 1, { repro: { state: 'NOT_CHECKED', seen: [], why: '60분이 되었습니다', image: false, video: null } })] });
    const { rerender } = await 그린다(run, { finding: 3 });
    expect(영역('의심 3')).toBeTruthy();
    rerender(<ExploreResults service="CAT" id={17004} 쓰나 finding={1} />);
    expect(영역('의심 1')).toBeTruthy();
    cleanup();
    await 그린다(run, { finding: 4 });
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain('재현 안 됨');
    cleanup();
    await 그린다(run, { finding: 99 });
    expect(영역('의심 2')).toBeTruthy();
  });

  it('헤더에 시작 시각 · 빌드 · 목표 수 · 디바이스 · 요청한 사람 · 토큰 사용량을 적고, 실패한 탐색은 이유를 보인다', async () => {
    const { container } = await 그린다(결과({ status: 'FAILED', error: '빈 PC가 없습니다', tokens: 1234567 }));
    const 글 = container.querySelector('.head-meta')?.textContent ?? '';
    for (const 것 of ['실패', '빌드 2.1.3', '목표 1개', 'Windows PC pc-pc1', '요청 테스터', '토큰 사용량 1,234,567']) expect(글).toContain(것);
    expect(screen.getByText('탐색이 실패했습니다 · 빈 PC가 없습니다')).toBeTruthy();
  });

  it('다른 탐색을 선택하면 그 결과 주소로 간다', async () => {
    await 그린다(결과());
    fireEvent.change(screen.getByRole('combobox', { name: '다른 탐색 결과' }), { target: { value: '16988' } });
    expect(window.location.hash).toBe('#/explore/runs/16988?service=CAT');
  });
});

describe('[결과] 판정', () => {
  it('판정을 한 번 확인하고 보낸 뒤 다음 미판정으로 이동한다. 주소도 그 결함 의심이다', async () => {
    await 그린다(결과({ btsLinked: true, findings: [재현(1), 재현(2, 1, { verdict: 'NOT_DEFECT' }), 재현(3)] }));
    서버.뒤 = () => (서버.상세 = 결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', judgedBy: '맥시', issue: { state: 'PENDING' } }), 재현(2, 1, { verdict: 'NOT_DEFECT' }), 재현(3)] }));
    fireEvent.click(버튼('결함 확정'));
    물음누름('취소');
    expect(판정요청()).toEqual([]);
    fireEvent.click(버튼('결함 확정'));
    expect(screen.getByRole('dialog', { name: '결함 확정으로 판정할까요?' }).textContent).toContain('Issue Bunker에 이슈를 등록하고');
    물음누름('결함 확정');
    await waitFor(() => expect(영역('의심 3')).toBeTruthy());
    expect(판정요청()).toEqual([{ method: 'PUT', path: '/api/explore/findings/1/verdict', body: { verdict: 'CONFIRMED' } }]);
    expect(window.location.hash).toBe('#/explore/runs/17004?service=CAT&finding=3');
  });

  it('확인 버튼을 두 번 눌러도 요청은 한 번이고, 보내는 동안 버튼이 잠긴다', async () => {
    let 풀기 = (): void => undefined;
    await 그린다(결과({ findings: [재현(1)] }));
    서버.기다림 = new Promise((r) => (풀기 = r));
    fireEvent.click(버튼('기획 확인'));
    const 확인 = within(screen.getByRole('dialog')).getByRole('button', { name: '기획 확인' });
    act(() => {
      확인.click();
      확인.click();
    });
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(버튼('결함 아님').disabled).toBe(true);
    풀기();
    await waitFor(() => expect(버튼('결함 아님').disabled).toBe(false));
    expect(판정요청()).toHaveLength(1);
  });

  it('다른 사람이 먼저 등록해 409 면 다시 읽어 그 상태를 보이고 그 자리에 머문다', async () => {
    await 그린다(결과({ findings: [재현(1), 재현(2)] }));
    서버.거절['PUT /api/explore/findings/1/verdict'] = { status: 409, body: { error: 'ALREADY_REGISTERED' } };
    fireEvent.click(버튼('결함 아님'));
    서버.상세 = 결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', judgedBy: '다른 사람', issue: { key: 'CGQ-32', url: 'https://bunker.test/CGQ-32' } }), 재현(2)] });
    물음누름('결함 아님');
    expect((await screen.findByRole('alert')).textContent).toContain('그 사이 이슈를 등록했거나 등록하는 중이라');
    const 칸 = 영역('의심 1');
    expect(칸.getByRole('link', { name: 'Issue Bunker CGQ-32 ↗' }).getAttribute('href')).toBe('https://bunker.test/CGQ-32');
    expect(칸.getByText(/다른 사람/)).toBeTruthy();
    expect(버튼('결함 확정').getAttribute('aria-pressed')).toBe('true');
    expect(버튼('결함 아님').disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('이미 누른 판정을 다시 누르면 미판정으로 변경하고 이동하지 않는다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { verdict: 'ASK', judgedBy: '맥시', judgedAt: '2026-12-24T03:00:00.000Z' }), 재현(2)] }), { finding: 1 });
    fireEvent.click(버튼('기획 확인'));
    물음누름('미판정으로 변경');
    await waitFor(() => expect(판정요청()[0]?.body).toEqual({ verdict: null }));
    await waitFor(() => expect(버튼('결함 아님').disabled).toBe(false));
    expect(영역('의심 1')).toBeTruthy();
  });

  it('← → 로 이동하고 C · N · P 로 판정을 묻는다. 한글 입력 상태에서도 된다', async () => {
    await 그린다(결과({ findings: [재현(1), 재현(2)] }));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(영역('의심 2')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(영역('의심 2')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(영역('의심 1')).toBeTruthy();
    for (const [키, 이름] of [[{ key: 'c' }, '결함 확정'], [{ key: 'N' }, '결함 아님'], [{ key: 'ㅔ', code: 'KeyP' }, '기획 확인']] as const) {
      fireEvent.keyDown(window, 키);
      expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain(이름);
      물음누름('취소');
    }
    fireEvent.keyDown(window, { key: 'c', metaKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('입력 필드에 글을 적는 중이거나 다른 창이 떠 있거나 다른 탭이면 단축키가 듣지 않는다', async () => {
    await 그린다(결과({ findings: [재현(1), 재현(2)] }));
    const 필드 = document.body.appendChild(document.createElement('textarea'));
    for (const key of ['c', 'n', 'p', 'ArrowRight']) fireEvent.keyDown(필드, { key });
    필드.remove();
    const 창 = document.body.appendChild(document.createElement('div'));
    창.setAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    창.remove();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(영역('의심 1')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('tab', { name: /결함 의심/ }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain('목표별 기록');
    fireEvent.keyDown(window, { key: 'c' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('실행 read 만 있으면 판정 버튼과 단축키가 없고 판정과 이슈만 보인다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', judgedBy: '맥시' }), 재현(2)] }), { 쓰나: false, finding: 1 });
    for (const 이름 of ['결함 확정', '결함 아님', '기획 확인', 'Issue Bunker 등록']) expect(screen.queryByRole('button', { name: 이름 })).toBeNull();
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(영역('의심 1').getByText('결함 확정 ·', { exact: false })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(영역('의심 2')).toBeTruthy();
  });

  it('필터는 미판정과 결함 확정만 남긴다. 맞는 것이 없으면 없다고 적는다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { verdict: 'ASK' }), 재현(2)] }), { finding: 1 });
    fireEvent.click(버튼('미판정 1'));
    expect(within(screen.getByRole('navigation', { name: '결함 의심 목록' })).getAllByRole('button')).toHaveLength(1);
    expect(영역('의심 2')).toBeTruthy();
    fireEvent.click(버튼('결함 확정 0'));
    expect(screen.getByText('표시할 결함 의심이 없습니다')).toBeTruthy();
    fireEvent.click(버튼('전체 2'));
    expect(영역('의심 1')).toBeTruthy();
  });
});

describe('[결과] 이슈 상태', () => {
  it('등록하는 중이면 다시 읽다가 번호가 오면 링크를 보인다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', issue: { state: 'PENDING' } })] }));
    expect(screen.getByText('Issue Bunker에 등록하는 중')).toBeTruthy();
    expect(버튼('결함 아님').disabled).toBe(true);
    서버.상세 = 결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', issue: { key: 'CGQ-7', url: null } })] });
    expect(await screen.findByText('Issue Bunker CGQ-7')).toBeTruthy();
  });

  it('등록을 포기했으면 이유와 [Issue Bunker 등록]을 보이고, 한 번 확인한 뒤 다시 등록한다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { verdict: 'CONFIRMED', issue: { state: 'GAVE_UP', reason: '프로젝트가 없습니다' } })] }));
    expect(screen.getByText('Issue Bunker 등록 실패 · 프로젝트가 없습니다')).toBeTruthy();
    expect(버튼('결함 아님').disabled).toBe(false);
    fireEvent.click(버튼('Issue Bunker 등록'));
    expect(서버.변경들()).toEqual([]);
    물음누름('Issue Bunker 등록');
    await waitFor(() => expect(서버.변경들().map((r) => [r.method, r.path])).toEqual([['POST', '/api/explore/findings/1/issue']]));
  });

  it('Issue Bunker 를 연결하지 않았으면 등록 버튼이 없고, 확인 창도 등록하지 않는다고 알린다', async () => {
    await 그린다(결과({ btsLinked: false, findings: [재현(1, 1, { verdict: 'CONFIRMED' }), 재현(2)] }), { finding: 1 });
    expect(screen.queryByRole('button', { name: 'Issue Bunker 등록' })).toBeNull();
    expect(screen.getByText('Issue Bunker를 연결하면 이슈를 등록할 수 있습니다')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'c' });
    expect(screen.getByRole('dialog').textContent).toContain('이슈는 등록하지 않습니다');
  });
});

describe('[결과] 다시 읽기', () => {
  it('실행 중이면 계속 다시 읽고, 보던 결함 의심 · 필터 · 탭은 그대로다', async () => {
    const 둘 = [재현(1), 재현(2)];
    await 그린다(결과({ status: 'RUNNING', findings: 둘 }));
    fireEvent.click(버튼('미판정 2'));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    서버.상세 = 결과({ status: 'RUNNING', findings: [재현(1), 재현(2, 1, { verdict: 'NOT_DEFECT', judgedBy: '다른 사람' }), 재현(3)] });
    expect(await screen.findByText(/다른 사람/)).toBeTruthy();
    expect(영역('의심 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /목표별 기록/ }));
    await 다시읽힘();
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain('목표별 기록');
    fireEvent.click(screen.getByRole('tab', { name: /결함 의심/ }));
    expect(영역('의심 2')).toBeTruthy();
  });

  it('종료된 탐색은 다시 읽지 않고, 다시 읽기가 실패하면 화면을 두고 이유를 적는다', async () => {
    await 그린다(결과({ findings: [재현(1)] }));
    const 앞 = 서버.읽은번;
    await new Promise((r) => setTimeout(r, 60));
    expect(서버.읽은번).toBe(앞);
    cleanup();
    await 그린다(결과({ status: 'RUNNING', findings: [재현(1)] }));
    서버.거절['GET /api/explore/runs/17004'] = { status: 500, body: { error: 'INTERNAL', detail: '연결이 끊겼습니다' } };
    expect((await screen.findByRole('alert')).textContent).toContain('연결이 끊겼습니다');
    expect(영역('의심 1')).toBeTruthy();
    서버.거절 = {};
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('결함 의심이 하나도 없으면 없다고 적고 [목표별 기록]으로 보낸다. 실행 중에 처음 재현되면 바로 보인다', async () => {
    await 그린다(결과({ status: 'RUNNING' }));
    expect(screen.getByText('재현된 결함 의심이 없습니다')).toBeTruthy();
    서버.상세 = 결과({ status: 'RUNNING', findings: [재현(5)] });
    expect(await screen.findByRole('region', { name: '의심 5' })).toBeTruthy();
    cleanup();
    await 그린다(결과());
    fireEvent.click(버튼('목표별 기록'));
    expect(screen.getByText('해 본 것')).toBeTruthy();
  });
});

describe('[결과] 영상과 그림', () => {
  const 자리 = { part: 2, at: 5 };
  const 영상 = () => document.querySelector('video');

  it('일이 일어난 때의 10초 앞부터 재생하고, 이어지는 조각이 없으면 처음으로 돌아간다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { video: 자리, image: true })] }));
    expect(영상()!.getAttribute('src')).toBe('/api/explore/findings/1/video?which=explore&part=1');
    expect(영상()!.getAttribute('poster')).toBe('/api/explore/findings/1/image?which=explore');
    expect(영상()!.getAttribute('preload')).toBe('none');
    fireEvent.loadedMetadata(영상()!);
    expect(영상()!.currentTime).toBe(175);
    fireEvent.ended(영상()!);
    expect(영상()!.getAttribute('src')).toContain('part=2');
    fireEvent.ended(영상()!);
    expect(영상()!.getAttribute('src')).toContain('part=3');
    fireEvent.error(영상()!);
    await waitFor(() => expect(영상()!.getAttribute('src')).toContain('part=1'));
  });

  it('30일이 되지 않았는데 녹화가 없으면 보관 기간이 지났다고 하지 않고, 그 밖의 오류면 열지 못했다고 적고 그림을 보인다', async () => {
    const run = 결과({ findings: [재현(1, 1, { video: 자리, image: true })] });
    서버.거절['GET /api/explore/findings/1/video'] = { status: 404, body: { error: 'GONE' } };
    await 그린다(run);
    fireEvent.error(영상()!);
    expect(await screen.findByText('Device VISION에 이 영상이 없습니다. 아직 준비하는 중이거나 이미 삭제되었습니다')).toBeTruthy();
    expect(screen.getByRole('img', { name: '의심 1 순간의 게임 화면' })).toBeTruthy();
    cleanup();
    서버.거절['GET /api/explore/findings/1/video'] = { status: 503, body: { error: 'FARM_UNAVAILABLE' } };
    await 그린다(run);
    fireEvent.error(영상()!);
    expect(await screen.findByText('영상을 열지 못했습니다. Windows PC가 꺼져 있을 수 있습니다')).toBeTruthy();
  });

  it('30일이 지난 탐색은 누르기 전에 보관 기간이 지났다고 적는다', async () => {
    const 옛날 = '2026-01-02T00:00:00.000Z';
    await 그린다(결과({ finishedAt: 옛날, goals: [실행목표(1, { status: 'DONE', finishedAt: 옛날 })], findings: [재현(1, 1, { video: 자리 })] }));
    expect(screen.getByText('영상 보관 기간이 지났습니다')).toBeTruthy();
    expect(screen.getByText('그림이 없습니다')).toBeTruthy();
    expect(영상()).toBeNull();
  });

  it('한쪽만 있으면 그것을 열고 없는 쪽 버튼을 잠근다. 둘 다 없으면 없다고 적는다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { repro: { state: 'REPRODUCED', seen: [], why: null, image: true, video: null } }), 재현(2)] }));
    expect(버튼('탐색 영상').disabled).toBe(true);
    expect(버튼('재현 그림').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('img').getAttribute('src')).toBe('/api/explore/findings/1/image?which=repro');
    expect(screen.getByText('영상이 없습니다')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('영상과 그림이 없습니다')).toBeTruthy();
  });
});

describe('[결과] 근거와 기록', () => {
  it('재현 횟수와 재현 확인에서 본 것 · 값 변화 · 게임 오류를 보인다', async () => {
    await 그린다(결과({ findings: [재현(1, 1, { basis: 'INCONSISTENT', values: [{ at: '03:41.2', text: '고기 10 → 15' }], errors: 'NullReferenceException' })] }));
    const 글 = screen.getByRole('region', { name: '의심 1' }).textContent ?? '';
    for (const 것 of ['탐색 중 3회 중 2회 · 재현 확인 2회 중 1회', '재현됨 고기가 줄지 않았다', '재현 안 됨 고기가 하나 줄었다', '앞뒤가 안 맞음 REQ-001', 'NullReferenceException', '03:41.2고기 10 → 15']) expect(글).toContain(것);
  });

  it('목표마다 해 본 것 · 못 해 본 것 · 기획 질문 · 종료한 이유를 보이고, 맵의 핀과 결함 의심이 서로 이어진다', async () => {
    const 맵 = { origin: [10, 20] as [number, number], size: [3, 2] as [number, number], cell: 1 as const, cells: '112341' };
    await 그린다(
      결과({
        goals: [실행목표(1, { status: 'DONE', endReason: 'TIME', tried: [{ text: '창 열기', count: 12 }], notTried: [{ text: '보스', why: '가지 못함' }], questions: ['의도인가'] }), 실행목표(2, { status: 'DONE', endReason: 'AI', title: '맵 점검', map: 맵 })],
        findings: [재현(1), 재현(2, 2, { pos: [11.5, 21.5] })],
      }),
    );
    fireEvent.click(screen.getByRole('tab', { name: /목표별 기록/ }));
    for (const 글 of ['창 열기', '12회', '보스', '가지 못함', '의도인가']) expect(screen.getByText(글, { exact: false })).toBeTruthy();
    expect(screen.getByText(/60분이 되어 종료했습니다/)).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /결함 의심/ }));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(버튼('맵에서 위치 보기'));
    expect(screen.getByRole('img', { name: '맵 점검 결과 맵' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((x) => x.textContent)).toEqual(expect.arrayContaining(['걸어 본 칸 3', '갈 수 없는 칸 1', '걷지 못한 칸 2 (세 번 걸어도 닿지 못함 1)']));
    fireEvent.click(screen.getByRole('button', { name: /의심 2/ }));
    expect(영역('의심 2')).toBeTruthy();
  });

  it('[재현 안 됨]에는 재현되지 않은 것과 확인하지 못한 것이 이유와 같이 있고 판정 버튼이 없다', async () => {
    const 안된 = (id: number, state: 'NOT_REPRODUCED' | 'NOT_CHECKED', why: string | null) => 의심(id, 1, { repro: { state, seen: state === 'NOT_CHECKED' ? [] : [{ text: '늦지 않았다', same: false }, { text: '똑같았다', same: false }], why, image: false, video: null } });
    await 그린다(결과({ findings: [안된(1, 'NOT_REPRODUCED', null), 안된(2, 'NOT_CHECKED', '빈 PC가 없었습니다')] }));
    fireEvent.click(screen.getByRole('tab', { name: /재현 안 됨/ }));
    expect(screen.getByText('재현 확인 2회 모두 나오지 않음')).toBeTruthy();
    expect(screen.getByText('늦지 않았다')).toBeTruthy();
    expect(screen.getByText('확인하지 못함')).toBeTruthy();
    expect(screen.getByText('빈 PC가 없었습니다')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '결함 확정' })).toBeNull();
  });

  it('영어 화면에 한국어가 남지 않는다', async () => {
    const 영 = { title: 'finding', steps: ['go'], expected: 'a', actual: 'b', basisText: 'c' };
    서버.상세 = 결과({
      by: 'me', status: 'FAILED', error: 'boom', tokens: 10,
      goals: [실행목표(1, { status: 'DONE', endReason: 'ERROR', title: 'goal', map: { origin: [0, 0], size: [5, 1], cell: 1, cells: '01234' } })],
      findings: [재현(1, 1, { ...영, pos: [1, 0], verdict: 'CONFIRMED', issue: { state: 'GAVE_UP', reason: 'x' }, repro: { state: 'REPRODUCED', seen: [{ text: 's', same: true }, { text: 's', same: null }], why: null, image: true, video: null } }), 의심(2, 1, { ...영, repro: { state: 'NOT_REPRODUCED', seen: [{ text: 's', same: false }], why: null, image: false, video: null } })],
    });
    서버.목록 = 목록({ runs: [줄(17004, { by: 'me' })] });
    const { container } = render(<언어함 value="en"><ExploreResults service="CAT" id={17004} 쓰나 /></언어함>);
    await screen.findByRole('tablist');
    const 없다 = () => expect(container.innerHTML.replaceAll(/<style.*?<\/style>/gs, '')).not.toMatch(/[가-힣]/);
    없다();
    fireEvent.click(screen.getByRole('button', { name: 'Not a defect' }));
    없다();
    fireEvent.keyDown(document, { key: 'Escape' });
    for (const 탭 of [/Goal records/, /Not reproduced/]) {
      fireEvent.click(screen.getByRole('tab', { name: 탭 }));
      없다();
    }
  });
});
