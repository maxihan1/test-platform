import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 두번누르기, 보이나, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기, 길게눌러끌어놓기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export type 항목칸 = '라벨' | '내용';

const 칸id: Record<항목칸, string> = { 라벨: 'label', 내용: 'value' };
const 칸자리: Record<항목칸, string> = { 라벨: 'label_wrap', 내용: 'value_wrap' };

export class 프로필항목화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Custom fields';
  static readonly 제목 = 목록안글자('Custom fields', 'toolbar');
  static readonly 추가버튼 = 앱id('add');
  static readonly 도움말 = 앱id('help_text');
  static readonly 위로 = '~상위 메뉴로 이동';
  static readonly 창제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 창저장 = 목록안글자('저장', 'toolbar');
  static readonly 창뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  static 창칸(칸: 항목칸): string {
    return 앱id(칸id[칸]);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필항목화면.제목, 시간);
  }

  async 추가버튼보이나(시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 프로필항목화면.추가버튼, 시간) : 보이나(this.driver, 프로필항목화면.추가버튼);
  }

  async 추가누르기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.추가버튼);
    if (!(await this.창떴나(10_000))) throw new Error('[Add field]를 눌렀지만 항목 편집 창이 안 떴다');
  }

  async 항목보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(글자), 시간) : 보이나(this.driver, 목록안글자포함(글자));
  }

  async 항목누르기(글자: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 목록안글자포함(글자), 10_000))) throw new Error(`항목 "${글자}" 줄이 안 보인다`);
    const 라벨들 = await this.driver.$$(앱id('title')).getElements();
    const 버튼들 = await this.driver.$$(앱id('edit')).getElements();
    let 차례 = -1;
    for (let i = 0; i < 라벨들.length && 차례 < 0; i += 1) if ((await 라벨들[i]!.getText()).includes(글자)) 차례 = i;
    const 버튼 = 버튼들[차례];
    if (버튼 === undefined) throw new Error(`항목 "${글자}" 줄의 편집 버튼을 못 찾았다(라벨 ${String(라벨들.length)}개 · 버튼 ${String(버튼들.length)}개)`);
    await 버튼.click();
    if (!(await this.창떴나(10_000))) throw new Error(`항목 "${글자}"의 편집 버튼을 눌렀지만 항목 편집 창이 안 떴다`);
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.위로);
  }

  async 창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필항목화면.창칸('라벨'), 시간);
  }

  async 창제목읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필항목화면.창제목);
  }

  async 창칸보이나(칸: 항목칸, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필항목화면.창칸(칸), 시간);
  }

  async 창칸넣기(칸: 항목칸, 값: string): Promise<void> {
    await 칸에적기(await this.driver.$(프로필항목화면.창칸(칸)).getElement(), 값);
  }

  async 창칸비우기(칸: 항목칸): Promise<void> {
    await 칸비우기(await this.driver.$(프로필항목화면.창칸(칸)).getElement());
  }

  async 창칸읽기(칸: 항목칸): Promise<string> {
    return 글읽기(this.driver, 프로필항목화면.창칸(칸));
  }

  async 창힌트보이나(칸: 항목칸, 글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록안글자(글자, 칸자리[칸]), 시간);
  }

  async 창저장켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 프로필항목화면.창저장, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${프로필항목화면.창저장}`);
    return (await this.driver.$(프로필항목화면.창저장).getAttribute('enabled')) === 'true';
  }

  async 창저장누르기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.창저장);
  }

  async 창저장두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필항목화면.창저장, 10_000))) throw new Error('항목 편집 창 [저장] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(프로필항목화면.창저장).getElement());
  }

  async 창뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.창뒤로);
  }

  static readonly 줄라벨 = 앱id('title');
  static readonly 창삭제 = 앱id('delete');
  static readonly 삭제창제목 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("Delete field?")';
  static readonly 삭제창확인 = 'id=android:id/button1';

  static 손잡이(번째: number): string {
    return `android=new UiSelector().resourceId("org.joinmastodon.android:id/dragger_thingy").instance(${String(번째)})`;
  }

  async 항목라벨들(): Promise<string[]> {
    const 요소들 = await this.driver.$$(프로필항목화면.줄라벨).getElements();
    const 글들: string[] = [];
    for (const 요소 of 요소들) 글들.push(await 요소.getText());
    return 글들;
  }

  async 항목수(라벨: string): Promise<number> {
    return (await this.항목라벨들()).filter((글) => 글 === 라벨).length;
  }

  async 창삭제누르기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.창삭제);
  }

  async 삭제창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필항목화면.삭제창제목, 시간);
  }

  async 삭제창확인누르기(): Promise<void> {
    await 누르기(this.driver, 프로필항목화면.삭제창확인);
  }

  async 항목지우기(라벨: string): Promise<void> {
    await this.항목누르기(라벨);
    await this.창삭제누르기();
    if (!(await this.삭제창떴나())) throw new Error(`항목 "${라벨}" [삭제]를 눌렀지만 "Delete field?" 창이 안 떴다`);
    await this.삭제창확인누르기();
    await this.떴나(10_000);
  }

  async 항목더하기(라벨: string, 내용: string): Promise<void> {
    await this.추가누르기();
    await this.창칸넣기('라벨', 라벨);
    await this.창칸넣기('내용', 내용);
    await this.창저장누르기();
    if (!(await this.항목보이나(라벨, 15_000))) throw new Error(`항목 "${라벨}"을 저장했지만 목록에 안 보인다`);
  }

  async 둘째를첫째로끌기(): Promise<void> {
    await 길게눌러끌어놓기(this.driver, 프로필항목화면.손잡이(1), 프로필항목화면.손잡이(0));
  }
}
