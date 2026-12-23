import { 글자들, 뜰때까지, 보이나, 사라질때까지 } from '@platform/kit/parts';

const 꾸러미 = 'com.google.android.calculator';
const 메뉴항목 = (이름: string): string => `android=new UiSelector().className("android.widget.TextView").text("${이름}")`;
const 테마항목 = (이름: string): string => `android=new UiSelector().className("android.widget.CheckedTextView").text("${이름}")`;

export type 메뉴이름 = '기록 삭제' | '테마 선택' | '개인정보처리방침' | '의견 보내기' | '고객센터';
export type 테마이름 = '밝게' | '어둡게' | '시스템 기본값';

export class 추가옵션메뉴 {
  static readonly 주소 = 'app:com.android.calculator2.Calculator/com.google.android.calculator:id/content';

  readonly 여는버튼 = '~추가 옵션';
  readonly 항목제목 = `id=${꾸러미}:id/title`;
  readonly 창글 = `id=${꾸러미}:id/message`;
  readonly 테마선택지 = 'id=android:id/text1';
  readonly 확인버튼 = 'id=android:id/button1';
  readonly 취소버튼 = 'id=android:id/button2';

  constructor(private readonly driver: WebdriverIO.Browser) {}

  async 열기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.여는버튼, 10_000))) throw new Error('[추가 옵션] 버튼이 10초 안에 보이지 않았다');
    await this.driver.$(this.여는버튼).click();
    if (!(await this.떴나(10_000))) throw new Error('추가 옵션 메뉴가 10초 안에 뜨지 않았다');
  }

  async 떴나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, this.항목제목, 시간);
  }

  async 닫혔나(): Promise<boolean> {
    return !(await 보이나(this.driver, this.항목제목));
  }

  async 항목들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 글자들(this.driver, this.항목제목);
  }

  async 고르기(이름: 메뉴이름): Promise<void> {
    if (!(await this.떴나())) await this.열기();
    const 주소 = 메뉴항목(이름);
    if (!(await 뜰때까지(this.driver, 주소, 10_000))) throw new Error(`메뉴 항목 ${이름} 이 10초 안에 보이지 않았다`);
    await this.driver.$(주소).click();
  }

  async 창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, this.취소버튼, 시간);
  }

  async 창글읽기(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.창글, 10_000))) return null;
    const 글 = await 글자들(this.driver, this.창글);
    return 글.length === 0 ? null : 글.join(' ');
  }

  async 확인(): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.확인버튼, 10_000))) throw new Error('창의 확인 · 삭제 버튼이 10초 안에 보이지 않았다');
    await this.driver.$(this.확인버튼).click();
    if (!(await 사라질때까지(this.driver, this.확인버튼, 10_000))) throw new Error('확인: 10초 안에 창이 닫히지 않았다');
  }

  async 취소(): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.취소버튼, 10_000))) throw new Error('창의 취소 버튼이 10초 안에 보이지 않았다');
    await this.driver.$(this.취소버튼).click();
    if (!(await 사라질때까지(this.driver, this.취소버튼, 10_000))) throw new Error('취소: 10초 안에 창이 닫히지 않았다');
  }

  async 창닫기(): Promise<void> {
    if (await 보이나(this.driver, this.취소버튼)) await this.취소();
    if (await 보이나(this.driver, this.항목제목)) {
      await this.driver.back();
      if (!(await 사라질때까지(this.driver, this.항목제목, 10_000))) throw new Error('창닫기: 10초 안에 메뉴가 닫히지 않았다');
    }
  }

  async 테마선택지들(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.테마선택지, 10_000))) return null;
    const 글 = await 글자들(this.driver, this.테마선택지);
    return 글.length === 0 ? null : 글.join(', ');
  }

  async 선택된테마(): Promise<string | null> {
    if (!(await 뜰때까지(this.driver, this.테마선택지, 10_000))) return null;
    for (const 줄 of await this.driver.$$(this.테마선택지).getElements()) {
      if ((await 줄.getAttribute('checked')) === 'true') return 줄.getText();
    }
    return null;
  }

  async 테마고르기(이름: 테마이름): Promise<void> {
    const 주소 = 테마항목(이름);
    if (!(await 뜰때까지(this.driver, 주소, 10_000))) throw new Error(`테마 선택지 ${이름} 이 10초 안에 보이지 않았다`);
    await this.driver.$(주소).click();
  }

  async 테마창열기(): Promise<void> {
    await this.고르기('테마 선택');
    if (!(await 뜰때까지(this.driver, this.테마선택지, 10_000))) throw new Error('[테마 선택] 창이 10초 안에 뜨지 않았다');
  }

  async 테마적용(이름: 테마이름): Promise<void> {
    await this.테마창열기();
    await this.테마고르기(이름);
    await this.확인();
  }

  async 기록모두삭제(): Promise<void> {
    await this.고르기('기록 삭제');
    if (!(await this.창떴나())) throw new Error('기록 삭제 확인 창이 10초 안에 뜨지 않았다');
    await this.확인();
  }
}
