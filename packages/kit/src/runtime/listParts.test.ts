// 앱 목록 부품 검사 — 가짜 driver 로 굴릴 목록 · 횟수 선택자와 목록 줄 구조식을 본다 (도메인/러너 §5.2 "목록 안 요소")
import { describe, expect, it, vi } from 'vitest';

import type { AppDriver } from './app.js';
import { 스크롤해서찾기, 줄찾기 } from './listParts.js';

/** 물은 선택자를 모으고, 맞는 선택자에 요소를 그 수만큼 주는 가짜 폰 */
function 가짜폰(몇개: (선택자: string) => number = () => 1) {
  const 물음 = vi.fn<(선택자: string) => void>();
  const driver = {
    $: (선택자: string) => ({ getElement: async () => (물음(선택자), { elementId: 몇개(선택자) > 0 ? 'e1' : undefined }) }),
    $$: (선택자: string) => ({ getElements: async () => (물음(선택자), Array.from({ length: 몇개(선택자) }, (_, i) => ({ elementId: `e${i + 1}` }))) }),
  } as unknown as AppDriver;
  return { driver, 물음 };
}

describe('스크롤해서찾기', () => {
  it('한 번만 묻고, 못 찾으면 던진다 — 이 선택자는 물을 때마다 목록을 다시 굴린다', async () => {
    const { driver, 물음 } = 가짜폰(() => 0);
    await expect(스크롤해서찾기(driver, '없는 글')).rejects.toThrow('「없는 글」가 든 요소를 굴려도 찾지 못했다'); // words-ok: 기존 오류 문구
    expect(물음).toHaveBeenCalledTimes(1);
  });

  it('목록을 안 주면 지금처럼 굴릴 수 있는 첫 목록을 굴린다', async () => {
    const { driver, 물음 } = 가짜폰();
    await 스크롤해서찾기(driver, '글 B');
    expect(물음.mock.calls[0]?.[0]).toBe('android=new UiScrollable(new UiSelector().scrollable(true).instance(0)).scrollIntoView(new UiSelector().textContains("글 B"))');
  });

  it('목록을 주면 그 resource-id 목록을 굴리고 — 짧은 꼴은 꾸러미가 붙어도 맞고, 최대는 굴리는 횟수 상한이다', async () => {
    const { driver, 물음 } = 가짜폰();
    await 스크롤해서찾기(driver, '글 B', { 목록: 'timeline.list', 최대: 5 });
    await 스크롤해서찾기(driver, '글 B', { 목록: 'com.shop:id/list' });
    expect(물음.mock.calls[0]?.[0]).toContain('new UiScrollable(new UiSelector().resourceIdMatches("^(.*:id/)?timeline\\\\.list$")).setMaxSearchSwipes(5)');
    expect(물음.mock.calls[1]?.[0]).toContain('new UiSelector().resourceIdMatches("^com\\\\.shop:id/list$"))');
  });

  it('최대가 1~100 의 정수가 아니면 묻지 않고 던진다', async () => {
    const { driver, 물음 } = 가짜폰();
    await expect(스크롤해서찾기(driver, '글', { 최대: 0 })).rejects.toThrow('최대는 1~100 의 정수다');
    expect(물음).not.toHaveBeenCalled();
  });
});

describe('줄찾기', () => {
  it('굴려서 보이게 한 뒤 목록 바로 아래에서 그 글자가 든 줄을 준다', async () => {
    const { driver, 물음 } = 가짜폰();
    const 줄 = await 줄찾기(driver, '글 B', { 목록: 'list' });
    expect(줄.elementId).toBe('e1');
    expect(물음.mock.calls[0]?.[0]).toContain('scrollIntoView');
    expect(물음.mock.calls[1]?.[0]).toBe(
      '//*[@resource-id="list" or @resource-id=concat(substring-before(@resource-id, ":id/"), ":id/", "list")]/*[contains(@text, "글 B") or .//*[contains(@text, "글 B")]]',
    );
  });

  it('목록을 안 주면 굴릴 수 있는 첫 목록 아래에서 고르고, 줄이 없으면 던진다', async () => {
    const { driver, 물음 } = 가짜폰((선택자) => (선택자.startsWith('(') ? 0 : 1));
    await expect(줄찾기(driver, '글 B')).rejects.toThrow('"글 B" 가 든 목록 줄을 찾지 못했다');
    expect(물음.mock.calls[1]?.[0]).toMatch(/^\(\/\/\*\[@scrollable="true"\]\)\[1\]\/\*/);
  });

  it('맞는 줄이 둘 이상이면 엉뚱한 줄을 주지 않고 던진다 — "글 1" 은 "글 10" 줄에도 든다', async () => {
    const { driver } = 가짜폰((선택자) => (선택자.startsWith('//') ? 2 : 1));
    await expect(줄찾기(driver, '글 1', { 목록: 'list' })).rejects.toThrow('"글 1" 가 든 목록 줄이 화면에 2개다');
  });

  it('큰따옴표가 든 글자는 작은따옴표로 싸고, 두 따옴표가 다 들면 던진다', async () => {
    const { driver, 물음 } = 가짜폰();
    await 줄찾기(driver, '"공지"');
    expect(물음.mock.calls[1]?.[0]).toContain(`contains(@text, '"공지"')`);
    await expect(줄찾기(driver, `"공지" 'A'`)).rejects.toThrow('큰따옴표와 작은따옴표가 다 든 글자는 못 찾는다');
  });
});
