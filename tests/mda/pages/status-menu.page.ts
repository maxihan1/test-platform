import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 두번누르기, 뜰때까지, 보이나, 사라질때까지, 움직이는화면에서, 토스트글 } from '@platform/kit/parts';

import { 굴려서찾았나, 글읽기, 꾸러미, 누르기, 누르고떠있는창글읽기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

const 항목 = (글자: string): string => `android=new UiSelector().resourceId("android:id/title").text(${JSON.stringify(글자)})`;
const 항목포함 = (글자: string): string => `android=new UiSelector().resourceId("android:id/title").textContains(${JSON.stringify(글자)})`;

export class 글메뉴 {
  static readonly 주소 = 'app:.MainActivity/c2daf0455521';
  static readonly 항목들 = 'id=android:id/title';
  static readonly 창제목 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 창문구 = 'id=android:id/message';
  static readonly 창버튼들 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().className("android.widget.Button"))';
  static readonly 창확인 = 'id=android:id/button1';
  static readonly 창취소 = 'id=android:id/button2';
  static readonly 시트제목 = `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 시트계정 = `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().resourceId("${꾸러미}:id/text"))`;
  static readonly 시트안내들 = `android=new UiSelector().resourceId("${꾸러미}:id/content_wrap").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 시트확인 = 앱id('btn_confirm');
  static readonly 시트취소 = 앱id('btn_cancel');
  static readonly 스낵바 = 앱id('snackbar_text');
  static readonly 답장사전시트확인 = 앱id('btn_got_it');
  static readonly 답장사전시트다시안함 = 'android=new UiSelector().resourceIdMatches(".*:id/btn_dont_remind.*")';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글메뉴.항목들, 시간);
  }

  async 항목글자들(): Promise<string[]> {
    return 글자들(this.driver, 글메뉴.항목들);
  }

  async 항목보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 항목(글자), 시간);
  }

  async 항목포함보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 항목포함(글자), 시간);
  }

  async 굴려서항목찾기(글자: string): Promise<boolean> {
    if (await 보이나(this.driver, 항목포함(글자))) return true;
    return 굴려서찾았나(this.driver, 글자, { 최대: 5 });
  }

  async 항목누르기(글자: string): Promise<void> {
    await 누르기(this.driver, 항목(글자), 10_000);
    await 사라질때까지(this.driver, 항목(글자), 10_000);
  }

  async 항목누르고떠있는글읽기(글자: string, 조각: string, 시간 = 3_000): Promise<string> {
    return 누르고떠있는창글읽기(this.driver, () => 누르기(this.driver, 항목(글자), 10_000), 조각, 시간);
  }

  async 항목포함누르기(글자: string): Promise<void> {
    if (!(await this.굴려서항목찾기(글자))) throw new Error(`메뉴에 "${글자}" 가 든 항목이 없다`);
    await 누르기(this.driver, 항목포함(글자), 10_000);
    await 사라질때까지(this.driver, 항목포함(글자), 10_000);
  }

  async 닫기(): Promise<void> {
    await this.driver.back();
    await 사라질때까지(this.driver, 글메뉴.항목들, 10_000);
  }

  async 확인창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글메뉴.창버튼들, 시간);
  }

  async 확인창제목읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.창제목);
  }

  async 확인창문구읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.창문구);
  }

  async 확인창버튼글자들(): Promise<string[]> {
    if (!(await this.확인창떴나())) return [];
    return 부모안글자들(this.driver, 'android:id/buttonPanel', 'new UiSelector().className("android.widget.Button")');
  }

  async 확인누르고진행문구읽기(시간 = 10_000): Promise<string> {
    const 묻는글 = await 글읽기(this.driver, 글메뉴.창문구, 3_000);
    let 글 = '';
    await 움직이는화면에서(
      this.driver,
      async () => {
        await 누르기(this.driver, 글메뉴.창확인);
        await 될때까지(
          this.driver,
          async () => {
            const 칸 = (await this.driver.$$(글메뉴.창문구).getElements())[0];
            글 = 칸 === undefined ? '' : await 칸.getText().catch(() => '');
            return 글 !== '' && 글 !== 묻는글;
          },
          시간,
        );
      },
      0,
    );
    return 글 === 묻는글 ? '' : 글;
  }

  async 확인창확인누르기(): Promise<void> {
    await 누르기(this.driver, 글메뉴.창확인);
    await 사라질때까지(this.driver, 글메뉴.창확인, 10_000);
  }

  async 확인창확인두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 글메뉴.창확인, 10_000))) throw new Error('확인 창 확인 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(글메뉴.창확인).getElement());
  }

  async 확인창취소누르기(): Promise<void> {
    await 누르기(this.driver, 글메뉴.창취소);
    await 사라질때까지(this.driver, 글메뉴.창취소, 10_000);
  }

  async 시트떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글메뉴.시트확인, 시간);
  }

  async 시트제목읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.시트제목);
  }

  async 시트계정읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.시트계정);
  }

  async 시트안내글들(): Promise<string[]> {
    if (!(await this.시트떴나())) return [];
    return 부모안글자들(this.driver, 'content_wrap', 'new UiSelector().className("android.widget.TextView")');
  }

  async 시트확인글읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.시트확인);
  }

  async 시트취소글읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.시트취소);
  }

  async 답장사전시트확인글읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.답장사전시트확인);
  }

  async 답장사전시트다시안함글읽기(): Promise<string> {
    return 글읽기(this.driver, 글메뉴.답장사전시트다시안함);
  }

  async 시트확인누르기(): Promise<void> {
    await 누르기(this.driver, 글메뉴.시트확인);
    await 사라질때까지(this.driver, 글메뉴.시트확인, 10_000);
  }

  async 시트취소누르기(): Promise<void> {
    await 누르기(this.driver, 글메뉴.시트취소);
    await 사라질때까지(this.driver, 글메뉴.시트취소, 10_000);
  }

  async 스낵바읽기(시간 = 10_000): Promise<string> {
    return 토스트글(this.driver, 글메뉴.스낵바, 시간);
  }

  async 토스트읽기(시간 = 10_000): Promise<string> {
    return 토스트글(this.driver, '//android.widget.Toast', 시간);
  }
}
