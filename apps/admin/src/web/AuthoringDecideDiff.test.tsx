// @vitest-environment jsdom
// 결정 목록 기획서와 다름 카드 — 기대 결과 · 화면 값 · 화면 글 · 사진, 같은 질문 묶기, [테스트 수정], 복원 안내 (작성-결정.md "기획서와 다름 카드")
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthoringDecide } from './AuthoringDecide.js';
import type { 결정목록, 결정항목, 보낼고름 } from './decideApi.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 보낸: 보낼고름[][] = [];

vi.mock('./decideApi.js', () => ({
  decideApi: {
    run: (_service: string, _prdVersion: number, picks: 보낼고름[]) => {
      보낸.push(picks);
      return Promise.resolve({ steps: [] });
    },
  },
}));

type 다름항목 = Extract<결정항목, { kind: 'DIFF' }>;
const 다름 = (덮을것: Partial<다름항목> = {}): 결정항목 => ({
  key: 'diff:812:MDA-FN-001', group: 2, kind: 'DIFF', picks: ['BUG', 'EDIT', 'TEST'], blockedBy: null,
  requestId: 812, rootId: 800, tcId: 'MDA-FN-001', name: '닉네임 길이 제한',
  reqs: [{ reqId: 'MDA-REQ-004', text: '닉네임은 20자까지 입력된다', feature: '회원 정보' }],
  statement: '검증 실패: 닉네임 20자 (기대 20 · 화면 21)',
  screen: null, shot: null, running: false,
  env: 'qa', prUrl: 'https://github.com/x/y/pull/9', finishedAt: null,
  ...덮을것,
});
// BRMO #16842 의 스킬 말풍선 Fail 두 건(운영 실제 문장)
const 스킬 = (tcId: string, reqId: string, text: string, 기대: string, 화면: string): 결정항목 =>
  다름({
    key: `diff:16842:${tcId}`, requestId: 16842, rootId: 16829, tcId, name: '', prUrl: null,
    reqs: [{ reqId, text, feature: '직업별 스킬' }],
    statement: `검증 실패: 말풍선에 "${기대}" 가 노출된다 (기대 "${기대}" · 화면 "${화면}")`,
  });
const 탱커 = 스킬('BRMO-FN-SKILL-023', 'BRMO-REQ-727', '탱커 스킬 말풍선 글은 “전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다”다', '전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다', '믿음직한 망치를 힘껏 휘두릅니다');
const 궁수 = 스킬('BRMO-FN-SKILL-024', 'BRMO-REQ-728', '궁수 스킬 말풍선 글은 게임 화면에 보이는 궁수 스킬 글과 같다', '화살 쏘기 — 대상에게 화살을 쏩니다', '대상에게 화살을 쏩니다');
const 질문 = '작성 결과가 기획서와 다릅니다. 어떻게 처리할까요?';

const 목록 = (items: 결정항목[]): 결정목록 => ({ prdVersion: 3, count: items.length, open: [], items, failMore: 0 });
const 그리기 = (items: 결정항목[]) => render(<AuthoringDecide service="MDA" 목록={목록(items)} envs={[]} 다시읽기={() => {}} />);
const 적용 = () => screen.getByRole('button', { name: /^\d+건 적용$/ }) as HTMLButtonElement;
const 적용누름 = () => {
  const 적용칸 = 적용();
  fireEvent.click(적용칸);
  물음누름(적용칸.textContent ?? '');
};

beforeEach(() => {
  보낸.length = 0;
});
afterEach(cleanup);

describe('기획서와 다름 카드 한 장', () => {
  it('결함 판정 탭에 테스트 · 기획서 · 확인 문장과 기대 결과 · 화면 값을 나눠 보이고 [이슈 등록]을 선택하면 그대로 보낸다', async () => {
    그리기([다름()]);
    expect(screen.getByRole('tab', { name: /결함 판정/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(질문)).toBeTruthy();
    expect(screen.getByText(/작성 #812/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '테스트 검토하기' }).getAttribute('href')).toBe('https://github.com/x/y/pull/9');
    expect(screen.getByText('닉네임 20자')).toBeTruthy();
    expect(screen.getByText('20')).toBeTruthy();
    expect(screen.getByText('21')).toBeTruthy();
    expect(screen.queryByText(/같은 질문/)).toBeNull();
    expect(screen.queryByRole('button', { name: '따로 답하기' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '이슈 등록' }));
    expect(screen.getByText('MDA-FN-001 기획서와 다름을 이슈로 등록합니다')).toBeTruthy();
    expect(screen.getByText('등록한 이슈는 Issue Bunker 에서 닫습니다')).toBeTruthy();
    expect(screen.getByText('기획서와 다름 판정 기록은 적용한 뒤 복원할 수 없습니다')).toBeTruthy();
    적용누름();
    await waitFor(() => expect(보낸).toEqual([[{ key: 'diff:812:MDA-FN-001', pick: 'BUG' }]]));
  });

  it('화면 값이 null 이면 읽지 못했다고 적고, 기대 · 화면 꼬리가 없는 확인 문장은 그대로 보인다', () => {
    그리기([다름({ statement: '검증 실패: "길드 창설 완료: ‘QA길드405<시각>’" 알림이 노출된다 (기대 "길드 창설 완료: ‘QA길드40570890’" · 화면 null)' })]);
    expect(screen.getByText('"길드 창설 완료: ‘QA길드405<시각>’" 알림이 노출된다')).toBeTruthy();
    expect(screen.getByText('길드 창설 완료: ‘QA길드40570890’')).toBeTruthy();
    expect(screen.getByText('화면에서 값을 읽지 못했습니다')).toBeTruthy();
    cleanup();
    그리기([다름({ statement: 'Error: 보스를 처치하면 보상 상자가 열린다' })]);
    expect(screen.getByText('Error: 보스를 처치하면 보상 상자가 열린다')).toBeTruthy();
    expect(screen.queryByText('기대 결과')).toBeNull();
    expect(screen.queryByText('화면 값')).toBeNull();
  });

  it('[테스트 수정]은 판정만 보내고 예고 · 복원 안내에 [남은 Fail 수정]이 케이스를 수정한다고 적는다', async () => {
    그리기([다름()]);
    fireEvent.click(screen.getByRole('button', { name: '테스트 수정' }));
    expect(screen.getByText('MDA-FN-001 케이스를 [남은 Fail 수정] 대상에 넣습니다')).toBeTruthy();
    expect(screen.getByText('테스트 수정은 [남은 Fail 수정]을 누르기 전에는 케이스를 변경하지 않습니다')).toBeTruthy();
    expect(screen.queryByText('등록한 이슈는 Issue Bunker 에서 닫습니다')).toBeNull();
    적용누름();
    await waitFor(() => expect(보낸).toEqual([[{ key: 'diff:812:MDA-FN-001', pick: 'TEST' }]]));
  });

  it('[PRD 수정]은 커버하는 요구사항 문장으로 칸이 열리고 [저장]한 문장을 보내며 복원 안내에 버전 기록을 적는다', async () => {
    그리기([다름({ prUrl: null })]);
    expect(screen.queryByRole('link', { name: '테스트 검토하기' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'PRD 수정' }));
    const 칸 = screen.getByRole('textbox', { name: /수정할 요구사항/ }) as HTMLTextAreaElement;
    expect(칸.value).toBe('닉네임은 20자까지 입력된다');
    fireEvent.change(칸, { target: { value: '닉네임은 21자까지 입력된다' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByText('PRD 수정은 PRD 관리 › 버전 기록에서 이전 버전으로 복원합니다')).toBeTruthy();
    적용누름();
    await waitFor(() => expect(보낸).toEqual([[{ key: 'diff:812:MDA-FN-001', pick: 'EDIT', text: '닉네임은 21자까지 입력된다', option: 0 }]]));
  });

  it('Fail 순간 화면 글은 접어 두고, 사진을 찍은 작성이 다르면 그 번호를 적는다', () => {
    그리기([다름({ screen: '닉네임 · 21자까지 입력됨 · 저장', shot: 800 })]);
    expect(screen.getByText('Fail 순간 화면에 있던 글 보기')).toBeTruthy();
    expect(screen.getByText('닉네임 · 21자까지 입력됨 · 저장').closest('details')).not.toBeNull();
    const 사진 = screen.getByRole('img', { name: 'MDA-FN-001 Fail 순간 화면' });
    expect(사진.getAttribute('src')).toBe('/api/authoring/requests/800/screenshots/diff-MDA-FN-001.png');
    expect(screen.getByText('작성 #800에서 찍은 사진입니다')).toBeTruthy();
    cleanup();
    그리기([다름({ shot: 812 })]);
    expect(screen.getByRole('img', { name: 'MDA-FN-001 Fail 순간 화면' })).toBeTruthy();
    expect(screen.queryByText(/에서 찍은 사진입니다/)).toBeNull();
    expect(screen.queryByText('Fail 순간 화면에 있던 글 보기')).toBeNull();
  });

  it('작성이 진행 중이면 최종 확인에서 Pass 하면 카드가 사라진다고 적는다', () => {
    그리기([다름({ running: true })]);
    expect(screen.getByText('작성 #812 진행 중입니다. 최종 확인에서 Pass 하면 이 카드는 사라집니다')).toBeTruthy();
  });

  it('같은 요구사항을 [요구사항 확인] 탭에서도 물으면 그렇게 적는다', () => {
    const 확인: 결정항목 = {
      key: 'check:MDA-REQ-004', group: 2, kind: 'CHECK', picks: ['SAME', 'EDIT'], blockedBy: null, reqId: 'MDA-REQ-004', feature: '회원 정보',
      text: '닉네임은 20자까지 입력된다', checkSince: null, basis: 'SCREEN', options: [], observed: null, reason: null, cases: null,
    };
    그리기([확인, 다름()]);
    fireEvent.click(screen.getByRole('tab', { name: /결함 판정/ }));
    expect(screen.getByText('같은 요구사항을 [요구사항 확인] 탭에서도 묻습니다')).toBeTruthy();
    cleanup();
    그리기([다름()]);
    expect(screen.queryByText('같은 요구사항을 [요구사항 확인] 탭에서도 묻습니다')).toBeNull();
  });

  it('실행 쓰기 권한이 없으면 [이슈 등록]이 없고, 작성 쓰기 권한도 없으면 단추 없이 누가 선택하는지 알린다', () => {
    그리기([다름({ picks: ['EDIT', 'TEST'], blockedBy: 'NO_RUN_WRITE' })]);
    expect(screen.queryByRole('button', { name: '이슈 등록' })).toBeNull();
    expect(screen.getByRole('button', { name: 'PRD 수정' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '테스트 수정' })).toBeTruthy();
    expect(screen.getByText('결함 판정은 실행 쓰기 권한이 있는 사람이 합니다')).toBeTruthy();
    cleanup();
    그리기([다름({ picks: [], blockedBy: 'NO_WRITE' })]);
    expect(screen.queryByRole('button', { name: 'PRD 수정' })).toBeNull();
    expect(screen.getByText('작성 쓰기 권한이 있는 사람이 선택합니다')).toBeTruthy();
  });
});

describe('같은 질문 묶기', () => {
  it('같은 작성 · 같은 기능 · 같은 형태의 확인 문장은 한 장으로 묶고 답 하나가 묶음 안 모든 케이스로 간다', async () => {
    그리기([탱커, 궁수]);
    expect(screen.getAllByText(질문)).toHaveLength(1);
    expect(screen.getByText('같은 질문 2건을 묶었습니다. 선택한 답은 2건 모두에 적용됩니다')).toBeTruthy();
    expect(screen.getByText('믿음직한 망치를 힘껏 휘두릅니다')).toBeTruthy();
    expect(screen.getByText('대상에게 화살을 쏩니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '이슈 등록' }));
    expect(screen.getByText('BRMO-FN-SKILL-023 기획서와 다름을 이슈로 등록합니다')).toBeTruthy();
    expect(screen.getByText('BRMO-FN-SKILL-024 기획서와 다름을 이슈로 등록합니다')).toBeTruthy();
    적용누름();
    await waitFor(() =>
      expect(보낸).toEqual([[{ key: 'diff:16842:BRMO-FN-SKILL-023', pick: 'BUG' }, { key: 'diff:16842:BRMO-FN-SKILL-024', pick: 'BUG' }]]),
    );
  });

  it('[따로 답하기]를 누른 케이스는 묶음에서 나와 그 아래 따로 카드가 된다', () => {
    const { container } = 그리기([탱커, 궁수]);
    fireEvent.click(screen.getAllByRole('button', { name: '따로 답하기' })[0]!);
    expect(screen.getAllByText(질문)).toHaveLength(2);
    expect(screen.queryByText(/같은 질문 2건/)).toBeNull();
    expect(screen.queryByRole('button', { name: '따로 답하기' })).toBeNull();
    const 차례 = [...container.querySelectorAll('.decide-diff > .decide-box > span:nth-child(2) > .prd-id')].map((x) => x.textContent);
    expect(차례).toEqual(['BRMO-FN-SKILL-024', 'BRMO-FN-SKILL-023']);
  });

  it('묶음에서 [PRD 수정]을 누르면 케이스마다 자기 요구사항 문장으로 칸이 열리고 저장한 케이스만 보낸다', async () => {
    그리기([탱커, 궁수]);
    fireEvent.click(screen.getByRole('button', { name: 'PRD 수정' }));
    const 탱커칸 = screen.getByRole('textbox', { name: /^BRMO-FN-SKILL-023 수정할 요구사항/ }) as HTMLTextAreaElement;
    const 궁수칸 = screen.getByRole('textbox', { name: /^BRMO-FN-SKILL-024 수정할 요구사항/ }) as HTMLTextAreaElement;
    expect(탱커칸.value).toBe('탱커 스킬 말풍선 글은 “전투 망치 — 믿음직한 망치를 힘껏 휘두릅니다”다');
    expect(궁수칸.value).toBe('궁수 스킬 말풍선 글은 게임 화면에 보이는 궁수 스킬 글과 같다');
    fireEvent.change(탱커칸, { target: { value: '탱커 스킬 말풍선 글은 “믿음직한 망치를 힘껏 휘두릅니다”다' } });
    fireEvent.click(screen.getAllByRole('button', { name: '저장' })[0]!);
    expect(screen.getByText('저장하지 않은 수정 1건은 빠집니다')).toBeTruthy();
    적용누름();
    await waitFor(() =>
      expect(보낸).toEqual([[{ key: 'diff:16842:BRMO-FN-SKILL-023', pick: 'EDIT', text: '탱커 스킬 말풍선 글은 “믿음직한 망치를 힘껏 휘두릅니다”다', option: 0 }]]),
    );
  });

  // 같은 요구사항을 두 케이스가 커버한 묶음은 운영에 아직 없다(2026-12-20). #16842 의 퀘스트 보상 문장을 두 케이스로 만든다
  it('묶음 안 케이스들이 같은 요구사항을 커버하면 [PRD 수정] 칸은 하나만 열리고 [저장]한 문장이 그 케이스 모두로 간다', async () => {
    const 보상 = (tcId: string) =>
      다름({
        key: `diff:16842:${tcId}`, requestId: 16842, rootId: 16829, tcId, name: '', prUrl: null,
        reqs: [{ reqId: 'BRMO-REQ-656', text: '퀘스트 첫 줄에 보상 골드 150 · 경험치 200 이 보인다', feature: '퀘스트' }],
        statement: '검증 실패: 첫 줄에 이름과 "보상 골드 · 경험치" 글이 표시된다 (기대 "보상 골드 150 · 경험치 200" · 화면 "보상 150 골드 · 200 경험치")',
      });
    그리기([보상('BRMO-FN-QUEST-008'), 보상('BRMO-FN-QUEST-009')]);
    fireEvent.click(screen.getByRole('button', { name: 'PRD 수정' }));
    const 칸들 = screen.getAllByRole('textbox', { name: /수정할 요구사항/ });
    expect(칸들).toHaveLength(1);
    const 새문장 = '퀘스트 첫 줄에 보상 150 골드 · 200 경험치 가 보인다';
    fireEvent.change(칸들[0]!, { target: { value: 새문장 } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.queryByText(/저장하지 않은 수정/)).toBeNull();
    적용누름();
    await waitFor(() =>
      expect(보낸).toEqual([
        [
          { key: 'diff:16842:BRMO-FN-QUEST-008', pick: 'EDIT', text: 새문장, option: 0 },
          { key: 'diff:16842:BRMO-FN-QUEST-009', pick: 'EDIT', text: 새문장, option: 0 },
        ],
      ]),
    );
  });
});
