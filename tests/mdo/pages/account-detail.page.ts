import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정상세화면 {
  static readonly 주소 = '/admin/accounts/:번호';

  readonly 틀: 관리틀;
  readonly 프로필링크: Locator;
  readonly 프로필항목들: Locator;
  readonly 처벌제목: Locator;
  readonly 처벌횟수문구: Locator;
  readonly 처벌카드들: Locator;
  readonly 참고사항칸: Locator;
  readonly 참고사항남기기: Locator;
  readonly 정지안내: Locator;
  readonly 삭제안내: Locator;
  readonly 가입이유표시: Locator;
  readonly 삭제링크들: Locator;
  readonly 되돌리기버튼들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.프로필링크 = this.틀.본문.getByRole('link', { name: /@\S+@\S+/ }).first();
    this.프로필항목들 = this.틀.본문.getByRole('term');
    this.처벌제목 = this.틀.본문.getByRole('heading', { name: '과거 처벌', exact: true });
    this.처벌횟수문구 = this.틀.본문.getByText(/^이 계정에는/);
    this.처벌카드들 = this.틀.본문.getByRole('link', { name: / 님이 / });
    this.참고사항칸 = this.틀.본문.getByRole('textbox', { name: '어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들', exact: true });
    this.참고사항남기기 = this.틀.본문.getByRole('button', { name: '참고사항 남기기', exact: true });
    this.정지안내 = this.틀.본문.getByText(/^계정이 정지되었습니다, 그리고/);
    this.삭제안내 = this.틀.본문.getByText(/^이 계정의 데이터는 복구할 수 없도록 삭제되었습니다\./);
    this.가입이유표시 = this.틀.본문.getByText('가입하려는 이유');
    this.삭제링크들 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
    this.되돌리기버튼들 = this.틀.본문.getByRole('link', { name: /해제|되돌리|취소/ }).or(this.틀.본문.getByRole('button', { name: /해제|되돌리|취소/ }));
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(계정상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 주소열기(번호: string): Promise<number> {
    const 응답 = await this.page.goto(계정상세화면.주소.replace(':번호', 번호));
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  번호(): string {
    return /\/admin\/accounts\/(\d+)/.exec(new URL(this.page.url()).pathname)?.[1] ?? '';
  }

  카운터(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(`\\s${이름}$`) });
  }

  로그인상태칸(값: string): Locator {
    return this.카운터('로그인 상태').filter({ hasText: 값 });
  }

  async 참고사항삭제누르기(글: string): Promise<void> {
    const 링크 = await this.참고사항삭제(글);
    if (링크 === null) throw new Error(`참고사항 "${글}" 의 [삭제] 링크가 없다`);
    await Promise.all([this.page.waitForEvent('load'), 링크.click()]);
    await this.틀.제목.waitFor();
  }

  async 처벌상세열기(): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/disputes\/strikes\/\d+$/), this.처벌카드들.first().click()]);
    await this.틀.제목.waitFor();
  }

  async 삭제링크주소들(): Promise<string[]> {
    return this.삭제링크들.evaluateAll((링크들) => 링크들.map((링크) => 링크.getAttribute('href') ?? ''));
  }

  async 빈참고사항삭제주소들(): Promise<string[]> {
    return this.삭제링크들.evaluateAll((링크들) =>
      링크들
        .filter((링크) => {
          let 묶음: Element = 링크;
          while (묶음.parentElement !== null && [...묶음.parentElement.getElementsByTagName('a')].filter((a) => (a.textContent ?? '').trim() === '삭제').length === 1) 묶음 = 묶음.parentElement;
          return [...묶음.children].some((칸) => 칸.getElementsByTagName('a').length === 0 && 칸.getElementsByTagName('time').length === 0 && 칸.tagName !== 'IMG' && (칸.textContent ?? '').trim() === '');
        })
        .map((링크) => 링크.getAttribute('href') ?? ''),
    );
  }

  async 주소로삭제누르기(주소: string): Promise<void> {
    const 자리 = (await this.삭제링크주소들()).indexOf(주소);
    if (자리 < 0) throw new Error(`계정 상세에 주소가 ${주소} 인 [삭제] 링크가 없다`);
    await Promise.all([this.page.waitForEvent('load'), this.삭제링크들.nth(자리).click()]);
    await this.틀.제목.waitFor();
  }

  async 참고사항삭제보임(글: string): Promise<boolean> {
    const 링크 = await this.참고사항삭제(글);
    return 링크 === null ? false : 링크.isVisible();
  }

  async 로그인상태(): Promise<string> {
    const 글 = await this.카운터('로그인 상태').innerText({ timeout: 5_000 }).catch(() => '');
    return 글.replace(/로그인 상태\s*$/, '').trim();
  }

  async 카운터누르기(이름: string): Promise<void> {
    const 지금 = this.page.url();
    await this.카운터(이름).click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  정보줄(이름: string): Locator {
    return this.틀.본문.getByRole('rowheader', { name: 이름, exact: true });
  }

  정보줄전체(이름: string): Locator {
    return this.틀.본문.getByRole('row').filter({ has: this.page.getByRole('rowheader', { name: 이름, exact: true }) });
  }

  async 전달표시(이름: string): Promise<string> {
    return this.정보줄전체(이름).getByRole('cell').first().evaluate((칸) => (칸.getElementsByClassName('material-check').length > 0 ? '✓' : 칸.getElementsByClassName('material-close').length > 0 ? '✗' : ''));
  }

  줄링크(줄: string, 이름: string): Locator {
    return this.정보줄전체(줄).getByRole('link', { name: 이름 });
  }

  정보값(이름: string, 값: string): Locator {
    return this.틀.본문
      .getByRole('row')
      .filter({ has: this.page.getByRole('rowheader', { name: 이름, exact: true }) })
      .getByRole('cell', { name: 값, exact: true });
  }

  링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true }).first();
  }

  조치(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true }).or(this.틀.본문.getByRole('button', { name: 이름, exact: true })).first();
  }

  async 조치누르기(이름: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.조치(이름).click()]);
    await this.틀.제목.waitFor();
  }

  async 이단계인증켜졌으면끄기(번호: string): Promise<void> {
    await this.열기(번호);
    if (await this.조치('2단계 인증을 비활성화').isVisible()) await this.조치누르기('2단계 인증을 비활성화');
  }

  async 조치만누르기(이름: string): Promise<void> {
    await this.조치(이름).click();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 링크누르기(이름: string): Promise<void> {
    const 지금 = this.page.url();
    await this.링크(이름).click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  글자(글: string | RegExp): Locator {
    return this.틀.본문.getByText(글).first();
  }

  참고사항(글: string): Locator {
    return this.틀.본문.getByText(글, { exact: true });
  }

  async 참고사항삭제(글: string): Promise<Locator | null> {
    const 개수 = await this.삭제링크들.count();
    for (let 차례 = 0; 차례 < 개수; 차례 += 1) {
      const 링크 = this.삭제링크들.nth(차례);
      const 맞음 = await 링크.evaluate((e, 찾을글) => {
        let 묶음 = e.parentElement;
        while (묶음 !== null && !(묶음.textContent ?? '').includes(찾을글)) 묶음 = 묶음.parentElement;
        if (묶음 === null) return false;
        return [...묶음.getElementsByTagName('a')].filter((a) => (a.textContent ?? '').trim() === '삭제').length === 1;
      }, 글);
      if (맞음) return 링크;
    }
    return null;
  }

  async 참고사항쓰기(글: string): Promise<void> {
    await this.참고사항칸.fill(글);
  }

  async 참고사항제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.참고사항남기기.click()]);
    await this.틀.제목.waitFor();
  }

  async 참고사항지우기(글: string, 번호: string): Promise<void> {
    if (this.번호() !== 번호) await this.열기(번호);
    for (let 남은횟수 = 5; 남은횟수 > 0 && (await this.참고사항삭제(글)) !== null; 남은횟수 -= 1) {
      await this.참고사항삭제누르기(글);
    }
  }

  async 참고사항글자수(): Promise<number> {
    return this.참고사항칸.evaluate((e) => (e as HTMLTextAreaElement).value.length);
  }

  async 참고사항두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.참고사항남기기.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 참고사항누른뒤새로고침(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST');
    await this.참고사항남기기.click({ noWaitAfter: true });
    await 응답;
    await this.page.reload().catch(() => undefined);
    await this.틀.제목.waitFor();
  }

  async 참고사항누른뒤뒤로가기(): Promise<void> {
    await this.참고사항제출();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  async 다시열며기다리기(대상: Locator, 한도: number): Promise<boolean> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      if (await 대상.isVisible()) return true;
      if (Date.now() > 끝) return false;
      await new Promise((다음) => setTimeout(다음, 1000));
      await this.다시열기();
    }
  }

  async 역할변경주소(): Promise<string> {
    return (await this.링크('역할 변경').getAttribute('href')) ?? '';
  }

  async 다시열기(): Promise<void> {
    await this.page.reload();
    await this.틀.제목.waitFor();
  }
}
