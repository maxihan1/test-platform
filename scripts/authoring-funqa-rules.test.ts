// fun QA 규칙 충돌 검사 — 규칙 목록이 옛 줄을 짚는지, 그리고 지금 fun QA 세션이 같이 읽는 지침 · 프롬프트에 충돌이 없는지
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 리포트프롬프트, 지표프롬프트 } from './authoring-funqa.js';
import { 펀QA규칙충돌 } from './authoring-funqa-rules.js';
import { 학습프롬프트 } from './authoring-learn-prompt.js';
import { 놀이치트막음 } from './authoring-learn-play.js';

describe('fun QA 규칙 충돌', () => {
  it('옛 규칙을 예외 없이 적은 줄을 짚고, 같은 줄에 fun QA 예외를 적으면 넘긴다', () => {
    const 글들 = [
      { 자리: 'game-learn.md', 글: '배우기는 모든 수단을 쓴다\n배우기는 모든 수단을 쓴다(fun QA 게임플레이에서는 안 쓴다)' },
      { 자리: 'game-learn-play.md', 글: '한 곳을 열 판 해 보고 못 깨면 다음 맵\n한 곳을 열 판 해 보고 못 깨면 다음 맵(fun QA 는 학습이 닫히고 측정이 남은 곳은 상한 없음)' },
      { 자리: 'game-learn.md', 글: '배우기는 열 판까지 한다' },
      { 자리: 'funqa-author.md', 글: '시뮬불가로 닫힌 스테이지는 못잼에 이유를 적는다\n시뮬불가 · 미클리어는 못잼 이유가 아니다' },
    ];
    expect(펀QA규칙충돌(글들)).toEqual([
      expect.stringMatching(/^game-learn\.md:1 fun QA 는 치트 없이/),
      expect.stringMatching(/^game-learn-play\.md:1 fun QA 에서 학습이 닫히고 지표 측정이 남은/),
      expect.stringMatching(/^funqa-author\.md:1 fun QA 의 못잼은/),
    ]);
  });

  const 자료 = mkdtempSync(join(tmpdir(), 'funqa-rules-'));
  afterAll(() => rmSync(자료, { recursive: true, force: true }));
  const 지침 = (이름: string) => ({ 자리: 이름, 글: readFileSync(join('.claude/skills/tpx-author/references', 이름), 'utf8') });

  it('fun QA 세션이 같이 읽는 지침 · 프롬프트 · 막는 글에 충돌이 없다', () => {
    const 재료 = { 서비스: 'CAT', 폴더: 'cat', 자료, 화면: { 못읽음: 'ㄱ', 게임: true as const, PC: { 패드: [] } }, 계획: [], 지금판: join(자료, 'prd-now.json'), 항목수: 0, 가이드: null };
    const 배울것 = { 빈종류: [], 궁금: [], 안잰글: [], 안써봄: [], 빌드다름: [], 게임글: [], 번호: [] };
    const 글들 = [
      ...['game-learn.md', 'game-learn-play.md', 'funqa-author.md', 'funqa-report.md'].map(지침),
      { 자리: '게임플레이 프롬프트', 글: 학습프롬프트(재료 as never, { 배울것, 남은분: 0, 놓음: false, 못올림: [], 부분: false, 차례: 2, 단계: '게임플레이', 펀QA: true } as never) },
      { 자리: '지표 프롬프트', 글: 지표프롬프트('CAT', 자료) },
      { 자리: '리포트 프롬프트', 글: 리포트프롬프트('CAT', 자료) },
      { 자리: '치트 막는 글 프롬프트', 글: 놀이치트막음('게임플레이', '웨이브 넘기기') ?? '' },
    ];
    expect(펀QA규칙충돌(글들)).toEqual([]);
  });
});
