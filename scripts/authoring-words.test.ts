// authoring-words.ts — 작성 AI 가 쓴 글의 단어 검사와 결과 요약 다시 받기
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 걸리면한번더, 걸린말, 결과걸림, 배운줄걸림, 요약단어되받기, 이어묻기인자, 작성글검사, 출력단어되묻기 } from './authoring-words.js';

describe('결과걸림', () => {
  it('정한 필드 아래 글만 보고, 맵 · 목록은 같은 표로 내려가며, null 필드 아래는 안 본다', () => {
    const 값 = { notes: { 로그인: '새로 만든 판' }, url: '/api/새로', items: ['돌려 본 페이지'], basis: null, key: '판' };
    expect(결과걸림(값, { notes: '화면', items: '화면' })).toEqual([
      'notes.로그인 "새로 만든 판" — "판" → 버전 / 버전 기록 / 현재 버전 / 이전 버전 / 2차 시안 (뜻이 맞는 것 하나) · "새로" → 신규',
      'items[0] "돌려 본 페이지" — "돌려" → 실행 / 실행 중 (뜻이 맞는 것 하나)',
    ]);
    expect(결과걸림([{ key: '견준 값', name: '두 값을 견준다' }], { '*': '케이스', key: null })).toEqual(['[0].name "두 값을 견준다" — "견준" → 비교']);
  });

  it('배운 줄은 글(text)만 §3 으로 본다 — 이름 · 키 · 플레이 기록과 맞춰 보는 data 는 안 본다', () => {
    expect(
      배운줄걸림([{ kind: 'ODD', key: '둘레', screen: '빠르기', reqIds: ['잰다'], name: '설치물 둘레', learned: { text: '두 값을 견준다', data: { 근거: '세 번 잰 값', text: '빠르기' } } }]),
    ).toEqual(['[0].learned.text "두 값을 견준다" — "견준" → 비교']);
  });
});

describe('걸리면한번더', () => {
  const 걸림 = (s: string) => 걸린말(s, '화면');

  it('안 걸리면 다시 묻지 않는다', async () => {
    const 다시 = vi.fn();
    expect(await 걸리면한번더('실행했다', 걸림, 다시, 't')).toBe('실행했다');
    expect(다시).not.toHaveBeenCalled();
  });

  it('걸리면 걸린 말을 실어 한 번만 묻고, 덜 걸린 쪽을 쓴다 — 못 받거나 더 걸리면 처음 것', async () => {
    const 다시 = vi.fn(async () => '실행했다');
    expect(await 걸리면한번더('돌려 봤다', 걸림, 다시, 't')).toBe('실행했다');
    expect(다시).toHaveBeenCalledWith(['"돌려" → 실행 / 실행 중 (뜻이 맞는 것 하나)']);
    expect(await 걸리면한번더('돌려 봤다', 걸림, async () => null, 't')).toBe('돌려 봤다');
    expect(await 걸리면한번더('돌려 봤다', 걸림, async () => '새로 돌려 본 판', 't')).toBe('돌려 봤다');
  });
});

describe('출력단어되묻기', () => {
  const 흐름 = '{"type":"system","session_id":"s-1"}\n';
  const 자식 = (코드: number | null, 거둠 = true) => ({ 낸것: 흐름, 인자: ['-p', '--model', 'x'], 부르기: vi.fn(async () => ({ 코드 })), 거두기: vi.fn(async () => 거둠) });

  it('같은 세션을 이어 부르고 거둔 뒤 다시 읽은 몸을 쓴다', async () => {
    const 손 = 자식(0);
    const 몸 = await 출력단어되묻기({ summary: '돌려 봤어요' }, { summary: '화면' }, 't', 손, () => ({ summary: '실행했어요' }));
    expect(몸).toEqual({ summary: '실행했어요' });
    expect(손.부르기).toHaveBeenCalledWith(['-p', '--resume', 's-1', '--model', 'x'], expect.stringContaining('"돌려" → 실행'));
    expect(손.거두기).toHaveBeenCalled();
  });

  it('다시 띄운 자식을 거두지 못하면 null — 부르는 쪽이 올리지 않는다. 자식이 실패하면 처음 몸', async () => {
    expect(await 출력단어되묻기({ summary: '돌려 봤어요' }, { summary: '화면' }, 't', 자식(0, false), () => ({ summary: '실행' }))).toBeNull();
    expect(await 출력단어되묻기({ summary: '돌려 봤어요' }, { summary: '화면' }, 't', 자식(1), () => ({ summary: '실행' }))).toEqual({ summary: '돌려 봤어요' });
  });

  it('세션 번호가 없으면 부르지 않는다', async () => {
    const 손 = { ...자식(0), 낸것: '' };
    expect(await 출력단어되묻기({ summary: '돌려 봤어요' }, { summary: '화면' }, 't', 손, () => null)).toEqual({ summary: '돌려 봤어요' });
    expect(손.부르기).not.toHaveBeenCalled();
  });

  it('이어묻기인자는 -p 로 시작하지 않는 인자를 거절한다', () => {
    expect(() => 이어묻기인자(['--model', 'x'], 's')).toThrow('-p');
  });
});

describe('걸린말', () => {
  it('§1 은 플랫폼 말을, §3 은 앱 동작 문장의 말을 짚는다 — 인용 · 코드 · 경로 안은 넘긴다', () => {
    expect(걸린말('케이스를 다시 돌려 봤다', '화면')).toEqual(['"돌려" → 실행 / 실행 중 (뜻이 맞는 것 하나)']);
    expect(걸린말('"돌려 보기" 버튼 · `돌려` · [돌려] 탭', '화면')).toEqual([]);
    expect(걸린말('적 머리 위에 숫자가 뜬다', '케이스')).toEqual([]);
    expect(걸린말('두 값을 견줬다', '케이스')).toEqual(['"견줬" → 비교']);
  });

  it('쓰는 말이 여럿인 줄은 목록 전체를 싣는다 — 첫 말만 주면 뜻이 뒤집힌다', () => {
    expect(걸린말('결제 케이스 1건 실패', '화면')).toEqual(['"실패" → Pass / Fail / Not tested / Blocked (뜻이 맞는 것 하나)']);
    expect(걸린말('사람 몫으로 남긴 케이스', '화면')).toEqual(['"사람 몫" → 자동 선택 / 직접 추가 (뜻이 맞는 것 하나)']);
  });
});

describe('작성글검사', () => {
  it('기획서 결과 파일 · 차이 목록 · 보류 사유를 본다 — 자료 폴더는 기준 목록 파일이 있는 곳이다', () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'authoring-words-'));
    try {
      mkdirSync(join(자료, 'out'));
      writeFileSync(join(자료, 'out', 'prd.json'), JSON.stringify({
        items: [
          { reqId: 'X-REQ-001', text: '아이템을 고르면 적 머리 위에 숫자가 뜬다', status: 'CONFIRMED' },
          { reqId: 'X-REQ-002', text: '레벨 1 과 레벨 2 를 견준다', status: 'NEEDS_CHECK', observed: { text: '피해 6', proposal: '피해는 6 이다' }, checkReason: '화면에서 글을 지웠는지는 확인하지 못했어요' },
        ],
        notRequirements: [{ ref: 'SCR-001', reason: '화면 ID 라서 지웠다' }],
      }));
      writeFileSync(join(자료, 'out', 'diffs.json'), JSON.stringify([{ no: 'D1', doc: '저장', screen: '두 값을 견준다' }]));
      const 줄 = 작성글검사(join(자료, 'tests-base.z'), [{ tcId: 'X-FN-001', held: '보류 — 결제 대기 주문을 고를 수 없다' }, { tcId: 'X-FN-002' }]);
      expect(줄).toEqual([
        'prd.json X-REQ-002 text "레벨 1 과 레벨 2 를 견준다" — "견준" → 비교',
        'prd.json X-REQ-002 checkReason "화면에서 글을 지웠는지는 확인하지 못했어요" — "지웠" → 삭제',
        'prd.json notRequirements SCR-001 "화면 ID 라서 지웠다" — "지웠" → 삭제',
        'diffs.json D1 screen "두 값을 견준다" — "견준" → 비교',
        'X-FN-001 held "보류 — 결제 대기 주문을 고를 수 없다" — "고를" → 선택',
        'prd.json 을 수정했으면 `npm run prd:ledger -- <자료 폴더>` 로 요구 목록 사본을 다시 만든다',
      ]);
    } finally {
      rmSync(자료, { recursive: true, force: true });
    }
  });

  it('기준 목록이 없으면 파일 쪽은 건너뛰고 보류 사유만 본다', () => {
    expect(작성글검사(undefined, [{ tcId: 'X-FN-001', held: '보류 — 결제 대기 주문 없음' }])).toEqual([]);
  });

  it('지침이 정한 보류 접두어는 보지 않고 뒤 설명만 본다 — 접두어로 판정 종류를 가른다', () => {
    const 지침보류 = [
      '판정 불가 — 버그로 보임: 세계수 체력이 0 아래로 내려간다',
      '판정 불가 — 자료 어긋남: 기획서 10초 · 데이터 12초',
      '판정 불가 — 데이터끼리 비교: 출현기 표 · 웨이브 표',
      '판정 불가 — 값을 모른다',
      '보류 — 서버 오류 500 이 세 번 났다',
    ];
    expect(작성글검사(undefined, 지침보류.map((held, i) => ({ tcId: `X-FN-00${String(i)}`, held })))).toEqual([]);
    expect(작성글검사(undefined, [{ tcId: 'X-FN-009', held: '판정 불가 — 버그로 보임: 기기를 고르면 꺼진다' }])).toEqual([
      'X-FN-009 held "판정 불가 — 버그로 보임: 기기를 고르면 꺼진다" — "기기" → 디바이스 · "고르" → 선택',
    ]);
  });

  it('이기기 · 매기기 · 당기기 같은 동사는 디바이스 말로 보지 않는다', () => {
    expect(작성글검사(undefined, [{ tcId: 'X-FN-010', held: '판정 불가 — 값을 모른다: 보스를 이기기 전에 번호 매기기와 당기기로 새로고침이 필요하다' }])).toEqual([]);
  });
});

describe('요약단어되받기', () => {
  const 흐름 = (글: string) => [JSON.stringify({ type: 'system', subtype: 'init', session_id: 's-1' }), JSON.stringify({ type: 'result', result: 글, session_id: 's-1' })].join('\n');

  it('결과 요약이 걸리면 같은 세션에 걸린 말을 짚어 다시 받고, 안 걸리면 부르지 않는다', async () => {
    const 받은: string[] = [];
    const 부르기 = async (고치기: (인자: readonly string[]) => string[], 글: string) => {
      받은.push(글, 고치기(['--disallowedTools', 'X']).join(' '));
      return 흐름('결과 요약: 케이스 3건을 실행했다');
    };
    expect(await 요약단어되받기('결과 요약: 케이스 3건을 돌려 봤다', 's-1', 부르기)).toBe('결과 요약: 케이스 3건을 실행했다');
    expect(받은[0]).toContain('"돌려" → 실행');
    expect(받은[1]).toContain('--resume s-1');
    expect(await 요약단어되받기('결과 요약: 케이스 3건을 실행했다', 's-1', 부르기)).toBe('');
    expect(await 요약단어되받기('케이스를 돌려 봤다', undefined, 부르기)).toBe('');
    expect(받은).toHaveLength(2);
  });

  it('정해진 줄 이름("3번 돌려 보기:" 등)은 단어 검사 밖이고, 다시 받은 요약이 줄 이름 · 기계줄을 바꾸면 버린다', async () => {
    const 받은: string[] = [];
    const 부르기 = (답: string) => async (_고치기: (인자: readonly string[]) => string[], 글: string) => {
      받은.push(글);
      return 흐름(답);
    };
    const 요약 = '원장: 12건\n3번 돌려 보기: 12건 · EXIT=0\n테스트 고침 끝: X-FN-001 FIXED';
    expect(await 요약단어되받기(요약, 's-1', 부르기('x'))).toBe('');
    expect(받은).toHaveLength(0);
    const 걸린요약 = `${요약}\n남은 일: 실패 2건을 다시 돌려 봐야 한다`;
    expect(await 요약단어되받기(걸린요약, 's-1', 부르기('원장: 12건\n3번 실행: 12건 · EXIT=0\n테스트 고침 끝: X-FN-001 FIXED\n남은 일: 실패 2건을 다시 실행해야 한다'))).toBe('');
    const 맞는답 = `${요약}\n남은 일: 실패 2건을 다시 실행해야 한다`;
    expect(await 요약단어되받기(걸린요약, 's-1', 부르기(맞는답))).toBe(맞는답);
  });

  it('지침 틀대로 쓴 요약은 다시 묻지 않는다 — 프로그램 출력을 옮긴 줄과 틀이 정한 말은 단어 검사 밖', async () => {
    const 받은: string[] = [];
    const 부르기 = async (_고치기: (인자: readonly string[]) => string[], 글: string) => {
      받은.push(글);
      return '';
    };
    const 요약 = [
      '요구사항 12줄 → 케이스 14건 · 합친 것 0건 · 보류 1건(케이스로 씀) · 목록만 0건',
      '원장: 요구 12 → 케이스 12 · 제외 0 · 빠짐 0',
      '빠진 요구 검사: 통과',
      '코드 형식 검사: 타입 검사 통과 · 케이스 형식 검사 통과',
      '케이스와 요구 목록 맞춰 보기: 통과',
      '3번 돌려 보기: [돌려 보기] 다 돌았다 14건 · 빨강 0줄 · EXIT=0',
      '보조 AI 나눠 맡기기: 안 함',
      '케이스 리뷰: 지적 3건 · 고침 2 · 안 고침 1 · 뺀 케이스 0 · 다시 묶은 프로시저 0 · 안 고친 것 MTW-FN-004 — 자료로 확인했다',
      '일부러 고장 내 보기: 기대 결과 10 을 11 로 변경했다 · MTW-FN-003 문장이 빨개졌다',
      '판정 불가·보류: MTW-FN-009 — 판정 불가 — 버그로 보임: 숫자가 하나 적다',
      '오류 추정: 없음',
      '케이스 목록 파일: docs/cases/MTW.md',
    ].join('\n');
    expect(await 요약단어되받기(요약, 's-1', 부르기)).toBe('');
    expect(받은).toHaveLength(0);
    expect(await 요약단어되받기(`${요약}\n남은 일: 케이스를 고쳐 다시 돌려 봐야 한다`, 's-1', 부르기)).toBe('');
    expect(받은[0]).toContain('"돌려" →');
    expect(받은[0]).toContain('3번 돌려 보기:');
  });

  it('다른 지침이 결과 요약에 더하라는 고정 줄은 틀 그대로 써도 다시 묻지 않는다 — 역방향 줄은 crawl 요약을 옮기는 기계줄', async () => {
    const 틀 = (파일: string, 머리: string) => {
      const 줄 = new RegExp(`\`(${머리}[^\`]*)\``, 'u').exec(readFileSync(new URL(`../.claude/skills/${파일}`, import.meta.url), 'utf8'))?.[1];
      if (줄 === undefined) throw new Error(`${파일} 에 "${머리}" 틀이 없다`);
      return 줄;
    };
    const 줄들 = [
      틀('tpx-author/references/resume.md', '이어받음: 작성 요청'),
      틀('tpx-author/references/continue.md', '이어 작성: 작성 요청'),
      틀('tpx-author/references/apply.md', '반영: 다시 씀'),
      틀('tpx-author/references/apply.md', '화면이 맞음: RUN'),
      틀('tpx-author/references/apply.md', '지우기 제안 —'),
      틀('tpx-author/references/apply.md', 'API 반영:'),
      틀('tpx-author/references/apply.md', '프로시저 케이스 삭제:'),
      틀('tpx-author/references/game.md', '게임 지도: 요소'),
      틀('tpx-cases/references/game.md', '게임 서버 고장:'),
      '역방향: 화면만 · 차이 3건(다름 1 · 화면에만 2 · 문서에만 0) · 저장본 같음 5 · 바뀜 2 · 새 화면 1 · 못 본 화면 1 · 바뀐 화면 케이스 3건 돌림(깨짐 1 · 고침 1 · 값 다름 1 · 못 고침 0) · 예산으로 멈춤 · 비밀번호 점검 깨끗',
    ];
    const 물은: string[] = [];
    for (const 줄 of 줄들) {
      await 요약단어되받기(줄, 's-1', async () => {
        물은.push(줄);
        return '';
      });
    }
    expect(물은).toEqual([]);
  });
});
