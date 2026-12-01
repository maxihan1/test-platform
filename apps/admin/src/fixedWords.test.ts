// 테스트 실행기 · kit · 성능 에이전트 · 작성 스크립트에 박힌 고정 문구가 docs/WORDS.md §1 "쓰지 않는 말"을 쓰지 않는지 본다
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { 사유자리, 서버글, 파일들 } from './wordScan.fixture.js';
import { 낱말표, 정본 } from './wordTable.fixture.js';

const 저장소 = join(dirname(fileURLToPath(import.meta.url)), '../../..');

interface 범위 {
  폴더: string;
  /** 폴더 안에서 이 머리로 시작하는 경로는 통째로 안 본다 — 이유와 같이 적는다 */
  안보는곳: Record<string, string>;
  /** 작성 스크립트는 사람에게 나가는 사유 자리만 본다 */
  사유만?: boolean;
}

const 범위들: 범위[] = [
  { 폴더: 'apps/runner/src', 안보는곳: {} },
  { 폴더: 'apps/runner/scenario', 안보는곳: { 'fixtures/': '시험 재료 케이스 파일이다' } },
  {
    폴더: 'packages/kit/src',
    안보는곳: { 'gameplay/': '게임 세계 코드를 쓰는 AI 와 플레이 기록이 읽는 글이다("[순서]" 줄 등) — 사람 화면 문구가 아니다' },
  },
  { 폴더: 'apps/perf-agent/src', 안보는곳: {} },
  {
    폴더: 'scripts',
    사유만: true,
    안보는곳: { 'authoring-po-merge.ts': 'Page Object 를 합치는 코드가 내는 글이다 — 작성 에이전트 자식이 읽는다' },
  },
];

/** 글 하나만 두는 것 — 글 전체로 적고 이유를 단다 */
const 두는글: Record<string, string> = {
  '판 중간 멈춤 — {}. 게임을 멈춰 뒀다(아래 멈춤 보고)':
    '게임 배우기 AI 가 읽는 출력이다 — 스킬 문서(tpx-author game-learn.md "판 중간 멈춤")와 학습 도구(authoring-learn-play.ts)가 "멈춤 보고"라는 이름으로 가리킨다',
};

/**
 * 글 속에서 지우고 보는 이름 — 케이스가 부르는 kit 함수 이름이라 바꾸지 않는다(계약).
 * 글 전체를 두는 대신 이름만 빼서, 같은 글의 나머지 단어는 계속 본다
 */
const 계약이름: Record<string, string> = {
  폰상태에서: 'kit 함수 이름이다 — 케이스가 부른다',
  폰에파일넣기: 'kit 함수 이름이다 — 케이스가 부른다',
  폰파일있나: 'kit 함수 이름이다 — 케이스가 부른다',
};
const 계약이름무늬 = new RegExp(Object.keys(계약이름).join('|'), 'gu');

/**
 * 말끝 줄("~합니다")만 건너뛰는 곳. Issue Bunker 댓글 · PR 글(`authoring-bugfix*`)은 도메인/BTS "테스트 수정 바퀴"가 해요체로 정했고,
 * Scout(`authoring-chat*`)는 말을 거는 글이라 해요체다(도메인/챗봇 §8.18). serverWords.test.ts 의 `해요체인곳` 과 같은 이유다
 */
const 해요체인곳 = ['scripts/authoring-bugfix', 'scripts/authoring-chat'];

// "러너"는 서버 글에서 그대로 둔다(WORDS.md §1 "작성 실행 도구" 줄) — serverWords.test.ts 와 같다
const 안보는무늬 = new Set(['러너']);

function 본파일들(r: 범위): string[] {
  const 폴더 = join(저장소, r.폴더);
  const 이름 = (p: string) => relative(폴더, p);
  if (!r.사유만) return 파일들(폴더).filter((p) => !Object.keys(r.안보는곳).some((머리) => 이름(p).startsWith(머리)));
  return 파일들(폴더).filter(
    (p) => /^authoring-[^/]*\.ts$/u.test(이름(p)) && !/-fake\.ts$/u.test(p) && !(이름(p) in r.안보는곳),
  );
}

const 줄들 = 낱말표(readFileSync(정본, 'utf8')).filter((z) => !안보는무늬.has(z.무늬.source));
const 글들 = 범위들.flatMap((r) =>
  본파일들(r).flatMap((p) => 서버글(p, readFileSync(p, 'utf8'), r.사유만 ? 사유자리 : undefined).map((g) => ({ ...g, 경로: relative(저장소, p) }))),
);
const 볼글 = 글들.filter((g) => !(g.글 in 두는글));

describe('사유자리 — 작성 스크립트에서 사람에게 나가는 사유만 뽑는다', () => {
  const 뽑기 = (코드: string) => 서버글('x.ts', 코드, 사유자리).map((g) => g.글);

  it('사유 이름 속성 · XxxError 인자 · 실패 · 알린다 함수의 인자를 뽑는다', () => {
    expect(
      뽑기(`
        끝내기({ status: 'FAILED', error: '서버가 거절했다 해서 멈췄다' });
        return { 까닭: '파일을 못 읽었다 그래서' };
        throw new Error('디바이스를 못 잡았다 해서');
        o.알린다('세션이 끝났다 해서');
      `),
    ).toEqual(['서버가 거절했다 해서 멈췄다', '파일을 못 읽었다 그래서', '디바이스를 못 잡았다 해서', '세션이 끝났다 해서']);
  });

  it('PR · 커밋 · 댓글 글을 짓는 함수 안의 글과 분석 · 되돌리기 호출 인자도 뽑는다', () => {
    expect(
      뽑기(`
        export function PR본문() { return ['## 바뀐 것 꼭', '둘째 줄 꼭'].join('\\n'); }
        await 분석('원인 분석만 했어요 꼭');
        return 되돌리기('합치지 못했다 꼭');
      `),
    ).toEqual(['## 바뀐 것 꼭', '둘째 줄 꼭', '원인 분석만 했어요 꼭', '합치지 못했다 꼭']);
  });

  it('사유 자리가 아닌 글(프롬프트 줄을 잇는 join 따위)은 뺀다', () => {
    expect(뽑기("const 글 = ['끝낸다 하고 말한다 꼭', '둘째 줄이다 꼭'].join('\\n');")).toEqual([]);
  });
});

describe('고정 문구 낱말 (docs/WORDS.md §1)', () => {
  it('각 범위의 글을 읽는다', () => {
    for (const 머리 of ['apps/runner/src/', 'packages/kit/src/', 'apps/perf-agent/src/', 'scripts/authoring-']) {
      expect(글들.filter((g) => g.경로.startsWith(머리)).length, 머리).toBeGreaterThan(10);
    }
  });

  it.each(줄들.map((z) => [z.무늬.source, z] as const))('%s 를 고정 문구에 쓰지 않는다', (_무늬, z) => {
    const 건너뜀 = (경로: string) => z.쓰는말 === '~합니다' && 해요체인곳.some((머리) => 경로.startsWith(머리));
    const 어긴것 = 볼글.filter((g) => z.무늬.test(g.글.replace(계약이름무늬, '')) && !건너뜀(g.경로)).map((g) => `${g.경로}:${String(g.줄)} ${g.글}`);
    expect(어긴것, `"${z.쓰는말}" 로 바꾼다 — docs/WORDS.md §1\n${어긴것.join('\n')}`).toEqual([]);
  });

  it('두는 글 목록에 코드에서 사라진 글이 없다', () => {
    const 있는글 = new Set(글들.map((g) => g.글));
    expect(Object.keys(두는글).filter((글) => !있는글.has(글))).toEqual([]);
  });
});
