import type { ElementHandle, Locator, Page } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 쪽넘기기 } from '../components/pager.component.js';
import { 토스트 } from '../components/toast.component.js';

export interface 기록조건 {
  tab?: 'items';
  f?: string;
  q?: string;
}

export class 기록화면 {
  static readonly 주소 = '/logs';

  readonly 머리: 머리줄;
  readonly 알림: 토스트;
  readonly 쪽: 쪽넘기기;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 운영자작업탭: Locator;
  readonly 아이템흐름탭: Locator;
  readonly 종류상자: Locator;
  readonly 종류선택지: Locator;
  readonly 검색칸: Locator;
  readonly 총건수: Locator;
  readonly 표: Locator;
  readonly 열이름들: Locator;
  readonly 빈글: Locator;
  readonly 안내: Locator;
  readonly 수정버튼: Locator;
  readonly 삭제버튼: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.알림 = new 토스트(page);
    this.쪽 = new 쪽넘기기(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '기록', level: 1 });
    this.운영자작업탭 = this.본문.getByRole('tab', { name: '운영자 작업', exact: true });
    this.아이템흐름탭 = this.본문.getByRole('tab', { name: '아이템 흐름', exact: true });
    this.종류상자 = this.본문.getByRole('combobox', { name: '종류' });
    this.종류선택지 = this.종류상자.getByRole('option');
    this.검색칸 = this.본문.getByRole('searchbox', { name: '검색' });
    this.총건수 = this.본문.getByText(/^총 [\d,]+건$/);
    this.표 = this.본문.getByRole('table');
    this.열이름들 = this.표.getByRole('columnheader');
    this.빈글 = this.본문.getByText('기록이 없습니다', { exact: true });
    this.안내 = this.본문.getByText('최근 것부터. 아이템 흐름은 운영툴이 보낸 우편의 지급 · 게임에서 받은 것 · 회수한 것입니다.', { exact: true });
    this.수정버튼 = this.본문.getByRole('button', { name: '수정' });
    this.삭제버튼 = this.본문.getByRole('button', { name: '삭제' });
  }

  async 열기(): Promise<void> {
    await this.page.goto(기록화면.주소);
    await this.그려질때까지();
  }

  async 조건열기(조건: 기록조건): Promise<void> {
    const q = new URLSearchParams();
    if (조건.q !== undefined) q.set('q', 조건.q);
    if (조건.tab !== undefined) q.set('tab', 조건.tab);
    if (조건.f !== undefined) q.set('f', 조건.f);
    await this.page.goto(`${기록화면.주소}?${q.toString()}`);
    await this.그려질때까지();
  }

  async 그려질때까지(): Promise<void> {
    await this.총건수.waitFor();
    await this.표.or(this.빈글).waitFor();
  }

  열이름(이름: string): Locator {
    return this.표.getByRole('columnheader', { name: 이름, exact: true });
  }

  private async 지금내용(): Promise<ElementHandle> {
    return this.표.or(this.빈글).elementHandle();
  }

  private async 바뀔때까지(옛: ElementHandle): Promise<void> {
    await this.page.waitForFunction((el) => !el.isConnected, 옛);
    await this.그려질때까지();
  }

  async 검색(글: string): Promise<void> {
    const 옛 = await this.지금내용();
    await this.검색칸.fill(글);
    await this.바뀔때까지(옛);
  }

  async 종류선택(이름: string): Promise<void> {
    const 옛 = await this.지금내용();
    await this.종류상자.selectOption({ label: 이름 });
    await this.바뀔때까지(옛);
  }

  async 탭선택(이름: '운영자 작업' | '아이템 흐름'): Promise<void> {
    const 옛 = await this.지금내용();
    await (이름 === '운영자 작업' ? this.운영자작업탭 : this.아이템흐름탭).click();
    await this.바뀔때까지(옛);
  }

  async 선택된탭다시선택(): Promise<void> {
    await this.운영자작업탭.click();
    await this.두프레임();
  }

  async 다음쪽(): Promise<void> {
    const 옛 = await this.지금내용();
    await this.쪽.다음.click();
    await this.바뀔때까지(옛);
  }

  async 종류상자열기(): Promise<void> {
    await this.종류상자.focus();
  }

  async 새로고침(): Promise<void> {
    await this.page.reload();
    await this.그려질때까지();
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack();
    await this.그려질때까지();
  }

  async 두프레임(): Promise<void> {
    await this.page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  }

  주소탭(): string {
    return new URL(this.page.url()).searchParams.get('tab') ?? '';
  }

  async 선택된종류(): Promise<string> {
    return this.종류상자.evaluate((s: HTMLSelectElement) => s.selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 선택지글(): Promise<string> {
    return (await this.종류선택지.allInnerTexts()).map((s) => s.trim()).join(', ');
  }

  async 열이름글(): Promise<string> {
    return (await this.열이름들.allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(', ');
  }

  async 쪽글(): Promise<string> {
    return (await this.쪽.쪽표시.innerText()).trim();
  }

  async 표읽기(): Promise<Record<string, string>[]> {
    if ((await this.표.count()) === 0) return [];
    return this.표.evaluate((t: HTMLTableElement) => {
      const 머리 = [...(t.tHead?.rows[0]?.cells ?? [])].map((c) => c.innerText.trim());
      return [...(t.tBodies[0]?.rows ?? [])].map((r) => Object.fromEntries([...r.cells].map((c, i) => [머리[i] || `칸${String(i)}`, c.innerText.trim()])));
    });
  }

  async 열글(열이름: string): Promise<string[]> {
    return (await this.표읽기()).map((r) => r[열이름] ?? '');
  }

  async 맨위줄(): Promise<Record<string, string>> {
    return (await this.표읽기())[0] ?? {};
  }
}
