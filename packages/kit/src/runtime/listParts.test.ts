// 앱 목록 부품 검사 — 줄 높이 100 인 가짜 목록을 굴려 찾는 쪽 · 되감지 않음 · 잘린 요소 · 헤더 영역 펴기와 줄 구조식을 본다 (도메인/러너 §5.2 "목록 안 요소")
import { describe, expect, it } from 'vitest';

import type { AppDriver } from './app.js';
import { 스크롤해서찾기, 줄찾기 } from './listParts.js';

const 위 = 100;
const 높이 = 500;
const 줄 = 100;

/**
 * 화면 y 100~600 에 보이는 목록. 줄은 높이 100 이고 `처음` 만큼 아래로 밀린 채 시작한다.
 * UiScrollable.scrollIntoView 는 실제처럼 처음으로 되감고 앞으로 밀며 찾는다 — 이전 버전이 이 길을 탔다
 */
function 가짜목록(글들: string[], { 처음 = 0, 목록있음 = true, 헤더 = 0, 줄없음 = false }: { 처음?: number; 목록있음?: boolean; 헤더?: number; 줄없음?: boolean } = {}) {
  const 끝 = Math.max(0, 글들.length * 줄 - 높이);
  let 밀림 = 처음;
  let 가장위 = 처음;
  // 위로 밀면 펴지고 아래로 밀면 접히는 헤더 영역 — 펴지면 목록이 그 높이만큼 내려온다(화면 아래 끝은 그대로)
  let 목록위 = 위;
  const 민것: string[] = [];
  const 물음: string[] = [];
  const 보이는줄 = () =>
    글들.flatMap((글, i) => {
      const 윗변 = 목록위 + i * 줄 - 밀림;
      const 위y = Math.max(윗변, 목록위);
      const 아래y = Math.min(윗변 + 줄, 위 + 높이);
      return 아래y > 위y ? [{ 글, i, 위y, 아래y }] : [];
    });
  const 요소 = (id: string | undefined, y = 0, h = 0, 글 = '') => ({
    elementId: id,
    getLocation: async () => ({ x: 0, y }),
    getSize: async () => ({ width: 300, height: h }),
    getText: async () => 글,
    $: () => ({ getElement: async () => 요소(undefined) }),
  });
  const 찾은줄 = (글자: string) => 보이는줄().find((x) => x.글.includes(글자));
  const 민다 = (쪽: string, 정도: number) => {
    민것.push(`${쪽} ${정도}`);
    밀림 = Math.min(끝, Math.max(0, 밀림 + (쪽 === 'down' ? 1 : -1) * 정도 * 높이));
    가장위 = Math.min(가장위, 밀림);
    목록위 = 쪽 === 'up' ? 위 + 헤더 : 위;
    return 쪽 === 'down' ? 밀림 < 끝 : 밀림 > 0;
  };
  const driver = {
    $: (선택자: string) => ({
      getElement: async () => {
        물음.push(선택자);
        const 글자 = /textContains\(("(?:[^"\\]|\\.)*")\)\)$/.exec(선택자)?.[1];
        if (선택자.includes('scrollIntoView') && 글자 !== undefined) {
          밀림 = 0;
          가장위 = 0;
          while (찾은줄(JSON.parse(글자) as string) === undefined && 민다('down', 0.5));
        }
        if (글자 === undefined) return 목록있음 ? 요소('list', 목록위, 위 + 높이 - 목록위) : 요소(undefined);
        const 찾음 = 찾은줄(JSON.parse(글자) as string);
        // 실제 scrollIntoView 는 못 찾으면 목록을 준다(#1284)
        if (찾음 === undefined) return 선택자.includes('scrollIntoView') ? 요소('list', 위, 높이) : 요소(undefined);
        return 요소(`줄${찾음.i}`, 찾음.위y, 찾음.아래y - 찾음.위y, 찾음.글);
      },
    }),
    $$: (선택자: string) => ({
      getElements: async () => {
        물음.push(선택자);
        const 글자 = /contains\(@text, "([^"]*)"\)/.exec(선택자)?.[1] ?? '';
        if (줄없음) return [];
        return 보이는줄()
          .filter((x) => x.글.includes(글자))
          .map((x) => 요소(`줄${x.i}`, x.위y, x.아래y - x.위y, x.글));
      },
    }),
    execute: async (명령: string, 인자: { direction: string; percent: number }) => {
      if (명령 !== 'mobile: scrollGesture') throw new Error(`모르는 명령: ${명령}`);
      return 민다(인자.direction, 인자.percent);
    },
  } as unknown as AppDriver;
  return { driver, 민것, 물음, 지금: () => ({ 밀림, 가장위 }) };
}

const 글목록 = (n: number) => Array.from({ length: n }, (_, i) => `글 ${String(i).padStart(2, '0')}`);

describe('스크롤해서찾기', () => {
  it('지금 보이는 글자는 굴리지 않고 그 요소를 준다', async () => {
    const 목록 = 가짜목록(글목록(20), { 처음: 600 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 08');
    expect(요소.elementId).toBe('줄8');
    expect(목록.민것).toEqual([]);
  });

  // UiScrollable.scrollIntoView 는 처음으로 되감고 찾는다 — 한 화면 밖 버튼을 찾으려 다시 찾으면 줄이 또 위로 밀려났다 (MDA 작성 #16183 UI-CARD-016)
  it('아래에 있는 글자는 지금 자리에서 아래로 밀며 찾고 처음으로 되감지 않는다', async () => {
    const 목록 = 가짜목록(글목록(30), { 처음: 600 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 14', { 목록: 'list' });
    expect(요소.elementId).toBe('줄14');
    expect(목록.지금().가장위).toBe(600);
    expect(목록.민것[0]).toBe('down 0.6');
  });

  it('아래 끝까지 없으면 위로 올라가며 찾는다', async () => {
    const 목록 = 가짜목록(글목록(30), { 처음: 1500 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 03');
    expect(요소.elementId).toBe('줄3');
    expect(목록.민것.filter((x) => x.startsWith('down')).length).toBeGreaterThan(0);
    expect(목록.민것.at(-1)).toMatch(/^up/);
  });

  // 6px 만 보이는 아바타를 눌러 옆 줄이 열렸다 (MDA 작성 #16183 UI-NOTI-007)
  it('목록 가장자리에 잘려 보이는 요소는 조금 더 밀어 다 보이게 한 뒤 준다', async () => {
    const 목록 = 가짜목록(글목록(30), { 처음: 0 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 08');
    expect((await 요소.getSize()).height).toBe(줄);
    expect((await 요소.getLocation()).y).toBeGreaterThan(위);
    expect((await 요소.getLocation()).y + 줄).toBeLessThan(위 + 높이);
  });

  // 아래로 밀면 접히는 탭 줄이 있다 — 다음 케이스가 그 탭을 못 눌렀다 (MDA 작성 #16183 UI-NOTI 10건)
  it('아래로 밀어 찾았으면 요소가 목록 안에 남는 만큼 위로 조금 당겨 접힌 헤더 영역을 편다', async () => {
    const 목록 = 가짜목록(글목록(30), { 처음: 0 });
    await 스크롤해서찾기(목록.driver, '글 10');
    expect(목록.민것.at(-1)).toBe('up 0.15');
  });

  // 끝없는 피드는 아래 끝이 없어 늘 최대만큼 내려간다 — 위로 최대만큼만 오르면 시작 자리 위를 못 본다
  it('시작 자리보다 위에 있는 글자는 아래로 민 만큼 더 올라가 찾는다', async () => {
    const 목록 = 가짜목록(글목록(100), { 처음: 3000 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 23', { 최대: 3 });
    expect(요소.elementId).toBe('줄23');
  });

  // 맨 위에서 위로 밀면 당겨서 새로고침이 돼 목록이 바뀐다
  it('맨 위 목록의 첫 줄은 위 가장자리에 붙어 있어도 위로 밀지 않는다', async () => {
    const 목록 = 가짜목록(글목록(20));
    await 스크롤해서찾기(목록.driver, '글 00');
    expect(목록.민것).toEqual([]);
  });

  it('굴리지 않고 보인 요소가 아래 가장자리에 걸치면 안으로 들인 뒤 접힌 헤더 영역을 편다', async () => {
    const 목록 = 가짜목록(글목록(20));
    await 스크롤해서찾기(목록.driver, '글 04');
    expect(목록.민것).toEqual(['down 0.3', 'up 0.15']);
  });

  it('헤더 영역이 펴지며 요소가 다시 아래 가장자리에 걸치면 요소를 다 보이게 하는 쪽을 택한다', async () => {
    const 목록 = 가짜목록(글목록(20), { 헤더: 100 });
    const 요소 = await 스크롤해서찾기(목록.driver, '글 07');
    expect(목록.민것.slice(-2)).toEqual(['up 0.15', 'down 0.15']);
    expect((await 요소.getSize()).height).toBe(줄);
  });

  it('위아래 끝까지 밀어도 없으면 던지고, 목록 자체를 주지 않는다', async () => {
    const 목록 = 가짜목록(글목록(12), { 처음: 300 });
    await expect(스크롤해서찾기(목록.driver, '없는 글')).rejects.toThrow('「없는 글」가 든 요소를 굴려도 찾지 못했다'); // words-ok: 기존 오류 문구
    expect(목록.물음.some((x) => x.includes('scrollIntoView'))).toBe(false);
  });

  it('최대는 아래로 미는 횟수 상한이고, 위로는 아래로 민 만큼 더 간다', async () => {
    const 목록 = 가짜목록(글목록(100), { 처음: 3000 });
    await expect(스크롤해서찾기(목록.driver, '없는 글', { 최대: 2 })).rejects.toThrow();
    expect(목록.민것).toEqual(['down 0.6', 'down 0.6', 'up 0.6', 'up 0.6', 'up 0.6', 'up 0.6']);
  });

  it('굴릴 목록이 화면에 없으면 그렇게 말하고 던진다', async () => {
    const 목록 = 가짜목록(글목록(5), { 목록있음: false });
    await expect(스크롤해서찾기(목록.driver, '글 01', { 목록: 'list' })).rejects.toThrow('굴릴 목록이 화면에 없다: list');
  });

  it('목록을 주면 그 resource-id 목록 안에서만 찾고 — 짧은 형태는 꾸러미가 붙어도 맞고, 안 주면 굴릴 수 있는 첫 목록이다', async () => {
    const 목록 = 가짜목록(글목록(5));
    await 스크롤해서찾기(목록.driver, '글 01', { 목록: 'timeline.list' });
    await 스크롤해서찾기(목록.driver, '글 01', { 목록: 'com.shop:id/list' });
    await 스크롤해서찾기(목록.driver, '글 01');
    expect(목록.물음).toContain('android=new UiSelector().resourceIdMatches("^(.*:id/)?timeline\\\\.list$").childSelector(new UiSelector().textContains("글 01"))');
    expect(목록.물음).toContain('android=new UiSelector().resourceIdMatches("^com\\\\.shop:id/list$")');
    expect(목록.물음).toContain('android=new UiSelector().scrollable(true).instance(0).childSelector(new UiSelector().textContains("글 01"))');
  });

  it('최대가 1~100 의 정수가 아니면 묻지 않고 던진다', async () => {
    const 목록 = 가짜목록(글목록(5));
    await expect(스크롤해서찾기(목록.driver, '글', { 최대: 0 })).rejects.toThrow('최대는 1~100 의 정수다');
    expect(목록.물음).toEqual([]);
  });
});

describe('줄찾기', () => {
  it('굴려서 보이게 한 뒤 목록 바로 아래에서 그 글자가 든 줄을 준다', async () => {
    const 목록 = 가짜목록(글목록(20), { 처음: 300 });
    const 결과 = await 줄찾기(목록.driver, '글 12', { 목록: 'list' });
    expect(결과.elementId).toBe('줄12');
    expect(목록.지금().가장위).toBe(300);
    expect(목록.물음.at(-1)).toBe(
      '//*[@resource-id="list" or @resource-id=concat(substring-before(@resource-id, ":id/"), ":id/", "list")]/*[contains(@text, "글 12") or .//*[contains(@text, "글 12")]]',
    );
  });

  it('목록을 안 주면 굴릴 수 있는 첫 목록 아래에서 고른다', async () => {
    const 목록 = 가짜목록(글목록(5));
    await 줄찾기(목록.driver, '글 01');
    expect(목록.물음.at(-1)).toMatch(/^\(\/\/\*\[@scrollable="true"\]\)\[1\]\/\*/);
  });

  it('글자는 보이지만 목록 바로 아래 줄에 없으면 던진다', async () => {
    const 목록 = 가짜목록(글목록(5), { 줄없음: true });
    await expect(줄찾기(목록.driver, '글 01', { 목록: 'list' })).rejects.toThrow('"글 01" 가 든 목록 줄을 찾지 못했다');
  });

  it('맞는 줄이 둘 이상이면 엉뚱한 줄을 주지 않고 던진다 — "글 1" 은 "글 10" 줄에도 든다', async () => {
    const 목록 = 가짜목록(['글 1', '글 10', '글 11']);
    await expect(줄찾기(목록.driver, '글 1', { 목록: 'list' })).rejects.toThrow('"글 1" 가 든 목록 줄이 화면에 3개다');
  });

  it('큰따옴표가 든 글자는 작은따옴표로 싸고, 두 따옴표가 다 들면 던진다', async () => {
    const 목록 = 가짜목록(['"공지" 첫 글']);
    await 줄찾기(목록.driver, '"공지"');
    expect(목록.물음.at(-1)).toContain(`contains(@text, '"공지"')`);
    await expect(줄찾기(목록.driver, `"공지" 'A'`)).rejects.toThrow('큰따옴표와 작은따옴표가 다 든 글자는 못 찾는다');
  });
});
