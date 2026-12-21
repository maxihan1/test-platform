// 폰 나눠 돌리기 검사 — 폰마다 계정 · 혼자 도는 케이스 · 다시 보기 판정 · 덤 폰 잡기 (도메인/작성 §3.6 「폰 여러 대로 나눠 돌린다」)
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 고른폰잡기, 남은할당ms, 덤폰놓기, 덤폰잡기, 빈폰질의, 잡기계속늘리기 } from './authoring-phone-farm.js';
import type { 돌린판 } from './authoring-gate3.js';
import {
  type 한판, 계정번호들, 그때로, 기록자리, 기록종류, 끈묶음읽기, 끈묶음적기, 다음기록번호, 묶음계정글, 묶음기록이름, 옛판으로, 판정말들, 판정하기, 한판들, 혼자도나,
} from './authoring-phone-split.js';

const 주소 = 'http://qa.app.test';
const 계정 = (role: string, loginId: string, baseUrl = 주소, loginPassword = 'pw-123456') => ({ baseUrl, role, loginId, loginPassword });

describe('계정번호들 · 묶음계정글 — 폰마다 일반 회원 계정', () => {
  it('원래 일반 회원이 1, 같은 줄의 「일반 회원 N」이 N — 다른 줄 · 비밀번호 없음 · 원래와 같은 아이디는 안 센다', () => {
    const 글 = JSON.stringify([
      계정('일반 회원', 'qa_user1'),
      계정('일반 회원 3', 'qa_par3'),
      계정('일반 회원 2', 'qa_par2'),
      계정('일반 회원 4', 'qa_par4', 'http://other.test'),
      계정('일반 회원 5', 'qa_par5', 주소, ''),
      계정('일반 회원 6', 'qa_user1'),
      계정('일반 회원 7', 'qa_par2'),
      계정('관리자', 'admin'),
    ]);
    expect(계정번호들(글, `${주소}/api`)).toEqual([1, 2, 3]);
    expect(계정번호들(JSON.stringify([계정('일반 회원 2', 'qa_par2')]), 주소)).toEqual([1]);
    expect(계정번호들(undefined, 주소)).toEqual([1]);
    expect(계정번호들('깨짐', 주소)).toEqual([1]);
  });

  it('k 번 묶음은 그 줄 일반 회원 자리에 「일반 회원 k」 계정을 넣고 다른 줄 · 다른 역할은 그대로 둔다', () => {
    const 글 = JSON.stringify([계정('일반 회원', 'qa_user1'), 계정('일반 회원', 'web_user', 'http://web.test'), 계정('관리자', 'admin'), 계정('일반 회원 2', 'qa_par2')]);
    expect(묶음계정글(글, 주소, 1)).toBe(글);
    const 바꾼 = JSON.parse(묶음계정글(글, 주소, 2)!) as { role: string; loginId: string; baseUrl: string }[];
    expect(바꾼[0]).toMatchObject({ role: '일반 회원', loginId: 'qa_par2', baseUrl: 주소 });
    expect(바꾼.filter((a) => a.role === '일반 회원').map((a) => a.loginId)).toEqual(['qa_par2', 'web_user']);
    expect(바꾼.some((a) => a.loginId === 'qa_user1')).toBe(false);
    expect(바꾼.some((a) => a.role === '관리자')).toBe(true);
    expect(묶음계정글(글, 주소, 3)).toBe(글);
  });
});

describe('혼자도나 — 일반 회원 · 일회용 밖의 역할 케이스', () => {
  it('관리자 같은 역할을 쓰면 혼자, 일반 회원 · 일회용 · 꼬리표 없음은 같이 돈다', () => {
    expect(혼자도나(`params: z.object({ id: z.string().meta({ secret: true, account: '관리자' }) })`)).toBe(true);
    expect(혼자도나(`account: "일회용 · 암호 변경"`)).toBe(false);
    expect(혼자도나(`account: '일반 회원'`)).toBe(false);
    expect(혼자도나(`loginId: z.string().meta({ secret: true })`)).toBe(false);
  });
});

describe('기록자리 · 다음기록번호 — 기록 이름에 폰 · 계정을 싣는다', () => {
  it('새 형태는 폰 · 계정을 읽고 옛 형태는 폰 모름 · 원래 계정, 번호는 옛 형태 · 새 형태 · 끊겨 버린 기록을 다 센다', () => {
    expect(기록자리(`${묶음기록이름('gate3-app', 4, 'RF9R408GKRR', 2)}.json`)).toEqual({ 폰: 'RF9R408GKRR', 계정: 2 });
    expect(기록자리('gate3-app-3.json')).toEqual({ 폰: null, 계정: 1 });
    expect(기록자리(`${묶음기록이름('gate3-app', 4, 'R3CR10TCVCD+RF9R408GKRR', 1)}.json`)).toEqual({ 폰: 'R3CR10TCVCD+RF9R408GKRR', 계정: 1 });
    expect(다음기록번호(['gate3-app-3.json', 'gate3-app-5~R3C~1.json', 'gate3-app-7~R3C~2.json.끊김', 'gate3-game-9.json'], 'gate3-app')).toBe(8);
  });

  it('한 부름은 번호 하나 — 다시 띄운 차례(.회) · 가운데부터(_조) · 순서 확인(_순서) · 끊긴 것 맨 먼저(_먼저)를 꼬리로 붙이고 다음 번호는 꼬리를 떼고 센다', () => {
    expect(묶음기록이름('gate3-app', 4, 'A1', 1, { 회: 2, 조: 1 })).toBe('gate3-app-4.2_1~A1~1');
    expect(묶음기록이름('gate3-app', 4, 'A1', 1, { 회: 3, 순서: true })).toBe('gate3-app-4.3_순서~A1~1');
    expect(묶음기록이름('gate3-app', 4, 'A1', 1, { 회: 1, 먼저: true })).toBe('gate3-app-4.1_먼저~A1~1');
    expect(기록종류('gate3-app-4.2_1~A1~1.json')).toEqual({ 가운데: true, 순서: false, 먼저: false });
    expect(기록종류('gate3-app-4.3_1_순서~A1~1.json')).toEqual({ 가운데: true, 순서: true, 먼저: false });
    expect(기록종류('gate3-app-끝-4.1~A1~1.json')).toEqual({ 가운데: false, 순서: false, 먼저: false });
    expect(기록종류('gate3-app-4.1_먼저~A1~1.json')).toEqual({ 가운데: false, 순서: false, 먼저: true });
    expect(다음기록번호(['gate3-app-4.2_1~A1~1.json', 'gate3-app-4.3_순서~A1~1.json', 'gate3-app-6_먼저~A1~1.json', 'gate3-app-끝-9~A1~1.json'], 'gate3-app')).toBe(7);
  });
});

describe('판정하기 — Fail 한 케이스는 이유에 따라 다른 디바이스나 원래 계정으로 한 번 다시 본다', () => {
  const 판 = (폰: string, 계정번호: number, 빨강: boolean, 시작: number): 한판 => ({ 폰, 계정: 계정번호, 빨강, 시작, 오류: 빨강 ? '요소를 못 찾았다' : null });
  const 둘 = ['S21', 'A32'];

  it('안 돌았으면 안돎, 다 초록이면 초록', () => {
    expect(판정하기([], 둘, [1, 2])).toEqual({ 상태: '안돎' });
    expect(판정하기([판('S21', 1, false, 1)], 둘, [1, 2])).toEqual({ 상태: '초록' });
  });

  it('A32 에서 빨가면 같은 계정으로 다른 폰 — 거기서 초록이면 폰차이', () => {
    expect(판정하기([판('A32', 2, true, 1)], 둘, [1, 2])).toEqual({ 상태: '다시', 계정: 2, 뺄폰: 'A32' });
    expect(판정하기([판('A32', 2, true, 1), 판('S21', 2, false, 2)], 둘, [1, 2])).toEqual({ 상태: '폰차이', 빨간폰들: ['A32'], 오류: '요소를 못 찾았다' });
  });

  it('두 디바이스 모두 Fail 이고 「일반 회원 2」였으면 이미 한 번 다시 봐서 빨강이다. 원래 계정으로 실행한 기록이 있으면 Pass 일 때 계정차이, Fail 일 때 빨강', () => {
    const 두폰빨강 = [판('A32', 2, true, 1), 판('S21', 2, true, 2)];
    expect(판정하기(두폰빨강, 둘, [1, 2])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([...두폰빨강, 판('S21', 1, false, 3)], 둘, [1, 2])).toEqual({ 상태: '계정차이', 계정: 2, 오류: '요소를 못 찾았다' });
    expect(판정하기([...두폰빨강, 판('S21', 1, true, 3)], 둘, [1, 2])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
  });

  it('폰 · 계정 목록이 비면(테스트 수정 묶음) 다시 보지 않고 빨강이다', () => {
    expect(판정하기([판('A32', 2, true, 1)], [], [])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
  });

  it('이 형태 전 기록(폰 모름)은 다른 폰으로 세지 않는다 — 같은 폰에서 다시 초록이었을 수 있다', () => {
    const 옛빨강: 한판 = { 폰: null, 계정: 1, 빨강: true, 시작: 1, 오류: '요소를 못 찾았다' };
    expect(판정하기([옛빨강, 판('S21', 1, false, 2)], 둘, [1, 2]).상태).not.toBe('폰차이');
    expect(판정하기([옛빨강], 둘, [1, 2])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: null });
  });

  it('순서 확인 판이 초록이면 앞 빨강을 지우지 않고 다른 폰 다시 보기 없이 보통 빨강이다. 순서 확인도 Fail 이면 그것이 한 번 다시 본 것이라 빨강', () => {
    const 순서판 = (빨강: boolean, 시작: number): 한판 => ({ ...판('S21', 1, 빨강, 시작), 순서: true });
    expect(판정하기([판('S21', 1, true, 1), 순서판(false, 2)], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다 (같은 디바이스에서 혼자는 Pass — 같은 묶음 앞 케이스 탓이거나 가끔 흔들리는 케이스)' });
    expect(판정하기([판('S21', 1, true, 1), 순서판(true, 2)], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
  });

  it('폰끼리는 처음부터 돈 판끼리만 비교한다 — 가운데부터 돈 초록 옆 처음부터 빨강은 그 폰에서 처음부터 다시, 가운데부터 돈 빨강은 처음부터 돈 초록이 있으면 안 센다', () => {
    const 가운데 = (폰: string, 빨강: boolean, 시작: number): 한판 => ({ ...판(폰, 1, 빨강, 시작), 가운데: true });
    expect(판정하기([가운데('S21', false, 1), 판('A32', 1, true, 2)], 둘, [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'A32', 쓸폰: 'S21' });
    expect(판정하기([가운데('S21', false, 1), 판('A32', 1, true, 2)], [...둘, 'Z9'], [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'A32', 쓸폰: 'S21' });
    expect(판정하기([가운데('S21', false, 1), 판('A32', 1, true, 2), 판('S21', 1, true, 3)], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([가운데('S21', false, 1), 판('A32', 1, true, 2), 판('S21', 1, false, 3)], 둘, [1])).toEqual({ 상태: '폰차이', 빨간폰들: ['A32'], 오류: '요소를 못 찾았다' });
    expect(판정하기([가운데('S21', true, 1), 판('A32', 1, false, 2)], 둘, [1])).toEqual({ 상태: '초록' });
    expect(판정하기([가운데('S21', true, 1)], 둘, [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'S21' });
  });

  it('원래 계정으로 두 폰 다 빨가면 빨강 — 지금 다른 폰이 없거나 그 계정을 이제 못 쓰면 폰 다시 보기를 건너뛴다', () => {
    expect(판정하기([판('S21', 1, true, 1), 판('A32', 1, true, 2)], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([판('S21', 1, true, 1)], ['S21'], [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([판('A32', 2, true, 1)], 둘, [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: null });
    expect(판정하기([판('A32', 2, true, 1)], [], [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: null });
  });

  it('마지막 Fail 의 이유가 다시 볼 이유가 아니면(값이 다름 · 못 읽음) 다른 디바이스나 계정이 있어도 다시 보지 않고 빨강이다', () => {
    expect(판정하기([{ ...판('A32', 1, true, 1), 다시볼: false }], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([{ ...판('A32', 2, true, 1), 다시볼: false }], 둘, [1, 2])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([{ ...판('A32', 1, true, 1), 다시볼: true }], 둘, [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'A32' });
  });

  it('가운데부터 실행해 Fail 한 것은 이유와 상관없이 처음부터 한 번 실행한다. 앞 케이스가 시작 상태를 안 만들어서 난 Fail 일 수 있다. 그 한 번이 다시 보기 한 번이고, 수정 뒤 처음부터 실행해 다시 볼 이유가 아닌 Fail 이 이미 있으면 다시 실행하지 않는다', () => {
    expect(판정하기([{ ...판('S21', 1, true, 1), 가운데: true, 다시볼: false }], 둘, [1])).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'S21' });
    expect(판정하기([{ ...판('S21', 1, true, 1), 가운데: true, 다시볼: false }, { ...판('A32', 1, true, 2), 다시볼: true }], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([{ ...판('S21', 1, true, 1), 다시볼: false }, { ...판('S21', 1, true, 2), 가운데: true }], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
  });

  it('다시 볼 이유가 아니어도 이미 실행한 기록으로 나누는 폰차이 · 계정차이는 그대로다. 다시 실행만 하지 않는다', () => {
    expect(판정하기([판('S21', 1, false, 1), { ...판('A32', 1, true, 2), 다시볼: false }], 둘, [1])).toEqual({ 상태: '폰차이', 빨간폰들: ['A32'], 오류: '요소를 못 찾았다' });
    expect(판정하기([판('S21', 1, false, 1), { ...판('A32', 2, true, 2), 다시볼: false }], 둘, [1, 2])).toEqual({ 상태: '계정차이', 계정: 2, 오류: '요소를 못 찾았다' });
  });

  it('수정 없이 다시 실행은 한 번이다. 처음부터 실행해 Fail 한 뒤에 처음부터 다시 실행한 기록이 있으면 다른 디바이스나 계정이 남아도 빨강이다', () => {
    expect(판정하기([판('S21', 1, true, 1), 판('A32', 1, true, 2)], [...둘, 'Z9'], [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([판('A32', 2, true, 1), 판('S21', 2, true, 2)], [...둘, 'Z9'], [1, 2])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
    expect(판정하기([판('S21', 1, true, 1), 판('S21', 1, true, 2)], 둘, [1])).toEqual({ 상태: '빨강', 오류: '요소를 못 찾았다' });
  });
});

describe('그때로 · 옛판으로 — 이전 내용으로 복원한 파일은 그 내용일 때 실행한 기록으로 판정한다 (작성 하네스 개선 8번)', () => {
  const 판 = (시작: number, 상태: string): 돌린판 => ({ 기록: 'gate3-app-1.json', 시작, 느림: false, 끝: false, 상태들: [상태], 시간들: [1000], 오류: 상태 === 'unexpected' ? '검증 실패: 맞다' : null });

  it('같은 내용이던 구간 가운데 기록이 있는 구간과 지금 내용으로 실행한 기록을 같이 본다. 고친 때는 그 가운데 가장 앞 구간의 시작이고, 그 뒤 다른 내용일 때 기록은 뺀다', () => {
    const 판들 = [판(150, 'unexpected'), 판(250, 'unexpected'), 판(320, 'expected'), 판(450, 'unexpected')];
    expect(그때로(500, [[100, 200], [300, 400]], 판들)).toEqual({ 수정: 100, 판들: [판들[0], 판들[2]] });
    expect(그때로(500, [[300, 400]], 판들)).toEqual({ 수정: 300, 판들: 판들.slice(0, 3) });
    expect(그때로(500, [[100, 200], [400, 420]], 판들)).toEqual({ 수정: 100, 판들: 판들.slice(0, 1) });
    expect(그때로(440, [[100, 200]], 판들)).toEqual({ 수정: 100, 판들: [판들[0], 판들[3]] });
    expect(그때로(500, [[200, 240]], 판들)).toEqual({ 수정: 500, 판들 });
    expect(그때로(500, [], 판들)).toEqual({ 수정: 500, 판들 });
  });

  it('그때 Fail 을 지금 다른 디바이스로 다시 본 기록과 같이 판정한다. Pass 면 디바이스 차이이고, 다시 본 것도 Fail 이면 또 다시 보지 않는다', () => {
    const 돈 = (기록: string, 시작: number, 상태: string): 돌린판 => ({ ...판(시작, 상태), 기록 });
    const 그때빨강 = 돈('gate3-app-1~S21~1.json', 150, 'unexpected');
    const 다른내용 = 돈('gate3-app-2~S21~1.json', 250, 'expected');
    const 판정 = (다시봄: string) => {
      const 그때 = 그때로(500, [[100, 200]], [그때빨강, 다른내용, 돈('gate3-app-3~A32~1.json', 520, 다시봄)]);
      return 판정하기(한판들(그때.판들, 그때.수정, () => true), ['S21', 'A32'], [1]);
    };
    expect(판정('expected')).toEqual({ 상태: '폰차이', 빨간폰들: ['S21'], 오류: '검증 실패: 맞다' });
    expect(판정('unexpected')).toEqual({ 상태: '빨강', 오류: '검증 실패: 맞다' });
  });

  it('옛판으로는 파일마다 그때로를 적용하고 그 내용일 때 기록을 쓴 파일을 알린다. 다른 내용일 때 Fail 은 안 보고, 받은 대상 · 기록은 그대로 둔다', () => {
    const 대상 = { 'g/A.spec.ts': 500, 'g/B.spec.ts': 500 };
    const 판들 = new Map([['g/A.spec.ts', [판(150, 'expected'), 판(250, 'unexpected')]], ['g/B.spec.ts', [판(150, 'expected')]]]);
    const 그때 = 옛판으로(대상, 판들, { 'g/A.spec.ts': [[100, 200]] });
    expect(그때.쓴).toEqual(['g/A.spec.ts']);
    expect(그때.대상).toEqual({ 'g/A.spec.ts': 100, 'g/B.spec.ts': 500 });
    expect(판정하기(한판들(그때.판들.get('g/A.spec.ts'), 그때.대상['g/A.spec.ts']!), [], [1])).toEqual({ 상태: '초록' });
    expect(판정하기(한판들(그때.판들.get('g/B.spec.ts'), 그때.대상['g/B.spec.ts']!), [], [1])).toEqual({ 상태: '안돎' });
    expect(대상).toEqual({ 'g/A.spec.ts': 500, 'g/B.spec.ts': 500 });
    expect(판들.get('g/A.spec.ts')).toHaveLength(2);
  });
});

describe('판정말들 — Fail 줄마다 그 밑에 이유 줄을 붙인다', () => {
  it('빨강 · 폰 차이 · 계정 차이 모두 붙이고, 이유가 없는 줄은 그대로다', () => {
    const 밑줄 = (f: string) => (f === '나' ? null : `  ${f} 이유`);
    const 말들 = 판정말들([['가', { 상태: '빨강', 오류: '깨짐' }], ['나', { 상태: '빨강', 오류: '깨짐' }]], [['다', { 상태: '폰차이', 빨간폰들: ['A32'], 오류: '깨짐' }]], [['라', { 상태: '계정차이', 계정: 2, 오류: '깨짐' }]], (x) => x, 밑줄);
    expect(말들.map((말) => 말.split('\n').slice(1))).toEqual([['- 가: 깨짐', '  가 이유', '- 나: 깨짐'], ['- 다 (A32 A32 에서만 Fail): 깨짐', '  다 이유'], ['- 라 (일반 회원 2): 깨짐', '  라 이유']]);
  });
});

describe('남은할당ms — 10판 확인 일꾼이 다음 판을 시작할지 보는 실제 남은 할당', () => {
  it('VISION 목록의 할당 끝에서 VISION 시계를 빼고, 할당이 없거나 못 읽으면 null', async () => {
    const 목록 = { value: { now: 1_000, devices: [{ serial: 'A1', session: { until: 61_000 } }, { serial: 'B1' }] } };
    const 팜값 = (답: () => Promise<Response>) => ({ 부르기: vi.fn(답) as unknown as typeof fetch, 주소: 'http://farm.test' });
    expect(await 남은할당ms(팜값(async () => new Response(JSON.stringify(목록))), 'A1')).toBe(60_000);
    expect(await 남은할당ms(팜값(async () => new Response(JSON.stringify(목록))), 'B1')).toBeNull();
    expect(await 남은할당ms(팜값(async () => new Response('{}', { status: 401 })), 'A1')).toBeNull();
    expect(await 남은할당ms(팜값(async () => { throw new Error('끊김'); }), 'A1')).toBeNull();
  });
});

describe('덤폰잡기 · 덤폰놓기 — 팜에서 빈 폰을 더 잡고 기록을 남긴다', () => {
  let 폴더 = '';
  afterEach(() => rmSync(폴더, { recursive: true, force: true }));

  it('팜이 고르고 잡는 조건 잡기로 몇 대까지 잡고 빈 폰이 없다(409)면 멈춘다 · 놓으면 기록을 지운다', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    const 남은 = ['RF9R408GKRR'];
    const 부름 = vi.fn(async (주소값: string, _설정?: RequestInit) => {
      if (!주소값.endsWith('/acquire')) return new Response('{}', { status: 200 });
      const 폰 = 남은.shift();
      return 폰 === undefined ? new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 }) : new Response(JSON.stringify({ value: { held: { serial: 폰 } } }), { status: 200 });
    });
    const 팜값 = { 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test', 토큰: 'pat_x' };
    expect(await 덤폰잡기(팜값, 3, 'com.shop.app', 폴더)).toEqual(['RF9R408GKRR']);
    const 번호표 = (JSON.parse(String(부름.mock.calls[0]?.[1]?.body)) as { ticket: string }).ticket;
    expect(JSON.parse(String(부름.mock.calls[0]?.[1]?.body))).toEqual({ minutes: 30, ticket: 번호표, app: 'com.shop.app' });
    expect(new Headers(부름.mock.calls[0]?.[1]?.headers).get('authorization')).toBe('Bearer pat_x');
    expect(existsSync(join(폴더, 'held-RF9R408GKRR'))).toBe(true);
    // 번호표는 held- 로 시작하지 않는 이름으로 둔다. held-<글자> 는 디바이스 기록이다 (러너 §5.2 "번호표")
    expect(readFileSync(join(폴더, 'ticket-RF9R408GKRR'), 'utf8')).toBe(번호표);
    // 조건 할당마다 새 번호표다. 두 번째 요청(409)은 다른 값
    expect((JSON.parse(String(부름.mock.calls[1]?.[1]?.body)) as { ticket: string }).ticket).not.toBe(번호표);
    await 덤폰놓기(팜값, ['RF9R408GKRR'], 폴더);
    expect(부름.mock.calls.at(-1)?.[0]).toBe('http://farm.test/api/devices/RF9R408GKRR/hold');
    expect(부름.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');
    expect(JSON.parse(String(부름.mock.calls.at(-1)?.[1]?.body))).toEqual({ ticket: 번호표 });
    expect(existsSync(join(폴더, 'held-RF9R408GKRR'))).toBe(false);
    expect(existsSync(join(폴더, 'ticket-RF9R408GKRR'))).toBe(false);
  });

  it('잡기를 늘리면 늘린 폰마다 잡기 기록 시각을 고친다 — 더 잡은 폰(held-<번호>)도 고쳐야 명령이 강제로 꺼졌을 때 에이전트가 놓는다', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    const 예전 = new Date(Date.now() - 20 * 60_000);
    for (const f of ['held', 'held-B1']) {
      writeFileSync(join(폴더, f), f === 'held' ? 'A1' : 'B1');
      utimesSync(join(폴더, f), 예전, 예전);
    }
    writeFileSync(join(폴더, 'ticket'), 'ticket-a1\n');
    writeFileSync(join(폴더, 'ticket-B1'), 'ticket-b1');
    const 부름 = vi.fn(async (_주소: string, _설정?: RequestInit) => new Response('{}', { status: 200 }));
    const 끝 = 잡기계속늘리기({ 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test' }, () => 'pat_x', ['A1', 'B1'], new Map([['A1', join(폴더, 'held')], ['B1', join(폴더, 'held-B1')]]));
    await 끝();
    expect(부름.mock.calls.map((c) => String(c[0]))).toEqual(['http://farm.test/api/devices/A1/hold/extend', 'http://farm.test/api/devices/B1/hold/extend']);
    // CLI 가 쓴 ticket(AI 가 할당) · 이 명령이 쓴 ticket-<번호>(더 할당)를 연장 본문에 싣는다 (러너 §5.2 "번호표")
    expect(부름.mock.calls.map((c) => JSON.parse(String(c[1]?.body)))).toEqual([{ ticket: 'ticket-a1' }, { ticket: 'ticket-b1' }]);
    for (const f of ['held', 'held-B1']) expect(Date.now() - statSync(join(폴더, f)).mtimeMs).toBeLessThan(60_000);
  });

  it('늘리면 기록 시각을 VISION 할당 끝의 30분 전으로 맞춘다 — 연장 응답의 until · now(VISION 시계)로 센다', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    writeFileSync(join(폴더, 'held'), 'A1');
    const 부름 = vi.fn(async (_주소: string, _설정?: RequestInit) => Response.json({ value: { held: { until: 5_000 + 37 * 60_000, now: 5_000 } } }));
    const 끝 = 잡기계속늘리기({ 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test' }, () => 'pat_x', ['A1'], new Map([['A1', join(폴더, 'held')]]));
    await 끝();
    expect(Math.abs(statSync(join(폴더, 'held')).mtimeMs - (Date.now() + 7 * 60_000))).toBeLessThan(5_000);
  });

  it('기록 시각이 30분을 넘었거나 기록이 없는 디바이스는 늘리지 않는다 — VISION 이 이미 풀어 다른 일이 할당했을 수 있다. 묵은 기록은 삭제한다', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    writeFileSync(join(폴더, 'held'), 'A1');
    writeFileSync(join(폴더, 'held-B1'), 'B1');
    const 예전 = new Date(Date.now() - 31 * 60_000);
    utimesSync(join(폴더, 'held'), 예전, 예전);
    const 부름 = vi.fn(async (_주소: string, _설정?: RequestInit) => new Response('{}', { status: 200 }));
    const 끝 = 잡기계속늘리기({ 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test' }, () => 'pat_x', ['A1', 'B1', 'C1'], new Map([['A1', join(폴더, 'held')], ['B1', join(폴더, 'held-B1')], ['C1', join(폴더, 'held-C1')]]));
    await 끝();
    expect(부름.mock.calls.map((c) => String(c[0]))).toEqual(['http://farm.test/api/devices/B1/hold/extend']);
    expect(existsSync(join(폴더, 'held'))).toBe(false);
  });

  it('표시가 있으면 조건 잡기 · 고른 디바이스 잡기 본문에 요청한 사람 · 용도를 싣는다 (러너 §5.2 "요청한 사람 · 용도")', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    const 부름 = vi.fn(async (주소값: string, _설정?: RequestInit) => new Response(주소값.endsWith('/acquire') ? JSON.stringify({ value: { held: { serial: 'RF9R408GKRR' } } }) : '{}', { status: 200 }));
    const 팜값 = { 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test', 표시: { requestedBy: '김QA', purpose: 'authoring' as const } };
    await 덤폰잡기(팜값, 1, undefined, 폴더);
    await 고른폰잡기(팜값, ['R58N'], 1, 폴더);
    expect(부름.mock.calls.map((c) => JSON.parse(String(c[1]?.body)))).toEqual([
      { minutes: 30, ticket: expect.any(String), requestedBy: '김QA', purpose: 'authoring' },
      { minutes: 30, exclusive: true, ticket: expect.any(String), requestedBy: '김QA', purpose: 'authoring' },
    ]);
  });

  it('조건 할당의 답을 못 받으면 같은 번호표로 한 번 더 보내 받은 디바이스를 반납하고 멈춘다 · 거절(409)은 다시 보내지 않는다 (LEFT-F1-47)', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    let 조건 = 0;
    const 부름 = vi.fn(async (주소값: string, _설정?: RequestInit) => {
      if (!주소값.endsWith('/acquire')) return new Response('{}', { status: 200 });
      조건 += 1;
      if (조건 === 1) throw new Error('The operation was aborted due to timeout');
      return new Response(JSON.stringify({ value: { held: { serial: 'RF9R408GKRR' } } }), { status: 200 });
    });
    expect(await 덤폰잡기({ 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test' }, 2, undefined, 폴더)).toEqual([]);
    expect(부름.mock.calls.map((c) => `${c[1]?.method} ${c[0]}`)).toEqual(['POST http://farm.test/api/devices/acquire', 'POST http://farm.test/api/devices/acquire', 'DELETE http://farm.test/api/devices/RF9R408GKRR/hold']);
    expect(new Set(부름.mock.calls.map((c) => (JSON.parse(String(c[1]?.body)) as { ticket: string }).ticket)).size).toBe(1);
    expect(existsSync(join(폴더, 'held-RF9R408GKRR'))).toBe(false);

    const 거절 = vi.fn(async () => new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 }));
    expect(await 덤폰잡기({ 부르기: 거절 as unknown as typeof fetch, 주소: 'http://farm.test' }, 2, undefined, 폴더)).toEqual([]);
    expect(거절).toHaveBeenCalledTimes(1);
  });

  it('팜이 준 번호가 폰 번호 형태가 아니면 기록을 안 쓰고 바로 놓는다', async () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    const 부름 = vi.fn(async (주소값: string, _설정?: RequestInit) => new Response(주소값.endsWith('/acquire') ? JSON.stringify({ value: { held: { serial: 'a/../x' } } }) : '{}', { status: 200 }));
    expect(await 덤폰잡기({ 부르기: 부름 as unknown as typeof fetch, 주소: 'http://farm.test' }, 1, undefined, 폴더)).toEqual([]);
    expect(부름.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');
  });

  it('결과를 못 낸 덤 폰 · 폰마다 계정을 적어 두면 다음 차례가 뺀다 — 잡은 폰 · 원래 계정은 안 적는다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'phone-split-'));
    expect(끈묶음읽기(폴더)).toEqual({ 폰들: new Set(), 계정들: new Set() });
    끈묶음적기(폴더, 'RF9R408GKRR', 2);
    끈묶음적기(폴더, null, 3);
    끈묶음적기(폴더, null, null);
    expect(끈묶음읽기(폴더)).toEqual({ 폰들: new Set(['RF9R408GKRR']), 계정들: new Set([2, 3]) });
  });

  it('스토어 앱이면 그 앱이 남는 빈 폰만 찾는다', () => {
    expect(빈폰질의('com.shop.app')).toBe('?app=com.shop.app&status=idle');
    expect(빈폰질의('https://qa.test/api/builds/1/apk')).toBe('?status=idle');
    expect(빈폰질의(undefined)).toBe('?status=idle');
  });
});
