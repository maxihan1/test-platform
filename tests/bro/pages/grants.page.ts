import type { Locator, Page } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 입력창 } from '../components/modal.component.js';
import { 쪽넘기기 } from '../components/pager.component.js';
import { 토스트 } from '../components/toast.component.js';

export interface 지급폼값 {
  캐릭터?: string;
  아이템?: readonly { 이름: string; 수량: number }[];
  골드?: number;
  제목?: string;
  사유?: string;
  본문?: string;
}

const 글자틀 = (글: string): string => 글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class 지급화면 {
  static readonly 주소 = '/grants';

  readonly 머리: 머리줄;
  readonly 알림: 토스트;
  readonly 창: 입력창;
  readonly 쪽: 쪽넘기기;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 받는캐릭터칸: Locator;
  readonly 후보들: Locator;
  readonly 후보없음: Locator;
  readonly 칩들: Locator;
  readonly 아이템이름칸들: Locator;
  readonly 수량칸들: Locator;
  readonly 빼기버튼들: Locator;
  readonly 아이템줄더하기: Locator;
  readonly 골드칸: Locator;
  readonly 우편제목칸: Locator;
  readonly 지급사유칸: Locator;
  readonly 우편본문칸: Locator;
  readonly 안내: Locator;
  readonly 보내기버튼: Locator;
  readonly 이력표: Locator;
  readonly 이력머리들: Locator;
  readonly 이력줄들: Locator;
  readonly 이력없음: Locator;
  readonly 보냄토스트: Locator;
  readonly 회수사유칸: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.알림 = new 토스트(page);
    this.창 = new 입력창(page);
    this.쪽 = new 쪽넘기기(page);
    this.본문 = page.getByRole('main');
    this.제목 = page.getByRole('heading', { name: '지급 · 회수', level: 1 });
    this.받는캐릭터칸 = page.getByRole('searchbox', { name: '받는 캐릭터 (1~50명)' });
    this.후보들 = this.본문.getByRole('button', { name: / #\d+ · 계정 \d+/ });
    this.후보없음 = this.본문.getByText('찾는 캐릭터가 없습니다', { exact: true });
    this.칩들 = this.본문.getByRole('button', { name: / 빼기$/ });
    this.아이템이름칸들 = page.getByRole('combobox', { name: '아이템 이름', exact: true });
    this.수량칸들 = page.getByRole('spinbutton', { name: '수량', exact: true });
    this.빼기버튼들 = this.본문.getByRole('button', { name: '빼기', exact: true });
    this.아이템줄더하기 = page.getByRole('button', { name: '아이템 줄 더하기', exact: true });
    this.골드칸 = page.getByRole('spinbutton', { name: '골드', exact: true });
    this.우편제목칸 = page.getByRole('textbox', { name: '우편 제목 (1~50자)', exact: true });
    this.지급사유칸 = page.getByRole('textbox', { name: '지급 사유 (1~200자, 기록에만 남음)', exact: true });
    this.우편본문칸 = page.getByRole('textbox', { name: '우편 본문 (500자까지)', exact: true });
    this.안내 = page.getByText('보낸 우편은 받는 사람이 게임 우편함에서 첨부를 받습니다. 안 받은 첨부만 회수할 수 있습니다.', { exact: true });
    this.보내기버튼 = this.본문.getByRole('button', { name: '보내기', exact: true });
    this.이력표 = this.본문.getByRole('table');
    this.이력머리들 = this.이력표.getByRole('columnheader');
    this.이력줄들 = this.이력표.getByRole('row').filter({ has: page.getByRole('cell') });
    this.이력없음 = this.본문.getByText('아직 보낸 지급이 없습니다', { exact: true });
    this.보냄토스트 = this.알림.모두.filter({ hasText: /^지급 #\d+ 우편을 \d+명에게 보냈습니다$/ });
    this.회수사유칸 = page.getByRole('dialog').getByRole('textbox', { name: '회수 사유 (1~200자)', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(지급화면.주소);
    await this.그려질때까지();
  }

  async 주소로열기(받는캐릭터: string): Promise<void> {
    await this.page.goto(`${지급화면.주소}?to=${encodeURIComponent(받는캐릭터)}`);
    await this.그려질때까지();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목.waitFor();
    await this.아이템이름칸들.first().waitFor();
    await this.쪽.쪽이될때까지(1);
  }

  async 새로고침(): Promise<void> {
    await this.page.reload();
    await this.그려질때까지();
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack();
  }

  async 캐릭터검색(글: string): Promise<void> {
    await this.받는캐릭터칸.fill(글);
    await this.후보들.first().or(this.후보없음).waitFor();
  }

  후보(이름: string): Locator {
    return this.후보들.filter({ hasText: new RegExp(`^${글자틀(이름)} #`) });
  }

  칩(이름: string): Locator {
    return this.본문.getByRole('button', { name: `${이름} 빼기`, exact: true });
  }

  async 캐릭터고르기(이름: string): Promise<void> {
    await this.캐릭터검색(이름);
    await this.후보(이름).first().click();
    await this.칩(이름).waitFor();
  }

  async 여럿고르기(검색어들: readonly string[], 명수: number): Promise<void> {
    for (const 검색어 of 검색어들) {
      await this.캐릭터검색(검색어);
      const 수 = await this.후보들.count();
      for (let i = 0; i < 수 && (await this.칩들.count()) < 명수; i += 1) {
        const 이름 = (await this.후보들.nth(i).innerText()).split(' #')[0] ?? '';
        if ((await this.칩(이름).count()) === 0) await this.후보들.nth(i).click();
      }
      if ((await this.칩들.count()) >= 명수) return;
    }
    throw new Error(`받는 캐릭터를 ${String(명수)}명까지 고르지 못했다 — 검색어 ${검색어들.join(', ')}`);
  }

  async 안고른후보누르기(검색어들: readonly string[]): Promise<void> {
    for (const 검색어 of 검색어들) {
      await this.캐릭터검색(검색어);
      const 수 = await this.후보들.count();
      for (let i = 0; i < 수; i += 1) {
        const 이름 = (await this.후보들.nth(i).innerText()).split(' #')[0] ?? '';
        if ((await this.칩(이름).count()) === 0) {
          await this.후보들.nth(i).click();
          return;
        }
      }
    }
    throw new Error(`아직 안 고른 후보가 없다 — 검색어 ${검색어들.join(', ')}`);
  }

  async 칩글(이름: string): Promise<string> {
    return (await this.칩(이름).innerText()).replace(/\s*×\s*$/, '').trim();
  }

  async 후보글들(): Promise<string[]> {
    return (await this.후보들.allInnerTexts()).map((글) => 글.replace(/\s+/g, ' ').trim());
  }

  async 줄더하기(횟수: number): Promise<void> {
    for (let i = 0; i < 횟수; i += 1) {
      const 전 = await this.아이템이름칸들.count();
      await this.아이템줄더하기.click();
      if (전 < 5) await this.아이템이름칸들.nth(전).waitFor();
    }
  }

  async 아이템채우기(목록: readonly { 이름: string; 수량: number }[]): Promise<void> {
    for (const [i, 줄] of 목록.entries()) {
      if ((await this.아이템이름칸들.count()) <= i) {
        await this.아이템줄더하기.click();
        await this.아이템이름칸들.nth(i).waitFor();
      }
      await this.아이템이름칸들.nth(i).fill(줄.이름);
      await this.수량칸들.nth(i).fill(String(줄.수량));
    }
  }

  async 폼채우기(값: 지급폼값): Promise<void> {
    if (값.캐릭터 !== undefined) await this.캐릭터고르기(값.캐릭터);
    if (값.아이템 !== undefined) await this.아이템채우기(값.아이템);
    if (값.골드 !== undefined) await this.골드칸.fill(String(값.골드));
    if (값.제목 !== undefined) await this.우편제목칸.fill(값.제목);
    if (값.사유 !== undefined) await this.지급사유칸.fill(값.사유);
    if (값.본문 !== undefined) await this.우편본문칸.fill(값.본문);
  }

  async 보내기누르기(): Promise<void> {
    await this.보내기버튼.click();
    await this.창.버튼('보내기').waitFor();
  }

  async 창보내기(): Promise<void> {
    await this.창.버튼('보내기').click();
    await this.창.닫힐때까지();
  }

  async 창보내기두번(): Promise<void> {
    await this.창.버튼('보내기').dblclick();
    await this.창.닫힐때까지();
  }

  async 창닫기(): Promise<void> {
    await this.창.버튼('닫기').click();
    await this.창.닫힐때까지();
  }

  async 폼보내기(): Promise<void> {
    await this.보내기누르기();
    await this.창보내기();
  }

  async 토스트글(): Promise<string> {
    const 떴다 = await this.알림.모두.last().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    if (!떴다) return '';
    return (await this.알림.모두.last().innerText()).trim();
  }

  async 아이템후보수(): Promise<number> {
    const 칸 = await this.아이템이름칸들.first().elementHandle();
    await this.page
      .waitForFunction((el) => ((el as HTMLInputElement | null)?.list?.options.length ?? 0) > 0, 칸, { timeout: 10_000 })
      .then(() => undefined, () => undefined);
    return this.아이템이름칸들.first().evaluate((el) => (el as HTMLInputElement).list?.options.length ?? 0);
  }

  이력줄(제목: string): Locator {
    return this.이력줄들.filter({ has: this.page.getByRole('cell', { name: 제목, exact: true }) });
  }

  이력줄번호(번호: number): Locator {
    return this.이력줄들.filter({ has: this.page.getByRole('cell', { name: String(번호), exact: true }) });
  }

  async 칸(줄: Locator, 열이름: string): Promise<Locator> {
    const 머리글 = (await this.이력머리들.allInnerTexts()).map((글) => 글.trim());
    const 자리 = 머리글.indexOf(열이름);
    if (자리 < 0) throw new Error(`지급 이력 표에 [${열이름}] 열이 없다 — ${머리글.join(', ')}`);
    return 줄.getByRole('cell').nth(자리);
  }

  async 칸글(줄: Locator, 열이름: string): Promise<string> {
    return (await (await this.칸(줄, 열이름)).innerText()).trim();
  }

  async 맨위줄제목(기준번호: number): Promise<string> {
    const 줄수 = await this.이력줄들.count();
    for (let i = 0; i < 줄수; i += 1) {
      const 줄 = this.이력줄들.nth(i);
      if (Number(await this.칸글(줄, '번호')) <= 기준번호) return this.칸글(줄, '제목');
    }
    return '';
  }

  async 줄칸글(줄: Locator, 열이름: string): Promise<string> {
    const 보임 = await 줄.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    return 보임 ? this.칸글(줄, 열이름) : '';
  }

  async 이름칩한줄인가(줄: Locator): Promise<boolean> {
    const 칸 = await this.칸(줄, '받는 캐릭터');
    return 칸.evaluate((td) => {
      const 글 = [...td.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
      const 칩 = td.children[0];
      if (글 === undefined || 칩 === undefined) return false;
      const 범위 = document.createRange();
      범위.selectNodeContents(글);
      const 가 = 범위.getBoundingClientRect();
      const 나 = 칩.getBoundingClientRect();
      return Math.abs((가.top + 가.bottom) / 2 - (나.top + 나.bottom) / 2) < 나.height;
    });
  }

  회수버튼(줄: Locator): Locator {
    return 줄.getByRole('button', { name: '회수', exact: true });
  }

  async 회수창열기(줄: Locator): Promise<void> {
    await this.회수버튼(줄).click();
    await this.회수사유칸.waitFor();
  }

  async 회수하기(사유: string): Promise<void> {
    await this.회수사유칸.fill(사유);
    await this.창.버튼('회수').click();
  }

  async 회수두번(사유: string): Promise<void> {
    await this.회수사유칸.fill(사유);
    await this.창.버튼('회수').dblclick();
  }

  async 다음쪽(번호: number): Promise<void> {
    await this.쪽.다음.click();
    await this.쪽.쪽이될때까지(번호);
  }
}
