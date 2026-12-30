import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 스크롤해서찾기, 움직이는화면에서, 칸에적기, 줄찾기, 토스트글 } from '@platform/kit/parts';

import { 굴려서찾았나, 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

const 목록안 = (자식: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(${자식})`;

export class 신고화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/게시물 신고';
  static readonly 목록 = 'list';
  static readonly 진행막대 = 앱id('top_progress');
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 줄제목들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/title")`);
  static readonly 줄부제들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  static readonly 목록글들 = 목록안('new UiSelector().className("android.widget.TextView")');
  static readonly 화면제목 = `android=new UiSelector().resourceId("${꾸러미}:id/appkit_content").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 의견칸 = `android=new UiSelector().className("android.widget.EditText").resourceId("${꾸러미}:id/text")`;
  static readonly 다음버튼 = 앱id('btn_next');
  static readonly 뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 신고화면.진행막대, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 신고화면.제목);
  }

  async 질문읽기(시간 = 10_000): Promise<string> {
    if (await 뜰때까지(this.driver, 신고화면.줄제목들, 시간)) return (await 글자들(this.driver, 신고화면.줄제목들))[0] ?? '';
    return 글읽기(this.driver, 신고화면.화면제목, 3_000);
  }

  async 줄제목들(): Promise<string[]> {
    return 부모안글자들(this.driver, 신고화면.목록, `new UiSelector().resourceId("${꾸러미}:id/title")`);
  }

  async 줄부제들(): Promise<string[]> {
    return 부모안글자들(this.driver, 신고화면.목록, `new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  }

  async 목록글자들(): Promise<string[]> {
    return 부모안글자들(this.driver, 신고화면.목록, 'new UiSelector().className("android.widget.TextView")');
  }

  async 완료화면글자들(): Promise<string[]> {
    return 부모안글자들(this.driver, 'appkit_content', 'new UiSelector().className("android.widget.TextView")');
  }

  async 굴려서보이나(글자: string, 최대 = 5): Promise<boolean> {
    return 굴려서찾았나(this.driver, 글자, { 목록: 신고화면.목록, 최대 });
  }

  async 신고됨도장뜰때까지(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 앱id('reported_stamp'), 시간);
  }

  async 줄부제읽기(이유: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 이유, { 목록: 신고화면.목록 });
    const 부제 = await 줄.$$(앱id('subtitle')).getElements();
    if (부제[0] !== undefined) return 부제[0].getText();
    throw new Error(`[${이유}] 줄에 부제가 없다`);
  }

  async 이유누르기(이유: string): Promise<void> {
    await (await 스크롤해서찾기(this.driver, 이유, { 목록: 신고화면.목록, 최대: 5 })).click();
  }

  async 줄누르기(글자: string): Promise<void> {
    await (await 스크롤해서찾기(this.driver, 글자, { 목록: 신고화면.목록, 최대: 5 })).click();
  }

  async 글선택됐나(글자: string): Promise<boolean> {
    const 줄 = await 줄찾기(this.driver, 글자, { 목록: 신고화면.목록 });
    const 칸 = await 줄.$$(앱id('checkbox')).getElements();
    if (칸[0] !== undefined) return (await 칸[0].getAttribute('checked')) === 'true' || (await 줄.getAttribute('checked')) === 'true';
    const 줄위 = (await this.driver.getElementRect(줄.elementId)).y;
    const 머리후보 = await this.driver
      .$$(`android=new UiSelector().resourceId("${꾸러미}:id/${신고화면.목록}").childSelector(new UiSelector().checkable(true))`)
      .getElements();
    let 머리줄: (typeof 머리후보)[number] | undefined;
    let 머리아래 = -1;
    for (const 후보 of 머리후보) {
      const 칸 = await this.driver.getElementRect(후보.elementId);
      const 아래 = 칸.y + 칸.height;
      if (아래 <= 줄위 + 2 && 아래 > 머리아래) {
        머리줄 = 후보;
        머리아래 = 아래;
      }
    }
    if (머리줄 === undefined) throw new Error(`"${글자}" 글 줄 위에 선택 칸이 있는 머리 줄을 찾지 못했다`);
    return (await 머리줄.getAttribute('checked')) === 'true';
  }

  async 다음켜졌나(시간 = 10_000): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 신고화면.다음버튼, 시간))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${신고화면.다음버튼}`);
    return (await this.driver.$(신고화면.다음버튼).getAttribute('enabled')) === 'true';
  }

  async 다음글읽기(): Promise<string> {
    return 글읽기(this.driver, 신고화면.다음버튼);
  }

  async 다음누르기(): Promise<void> {
    const 전 = await this.진행값();
    await 누르기(this.driver, 신고화면.다음버튼);
    await this.진행바뀔때까지(전);
  }

  async 다음누르고토스트읽기(시간 = 10_000): Promise<string> {
    if (!(await 뜰때까지(this.driver, 신고화면.다음버튼, 10_000))) throw new Error('신고 [다음] 버튼이 안 보인다');
    const 버튼 = await this.driver.$(신고화면.다음버튼).getElement();
    return 움직이는화면에서(this.driver, async () => {
      await 버튼.click();
      return 토스트글(this.driver, '//android.widget.Toast', 시간);
    });
  }

  async 다음두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 신고화면.다음버튼, 10_000))) throw new Error('신고 [다음] 버튼이 안 보인다');
    const 칸 = await this.driver.getElementRect((await this.driver.$(신고화면.다음버튼).getElement()).elementId);
    const 한번 = [
      { type: 'pointerDown' as const, button: 0 },
      { type: 'pause' as const, duration: 40 },
      { type: 'pointerUp' as const, button: 0 },
    ];
    await this.driver.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [{ type: 'pointerMove', duration: 0, x: Math.round(칸.x + 칸.width / 2), y: Math.round(칸.y + 칸.height / 2) }, ...한번, { type: 'pause', duration: 80 }, ...한번],
      },
    ]);
  }

  private async 진행값(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 신고화면.진행막대, 3_000))) return '';
    return this.driver.$(신고화면.진행막대).getText();
  }

  private async 진행바뀔때까지(전: string): Promise<void> {
    await 될때까지(this.driver, async () => (await this.진행값().catch(() => '')) !== 전, 15_000);
  }

  async 의견칸보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 신고화면.의견칸, 시간);
  }

  async 의견넣기(글: string): Promise<void> {
    if (!(await this.의견칸보이나())) throw new Error('신고 의견 입력칸이 안 보인다');
    await 칸에적기(await this.driver.$(신고화면.의견칸).getElement(), 글);
  }

  async 의견읽기(): Promise<string> {
    return 글읽기(this.driver, 신고화면.의견칸);
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 신고화면.뒤로);
  }

  async 토스트읽기(시간 = 10_000): Promise<string> {
    return 토스트글(this.driver, '//android.widget.Toast', 시간);
  }

  async 창문구읽기(시간 = 10_000): Promise<string> {
    return 글읽기(this.driver, 'id=android:id/message', 시간);
  }
}
