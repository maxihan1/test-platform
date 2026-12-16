import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 보이나, 요소안에서밀기, 움직이는화면에서, 칸비우기, 칸에적기, 키보드완료, 포커스칸에치기 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { 부모안요소들읽기, 부모안클래스 } from '../helpers/locator.helper.js';
import { 제목줄 } from '../helpers/system.helper.js';
import { 서버규칙화면 } from './server-rules.page.js';

export class 서버고르기화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/돌아오신 것을 환영합니다';
  static readonly 서버칸 = 앱id('search_edit');
  static readonly 제목 = 제목줄();
  static readonly 제목줄틀 = 앱id('toolbar');
  static readonly 로그인안내 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/list").childSelector(new UiSelector().className("android.widget.TextView").instance(0))';
  static readonly 필터줄 = 앱id('filters_scroll');
  static readonly 서버이름 = 앱id('title');
  static readonly 초대버튼 = 앱id('btn_use_invite');
  static readonly 다음버튼 = 앱id('btn_next');
  static readonly 로그인뒤로버튼 = '~뒤로 가기';
  static readonly 초대칸 = 앱id('edit');
  static readonly 초대안내 = 앱id('supporting_text');
  static readonly 초대창다음 = 'id=android:id/button1';
  static readonly 초대창취소 = 'id=android:id/button2';
  static readonly 빈안내 = 앱id('empty_text');

  constructor(private readonly driver: AppDriver) {}

  async 가입경로떴나(시간 = 20_000): Promise<boolean> {
    return 뜰때까지(this.driver, 서버고르기화면.초대버튼, 시간);
  }

  async 로그인경로떴나(시간 = 15_000): Promise<boolean> {
    return 될때까지(
      this.driver,
      async () =>
        (await 보이나(this.driver, 서버고르기화면.서버칸)) && (await 보이나(this.driver, 서버고르기화면.제목줄틀)) && !(await 보이나(this.driver, 서버고르기화면.초대버튼)),
      시간,
    );
  }

  async 창글모두(시간 = 20_000): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 부모안클래스('android:id/parentPanel', 'android.widget.TextView', 0), 시간))) return [];
    const 글들: string[] = [];
    for (let 순서 = 0; 순서 < 10; 순서 += 1) {
      const 글칸 = this.driver.$(부모안클래스('android:id/parentPanel', 'android.widget.TextView', 순서));
      if (!(await 글칸.isExisting())) break;
      글들.push(await 글칸.getText());
    }
    return 글들;
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.제목, 10_000))) return '';
    return this.driver.$(서버고르기화면.제목).getText();
  }

  async 로그인안내읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.로그인안내, 10_000))) return '';
    return this.driver.$(서버고르기화면.로그인안내).getText();
  }

  async 서버칸읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버칸, 10_000))) return '';
    return this.driver.$(서버고르기화면.서버칸).getText();
  }

  async 서버칸적기(글: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버칸, 10_000))) throw new Error('서버 입력칸이 안 보인다');
    await 칸에적기(await this.driver.$(서버고르기화면.서버칸).getElement(), 글);
  }

  async 서버칸에치기(글: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버칸, 10_000))) throw new Error('서버 입력칸이 안 보인다');
    await this.driver.$(서버고르기화면.서버칸).click();
    await 포커스칸에치기(this.driver, 글);
  }

  async 서버칸비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(서버고르기화면.서버칸).getElement());
  }

  async 키보드완료누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버칸, 10_000))) throw new Error('서버 입력칸이 안 보인다');
    await this.driver.$(서버고르기화면.서버칸).click();
    await 키보드완료(this.driver);
  }

  async 필터칩있나(): Promise<boolean> {
    return 보이나(this.driver, 서버고르기화면.필터줄);
  }

  async 필터칩글자들(최대 = 6): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.필터줄, 10_000))) return [];
    const 모은것: string[] = [];
    for (let i = 0; i < 최대; i++) {
      const 지금: string[] = [];
      for (let n = 0; n < 20; n++) {
        const 칩 = this.driver.$(부모안클래스('filters_container', 'android.widget.TextView', n));
        if (!(await 칩.isExisting())) break;
        지금.push(await 칩.getText());
      }
      const 새것 = 지금.filter((글) => !모은것.includes(글));
      if (i > 0 && 새것.length === 0) break;
      모은것.push(...새것);
      await 요소안에서밀기(this.driver, 서버고르기화면.필터줄, '왼쪽');
    }
    return 모은것;
  }

  async 서버이름들(시간 = 15_000): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버이름, 시간))) return [];
    return 글자들(this.driver, 서버고르기화면.서버이름);
  }

  async 빈안내보이나(): Promise<boolean> {
    return 보이나(this.driver, 서버고르기화면.빈안내);
  }

  async 맨위서버이름읽기(시간 = 15_000): Promise<string> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.서버이름, 시간))) return '';
    return this.driver.$(서버고르기화면.서버이름).getText();
  }

  async 서버설명처음읽기(서버: string, 시간 = 15_000): Promise<string> {
    let 설명 = '';
    await 움직이는화면에서(
      this.driver,
      async () =>
        될때까지(
          this.driver,
          async () => {
            const 글칸들 = await 부모안요소들읽기(this.driver, 'list', 'android.widget.TextView');
            let 카드 = '';
            for (const 글칸 of 글칸들) {
              if (글칸.id === `${꾸러미}:id/title`) 카드 = 글칸.글;
              else if (글칸.id === `${꾸러미}:id/description` && 카드 === 서버 && 글칸.글 !== '') {
                설명 = 글칸.글;
                return true;
              }
            }
            return false;
          },
          시간,
        ),
      0,
    );
    return 설명;
  }

  async 서버카드누르기(서버: string): Promise<void> {
    const 주소 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/title").text(${JSON.stringify(서버)}))`;
    if (!(await 뜰때까지(this.driver, 주소, 15_000))) throw new Error(`서버 목록에 "${서버}" 카드가 안 보인다`);
    await this.driver.$(주소).click();
  }

  async 다음켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.다음버튼, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${서버고르기화면.다음버튼}`);
    return (await this.driver.$(서버고르기화면.다음버튼).getAttribute('enabled')) === 'true';
  }

  async 다음누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.다음버튼, 10_000))) throw new Error('서버 고르기 [다음] 버튼이 안 보인다');
    await this.driver.$(서버고르기화면.다음버튼).click();
  }

  async 로그인뒤로누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.로그인뒤로버튼, 10_000))) throw new Error('[돌아오신 것을 환영합니다] 화면 [뒤로 가기] 버튼이 안 보인다');
    await this.driver.$(서버고르기화면.로그인뒤로버튼).click();
  }

  async 초대버튼보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 서버고르기화면.초대버튼, 10_000);
  }

  async 초대창열기(시간 = 10_000): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.초대버튼, 시간))) throw new Error('[초대 링크 사용하기] 버튼이 안 보인다');
    await this.driver.$(서버고르기화면.초대버튼).click();
    if (!(await this.초대창떴나(시간))) throw new Error(`[초대 링크 입력하기] 창이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 초대창떴나(시간 = 10_000): Promise<boolean> {
    return 움직이는화면에서(this.driver, async () => 뜰때까지(this.driver, 서버고르기화면.초대칸, 시간));
  }

  async 초대링크적기(링크: string): Promise<void> {
    await 칸에적기(await this.driver.$(서버고르기화면.초대칸).getElement(), 링크);
  }

  async 초대창다음누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 서버고르기화면.초대창다음, 10_000))) throw new Error('[초대 링크 입력하기] 창 [다음] 버튼이 안 보인다');
    await this.driver.$(서버고르기화면.초대창다음).click();
  }

  async 초대창취소누르기(): Promise<void> {
    await this.driver.$(서버고르기화면.초대창취소).click();
  }

  async 초대안내읽기(시간 = 10_000): Promise<string> {
    let 글 = '';
    await 될때까지(
      this.driver,
      async () => {
        const 칸 = this.driver.$(서버고르기화면.초대안내);
        글 = (await 칸.isExisting()) ? await 칸.getText() : '';
        return 글 !== '';
      },
      시간,
    );
    return 글;
  }

  async 초대링크로규칙열기(링크: string, 시간 = 20_000): Promise<void> {
    await this.초대창열기();
    await this.초대링크적기(링크);
    await this.초대창다음누르기();
    if (!(await new 서버규칙화면(this.driver).떴나(시간))) throw new Error(`초대 링크를 넣고 [다음]을 누른 뒤 ${String(시간)}ms 안에 [서버 규칙] 화면이 안 떴다`);
  }
}
