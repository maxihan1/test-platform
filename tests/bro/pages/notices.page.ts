import type { Locator, Page } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 입력창 } from '../components/modal.component.js';
import { 토스트 } from '../components/toast.component.js';

export interface 공지입력값 {
  제목?: string;
  내용?: string;
  시작?: string;
  끝?: string;
  켜기?: boolean;
}

export class 공지화면 {
  static readonly 주소 = '/notices';

  readonly 머리: 머리줄;
  readonly 알림: 토스트;
  readonly 창: 입력창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 안내: Locator;
  readonly 새공지버튼: Locator;
  readonly 빈글: Locator;
  readonly 표: Locator;
  readonly 열이름들: Locator;
  readonly 제목칸: Locator;
  readonly 내용칸: Locator;
  readonly 시작칸: Locator;
  readonly 끝칸: Locator;
  readonly 켜기체크: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.알림 = new 토스트(page);
    this.창 = new 입력창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '공지', level: 1 });
    this.안내 = this.본문.getByText('켜져 있고 기간 안인 공지만 게임 로그인 화면 · 접속 중 알림에 나갑니다.', { exact: true });
    this.새공지버튼 = this.본문.getByRole('button', { name: '새 공지', exact: true });
    this.빈글 = this.본문.getByText('공지가 없습니다', { exact: true });
    this.표 = this.본문.getByRole('table');
    this.열이름들 = this.표.getByRole('columnheader');
    this.제목칸 = this.창.창.getByLabel('제목 (1~60자)', { exact: true });
    this.내용칸 = this.창.창.getByLabel('내용 (1~1,000자)', { exact: true });
    this.시작칸 = this.창.창.getByLabel('보이기 시작 (비우면 지금)', { exact: true });
    this.끝칸 = this.창.창.getByLabel('보이기 끝 (비우면 끌 때까지)', { exact: true });
    this.켜기체크 = this.창.창.getByRole('checkbox', { name: '켜기', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(공지화면.주소);
    await this.그려질때까지();
  }

  async 진입만(): Promise<void> {
    await this.page.goto(공지화면.주소);
  }

  async 그려질때까지(): Promise<void> {
    await this.새공지버튼.waitFor();
    await this.표.or(this.빈글).waitFor();
  }

  오류글(글: string): Locator {
    return this.본문.getByText(글, { exact: true });
  }

  줄(제목: string): Locator {
    return this.표.getByRole('row').filter({ has: this.page.getByRole('cell', { name: 제목, exact: true }) });
  }

  켜기스위치(제목: string): Locator {
    return this.표.getByRole('checkbox', { name: `${제목} 켜기`, exact: true });
  }

  고치기버튼(제목: string): Locator {
    return this.줄(제목).getByRole('button', { name: '고치기', exact: true });
  }

  지우기버튼(제목: string): Locator {
    return this.줄(제목).getByRole('button', { name: '지우기', exact: true });
  }

  async 버튼빠진줄수(버튼이름: string): Promise<number> {
    const 줄들 = this.표.getByRole('row').filter({ has: this.page.getByRole('cell') });
    const 있는줄 = await 줄들.filter({ has: this.page.getByRole('button', { name: 버튼이름, exact: true }) }).count();
    return (await 줄들.count()) - 있는줄;
  }

  async 줄나올때까지(제목: string): Promise<void> {
    await this.줄(제목).first().waitFor();
  }

  async 표읽기(): Promise<Record<string, string>[]> {
    if ((await this.표.count()) === 0) return [];
    return this.표.evaluate((t: HTMLTableElement) => {
      const 머리 = [...(t.tHead?.rows[0]?.cells ?? [])].map((c) => c.innerText.trim());
      return [...(t.tBodies[0]?.rows ?? [])].map((r) => Object.fromEntries([...r.cells].map((c, i) => [머리[i] || `칸${String(i)}`, c.innerText.trim()])));
    });
  }

  async 칸글(제목: string, 열이름: string): Promise<string> {
    const 줄 = (await this.표읽기()).find((r) => r['제목'] === 제목);
    return 줄?.[열이름] ?? '';
  }

  async 열이름글(): Promise<string> {
    return (await this.열이름들.allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(', ');
  }

  async 새공지열기(): Promise<void> {
    await this.새공지버튼.click();
    await this.창.제목이('새 공지').waitFor();
    await this.제목칸.waitFor();
  }

  async 고치기열기(제목: string): Promise<void> {
    await this.고치기버튼(제목).click();
    await this.제목칸.waitFor();
  }

  async 지우기열기(제목: string): Promise<void> {
    await this.지우기버튼(제목).click();
    await this.창.버튼('지우기').waitFor();
  }

  async 입력(값: 공지입력값): Promise<void> {
    for (let 번 = 0; 번 < 3; 번 += 1) {
      if (값.제목 !== undefined) await this.제목칸.fill(값.제목);
      if (값.내용 !== undefined) await this.내용칸.fill(값.내용);
      if (값.시작 !== undefined) await this.시작칸.fill(값.시작);
      if (값.끝 !== undefined) await this.끝칸.fill(값.끝);
      if (값.켜기 === true) await this.켜기체크.check();
      if (값.켜기 === false) await this.켜기체크.uncheck();
      await this.두프레임();
      if (await this.입력남음(값)) return;
    }
    throw new Error(`공지 창 칸에 넣은 값이 세 번 다 남지 않았다 — 제목 ${String((await this.제목칸.inputValue()).length)}자 · 내용 ${String((await this.내용칸.inputValue()).length)}자`);
  }

  private async 입력남음(값: 공지입력값): Promise<boolean> {
    if (값.제목 !== undefined && (await this.제목칸.inputValue()) !== 값.제목.slice(0, 60)) return false;
    if (값.내용 !== undefined && (await this.내용칸.inputValue()) !== 값.내용.slice(0, 1000)) return false;
    if (값.켜기 !== undefined && (await this.켜기체크.isChecked()) !== 값.켜기) return false;
    return true;
  }

  async 저장누르기(): Promise<void> {
    await this.창.버튼('저장').click();
  }

  async 저장두번누르기(): Promise<void> {
    await this.창.버튼('저장').click({ clickCount: 2 });
  }

  async 창닫힘(): Promise<boolean> {
    return this.page.getByRole('dialog').first().waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
  }

  async 바깥누르기(): Promise<void> {
    await this.page.mouse.click(3, 3);
  }

  async Esc누르기(): Promise<void> {
    await this.page.keyboard.press('Escape');
  }

  async 새로고침(): Promise<void> {
    await this.page.reload();
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack();
  }

  async 두프레임(): Promise<void> {
    await this.page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  }

  async 브라우저시각(): Promise<string> {
    return this.page.evaluate(() => {
      const d = new Date();
      const p = (n: number): string => String(n).padStart(2, '0');
      return `${String(d.getFullYear())}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    });
  }
}
