// 탐색 한 번의 순서. 가짜 세션과 가짜 PC 로 종료 이유 일곱, 탐색을 닫는 본문, 중단이 오는 때마다의 결과를 본다 (도메인/탐색적테스트 §3.18 "종료하는 때")
import { describe, expect, it } from 'vitest';

import { type 끝이유, type 목표기록, type 보낼것, type 세션결과, type 흐름손, 빈PC한도_ms, 탐색흐름 } from './authoring-xt-flow.js';
import type { 목표 } from './authoring-xt-prompt.js';
import { type 종류, type 줄, 줄만들기 } from './authoring-xt-record.js';

const 줄로 = (t: 종류, v: object): 줄 => (줄만들기(t, v, []) as { 줄: 줄 }).줄;
const 시도 = 줄로('시도', { text: '해 봤다', count: 1, learned: '있다' });
const 의심 = (이름 = '의심') => 줄로('의심', { title: `${이름} 제목`, steps: ['맵에 들어간다', '던진다'], look: '볼 것', expected: '기대한다', actual: `${이름} 실제`, basis: 'ERROR', basisText: '근거', tries: 2, hits: 2 });
const 본것 = (seq: number, text: string) => 줄로('확인', { seq, text });
const 답 = (seq: number, n: number, same: boolean) => 줄로('비교', { seq, n, same });

/** 한 번 부를 때의 각본. 적을 줄과 끝난 이유 */
interface 각본 { 줄?: 줄[]; 끝?: 세션결과['끝']; PC?: boolean; 왜?: string; 일?: () => void }
interface 판본 { 탐색?: 각본[]; 마무리?: 각본; 확인?: 각본; 비교?: 각본; 못열기?: '탐색' | '확인' }

function 차리기(판본들: 판본[], 덮어: { PC?: (몇번째: number) => boolean | number; 중단?: () => boolean } = {}) {
  const 순서: string[] = [];
  const 지시: Record<string, string> = {};
  const 최종 = new Map<number, 목표기록>();
  const 그림: string[] = [];
  const 앞것: string[][] = [];
  let 지금칸: { seq: number; 짓기: () => 보낼것 } | null = null;
  let 때 = 0;
  let PC번 = 0;
  let 중단 = false;
  let 탐색번 = -1;
  const 멈췄나 = () => 중단 || (덮어.중단?.() ?? false);
  const 결과 = (각: 각본 | undefined, 줄: 줄[]): 세션결과 => {
    줄.push(...(각?.줄 ?? []));
    각?.일?.();
    return { 끝: 멈췄나() ? 'STOPPED' : (각?.끝 ?? 'AI'), PC잡음: 각?.PC ?? true, 왜: 각?.왜 ?? '' };
  };
  const 손: 흐름손 = {
    서비스: 'GAM', 멈췄나, 지금: () => 때,
    단계: async (글) => void 순서.push(글),
    목표잡기: (seq, 짓기) => void (지금칸 = { seq, 짓기 }),
    보내기: async () => {
      if (지금칸 === null) return;
      const { 기록, 그림들 } = 지금칸.짓기();
      최종.set(지금칸.seq, 기록);
      그림.push(...그림들.map((g) => g.이름));
      순서.push(`보냄 ${String(지금칸.seq)} ${기록.status}${기록.endReason === undefined ? '' : ` ${기록.endReason}`}`);
    },
    빈PC기다리기: async (남은, 바로) => {
      const r = 덮어.PC?.(PC번++) ?? true;
      순서.push(`PC ${바로 ? '바로' : '쉬고'}`);
      때 += typeof r === 'number' ? r : r ? 90_000 : 남은;
      return r !== false && 때 >= 0;
    },
    치우기: (세션들) => void 순서.push(`삭제 ${String(세션들.length)}`),
    열기: async (종류, 앞의심들) => {
      if (종류 === '탐색') (탐색번 += 1), 앞것.push(앞의심들.map((x) => `${x.title}:${x.repro}`));
      const 판 = 판본들[탐색번]!;
      if (판.못열기 === 종류) throw new Error('빌드 파일이 없다');
      const 줄: 줄[] = [];
      let 몇 = 0;
      return {
        자리: { 자료: '/자료', 폴더: 'gam' },
        플레이: async (글, k) => {
          순서.push(`플레이 ${k}`);
          지시[k] = 글;
          return 결과(k === '탐색' ? 판.탐색?.[몇++] ?? 판.탐색?.at(-1) ?? { 줄: [시도] } : 판.확인, 줄);
        },
        잇기: async (글, k) => {
          순서.push(k);
          지시[k] = 글;
          return 결과(k === '마무리' ? 판.마무리 : 판.비교, 줄);
        },
        줄들: () => 줄,
        잠그기: async () => void 순서.push(`잠금 ${종류}`),
      };
    },
  };
  const 목표들: 목표[] = 판본들.map((_, i) => ({ seq: i + 1, angle: 'RULE', mapKey: null, title: `목표${String(i + 1)}`, how: '방법', watch: '볼 것' }));
  return { 손, 순서, 지시, 최종, 그림, 앞것, 멈춘다: () => void (중단 = true), 실행: () => 탐색흐름(목표들, 손), 이유들: () => 목표들.map((g) => [최종.get(g.seq)?.status, 최종.get(g.seq)?.endReason]) };
}
const 재현 = (r: ReturnType<typeof 차리기>, seq = 1) => r.최종.get(seq)!.findings.map((f) => [f.repro.state, f.repro.why]);
const 확인됨: 판본 = { 탐색: [{ 줄: [시도, 의심()] }], 확인: { 줄: [본것(1, '첫째'), 본것(1, '둘째')] }, 비교: { 줄: [답(1, 1, true), 답(1, 2, false)] } };

describe('목표 하나의 순서', () => {
  it('PC → 탐색 → 마무리 → 잠금 → PC → 재현 확인 → 비교 → 잠금 → 보냄 → 삭제 순서다', async () => {
    const r = 차리기([확인됨]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(r.순서.filter((x) => !x.startsWith('목표'))).toEqual([
      'PC 바로', '플레이 탐색', '보냄 1 EXPLORING AI', '마무리', '잠금 탐색', '보냄 1 CHECKING AI', 'PC 쉬고', '플레이 확인', '비교', '잠금 확인', '보냄 1 DONE AI', '삭제 2',
    ]);
    expect(r.최종.get(1)!.findings[0]!.repro).toEqual({ state: 'REPRODUCED', seen: [{ text: '첫째', same: true }, { text: '둘째', same: false }], why: null, video: null });
  });

  it('의심이 없으면 재현 확인 없이 완료한다', async () => {
    const r = 차리기([{ 마무리: { 줄: [줄로('못해본것', { text: '둘이 하기', why: '혼자다' })] } }]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(r.순서).not.toContain('플레이 확인');
    expect(r.최종.get(1)).toMatchObject({ status: 'DONE', endReason: 'AI', notTried: [{ text: '둘이 하기', why: '혼자다' }] });
  });

  it('재현 확인 지시문에는 번호 · 절차 · 볼 것만 있고, 실제 결과는 비교에서 처음 나온다', async () => {
    const r = 차리기([확인됨]);
    await r.실행();
    expect(r.지시.확인).toContain('1. 맵에 들어간다');
    expect(r.지시.확인).toContain('볼 것: 볼 것');
    expect(r.지시.확인).not.toMatch(/의심 제목|기대한다|의심 실제|근거|해 봤다|목표1/);
    expect(r.지시.비교).toContain('의심 실제');
    expect(r.지시.비교).toContain('네가 본 것 2번째(n=2): 둘째');
    // 남은 시간을 알려 주면 AI 가 일찍 종료한다
    expect(r.지시.탐색).not.toMatch(/\d+\s*분|시간/);
  });

  it('같은 탐색의 앞 목표에서 적은 의심을 다음 목표에 알려 준다', async () => {
    const r = 차리기([확인됨, {}]);
    await r.실행();
    expect(r.앞것).toEqual([[], ['의심 제목:REPRODUCED']]);
  });
});

describe('종료 이유', () => {
  it.each<[끝이유, 각본, object]>([
    ['AI', {}, { status: 'DONE' }],
    ['NO_PROGRESS', { 끝: 'NO_PROGRESS' }, { status: 'DONE' }],
    ['TIME', { 끝: 'TIME' }, { status: 'DONE' }],
    ['LIMIT', { 끝: 'LIMIT' }, { status: 'STOPPED', stopReason: 'LIMIT' }],
    ['ERROR', { 끝: 'ERROR', 왜: '끊겼다' }, { status: 'FAILED', error: '실행한 목표가 모두 오류로 종료되었습니다: 끊겼다' }],
  ])('탐색 세션이 %s 로 끝나면 목표에 그대로 적는다', async (끝, 각, 몸) => {
    const r = 차리기([{ 탐색: [{ 줄: [시도], ...각 }] }]);
    expect(await r.실행()).toEqual(몸);
    expect(r.이유들()).toEqual([['DONE', 끝]]);
  });

  it('STOPPED. 세션 도중에 중단하면 재현 확인 없이 닫고, 의심은 확인하지 못함으로 남는다', async () => {
    const r = 차리기([{ 탐색: [{ 줄: [시도, 의심()], 일: () => r.멈춘다() }] }, {}]);
    expect(await r.실행()).toEqual({ status: 'STOPPED', stopReason: 'USER' });
    expect(r.이유들()).toEqual([['DONE', 'STOPPED'], [undefined, undefined]]);
    expect(재현(r)).toEqual([['NOT_CHECKED', '탐색이 중단되어 확인하지 못했습니다']]);
    expect(r.순서).not.toContain('마무리');
  });

  it('NO_PC. 180분 동안 빈 PC 가 없으면 시작하지 못한 목표마다 이유를 적고 FAILED 로 닫는다', async () => {
    const r = 차리기([{}, {}, {}], { PC: (n) => n === 0 });
    expect(await r.실행()).toEqual({ status: 'FAILED', error: '180분 동안 빈 PC 가 없어 탐색을 종료했습니다' });
    expect(r.이유들()).toEqual([['DONE', 'AI'], ['SKIPPED', 'NO_PC'], ['SKIPPED', 'NO_PC']]);
  });

  it('할당하려는 사이에 PC 를 빼앗기면 다시 기다리고, 기다린 시간을 180분에 같이 센다', async () => {
    const 남은: number[] = [];
    const r = 차리기([{ 탐색: [{ PC: false }, { 줄: [시도] }] }], { PC: () => 100 * 60_000 });
    const 원래 = r.손.빈PC기다리기;
    r.손.빈PC기다리기 = (n, 바로) => (남은.push(n), 원래(n, 바로));
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(남은).toEqual([빈PC한도_ms, 빈PC한도_ms - 100 * 60_000]);
  });

  it('PC 를 빼앗긴 세션이 못 해 본 것에 적고 끝나도 플레이한 것으로 세지 않는다', async () => {
    const r = 차리기([{ 탐색: [{ PC: false, 줄: [줄로('못해본것', { text: '전부', why: 'PC 가 없다' })] }, { 줄: [시도] }] }]);
    await r.실행();
    expect(r.순서.filter((x) => x === '플레이 탐색')).toHaveLength(2);
  });

  it('PC 를 할당하지 못한 세션이 세 번 이어지면 ERROR 다. 끝없이 다시 시작하지 않는다', async () => {
    const r = 차리기([{ 탐색: [{ PC: false }] }, {}]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(r.순서.filter((x) => x === '플레이 탐색')).toHaveLength(4);
    expect(r.이유들()).toEqual([['DONE', 'ERROR'], ['DONE', 'AI']]);
  });
});

describe('ERROR 가 이어질 때', () => {
  const 끊김: 판본 = { 탐색: [{ 줄: [시도], 끝: 'ERROR', 왜: '끊겼다' }] };
  it('하나면 다음 목표로 가고 완료한다', async () => {
    const r = 차리기([끊김, {}, 끊김]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(r.이유들().map((x) => x[1])).toEqual(['ERROR', 'AI', 'ERROR']);
  });
  it('둘이 이어지면 남은 목표를 실행하지 않고 FAILED 로 닫는다. 작업 폴더를 만들지 못한 목표도 센다', async () => {
    const r = 차리기([{}, 끊김, { 못열기: '탐색' }, {}]);
    expect(await r.실행()).toEqual({ status: 'FAILED', error: expect.stringContaining('빌드 파일이 없다') });
    expect(r.이유들()).toEqual([['DONE', 'AI'], ['DONE', 'ERROR'], ['SKIPPED', 'ERROR'], [undefined, undefined]]);
  });
  it('도중에 끊긴 세션의 기록이 남고, 의심이 있으면 재현 확인까지 간다', async () => {
    const r = 차리기([{ ...확인됨, 탐색: [{ 줄: [시도, 의심()], 끝: 'ERROR' }] }, {}]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(r.최종.get(1)).toMatchObject({ endReason: 'ERROR', tried: [{ count: 1 }], findings: [{ repro: { state: 'REPRODUCED' } }] });
  });
});

describe('재현 확인에서 생긴 일', () => {
  const 의심만 = (확인: 각본, 비교?: 각본): 판본 => ({ 탐색: [{ 줄: [의심(), 의심('다른')] }], 확인, ...(비교 === undefined ? {} : { 비교 }) });

  it.each<[string, 각본, string]>([
    ['60분이 되면', { 끝: 'TIME' }, '60분 안에 해 보지 못했습니다'], ['도중에 끊기면', { 끝: 'ERROR' }, '재현 확인 세션이 도중에 끊겼습니다'], ['해 보지 않고 끝내면', {}, '재현 확인 세션이 해 보지 않고 종료했습니다'],
  ])('%s 해 본 것은 비교하고, 해 보지 못한 의심에만 이유를 적는다. 목표의 종료 이유는 그대로다', async (_, 각, 왜) => {
    const r = 차리기([의심만({ ...각, 줄: [본것(1, '첫째')] }, { 줄: [답(1, 1, false)] }), {}]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(재현(r)).toEqual([['NOT_REPRODUCED', null], ['NOT_CHECKED', 왜]]);
    expect(r.이유들()[0]).toEqual(['DONE', 'AI']);
  });

  it('빈 PC 가 없으면 이유를 적고 탐색 전체를 종료한다. 그 목표의 종료 이유는 그대로다', async () => {
    const r = 차리기([의심만({}), {}], { PC: (n) => n === 0 });
    expect(await r.실행()).toMatchObject({ status: 'FAILED' });
    expect(재현(r)[0]).toEqual(['NOT_CHECKED', '빈 PC 가 없어 재현 확인을 시작하지 못했습니다']);
    expect(r.이유들()).toEqual([['DONE', 'AI'], ['SKIPPED', 'NO_PC']]);
  });

  it('한도에 걸리면 비교하지 않고 탐색 전체를 종료한다', async () => {
    const r = 차리기([의심만({ 줄: [본것(1, '첫째')], 끝: 'LIMIT' }), {}]);
    expect(await r.실행()).toEqual({ status: 'STOPPED', stopReason: 'LIMIT' });
    expect(재현(r)).toEqual([['NOT_CHECKED', '탐색 때 본 것과 같은지 답을 받지 못했습니다'], ['NOT_CHECKED', 'Claude 사용 한도에 걸려 확인하지 못했습니다']]);
    expect(r.순서).not.toContain('비교');
  });

  it('재현 확인 폴더를 만들지 못하면 확인하지 못함으로 적고 다음 목표로 간다', async () => {
    const r = 차리기([{ ...의심만({}), 못열기: '확인' }, {}]);
    expect(await r.실행()).toEqual({ status: 'DONE' });
    expect(재현(r)[0]).toEqual(['NOT_CHECKED', '재현 확인을 하지 못했습니다: 빌드 파일이 없다']);
  });
});

describe('중단이 오는 때', () => {
  const 두번째부터 = (r: () => ReturnType<typeof 차리기>) => (n: number) => (n === 0 ? true : (r().멈춘다(), true));
  it('첫 PC 를 기다리는 도중이면 시작하지 못한 목표다', async () => {
    const r: ReturnType<typeof 차리기> = 차리기([{}, {}], { PC: () => (r.멈춘다(), true) });
    expect(await r.실행()).toEqual({ status: 'STOPPED', stopReason: 'USER' });
    expect(r.이유들()[0]).toEqual(['SKIPPED', 'STOPPED']);
    expect(r.순서).not.toContain('플레이 탐색');
  });
  it('마무리 도중 · 재현 확인용 PC 를 기다리는 도중 · 재현 확인 도중 · 비교 도중이면 탐색 이유는 남고 전체를 종료한다', async () => {
    const 멈춤 = (칸: '마무리' | '확인' | '비교') => {
      const r: ReturnType<typeof 차리기> = 차리기([{ ...확인됨, [칸]: { ...확인됨[칸], 일: () => r.멈춘다() } }, {}]);
      return r;
    };
    const 기다림: ReturnType<typeof 차리기> = 차리기([확인됨, {}], { PC: 두번째부터(() => 기다림) });
    for (const r of [멈춤('마무리'), 기다림, 멈춤('확인'), 멈춤('비교')]) {
      expect(await r.실행()).toEqual({ status: 'STOPPED', stopReason: 'USER' });
      expect(r.이유들()).toEqual([['DONE', 'AI'], [undefined, undefined]]);
      expect(r.순서.at(-1)).toMatch(/^삭제/);
    }
  });
});
