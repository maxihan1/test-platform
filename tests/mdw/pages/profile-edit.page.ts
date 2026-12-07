import type { Locator, Page } from '@playwright/test';

import { 창 } from '../components/nav.component.js';

interface 올릴파일 {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export class 프로필편집화면 {
  static readonly 주소 = '/profile/edit';

  readonly 뜬창: 창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 완료: Locator;
  readonly 필드추가: Locator;
  readonly 해시태그추가: Locator;
  readonly 표시설정: Locator;
  readonly 자동화된계정: Locator;
  readonly 팔로워보여주기: Locator;
  readonly 표시이름버튼: Locator;
  readonly 자기소개버튼: Locator;
  readonly 아바타추가: Locator;
  readonly 표시이름칸: Locator;
  readonly 자기소개칸: Locator;
  readonly 라벨칸: Locator;
  readonly 내용칸: Locator;
  readonly 대체텍스트칸: Locator;
  readonly 파일탐색: Locator;
  readonly 줌: Locator;
  readonly 다음: Locator;
  readonly 창완료: Locator;
  readonly 저장: Locator;
  readonly 추천탭보이기: Locator;
  readonly 확인창: Locator;
  readonly 오류알림: Locator;
  readonly 자동화글: Locator;

  constructor(private readonly page: Page) {
    this.뜬창 = new 창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '프로필 편집', level: 1 });
    this.완료 = this.본문.getByRole('link', { name: '완료', exact: true });
    this.필드추가 = this.본문.getByRole('button', { name: '필드 추가' });
    this.해시태그추가 = this.본문.getByRole('button', { name: '해시태그 추가' });
    this.표시설정 = this.본문.getByRole('button', { name: '사용자 지정' });
    this.자동화된계정 = this.본문.getByRole('checkbox', { name: '자동화된 계정' });
    this.팔로워보여주기 = this.본문.getByText('팔로워와 팔로잉 보여주기').first();
    this.표시이름버튼 = this.본문.getByRole('button', { name: /^표시되는 이름 (추가|수정)$/ });
    this.자기소개버튼 = this.본문.getByRole('button', { name: /^자기소개 (추가|수정)$/ });
    this.아바타추가 = this.본문.getByRole('button', { name: /이미지 (추가|변경)/ }).last();
    this.표시이름칸 = page.getByRole('dialog').getByRole('textbox', { name: '표시되는 이름 수정' });
    this.자기소개칸 = page.getByRole('dialog').getByRole('textbox').first();
    this.라벨칸 = page.getByRole('dialog').getByRole('textbox', { name: '라벨' });
    this.내용칸 = page.getByRole('dialog').getByRole('textbox', { name: '내용' });
    this.대체텍스트칸 = page.getByRole('dialog').getByRole('textbox', { name: '대체 텍스트' });
    this.파일탐색 = page.getByRole('dialog').getByRole('button', { name: '파일 탐색' });
    this.줌 = page.getByRole('dialog').getByText('줌', { exact: true });
    this.다음 = page.getByRole('dialog').getByRole('button', { name: '다음', exact: true });
    this.창완료 = page.getByRole('dialog').getByRole('button', { name: '완료', exact: true });
    this.저장 = page.getByRole('dialog').getByRole('button', { name: '저장', exact: true });
    this.추천탭보이기 = page.getByRole('dialog').getByRole('checkbox', { name: "'추천' 탭 보이기" });
    this.확인창 = page.getByRole('dialog').filter({ hasText: /폐기|제거할까요/ }).or(page.getByRole('alertdialog')).first();
    this.오류알림 = page.getByRole('alert').first();
    this.자동화글 = this.본문.getByText('자동화된 계정', { exact: true }).first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  창문구(글: string | RegExp): Locator {
    return this.page.getByRole('dialog').getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(프로필편집화면.주소);
    await this.제목.waitFor();
    await this.표시이름버튼.waitFor();
  }

  async 필드추가비활성인가(): Promise<boolean> {
    return (await this.필드추가.count()) > 0 ? this.필드추가.isDisabled() : false;
  }

  async 해시태그추가누르기(): Promise<void> {
    await this.해시태그추가.click();
  }

  async 표시이름창열기(): Promise<void> {
    await this.표시이름버튼.click();
    await this.표시이름칸.waitFor();
    await this.창문구(/\d+\/40 글자/).waitFor();
  }

  async 자기소개창열기(): Promise<void> {
    await this.자기소개버튼.click();
    await this.자기소개칸.waitFor();
    await this.창문구(/\d+\/500 글자/).waitFor();
  }

  async 필드창열기(): Promise<void> {
    await this.필드추가.click();
    await this.라벨칸.waitFor();
    await this.창문구(/\d+\/40 권장 글자/).first().waitFor();
    const 칸 = await this.라벨칸.elementHandle();
    await this.page.waitForFunction((e) => (e as HTMLInputElement | null)?.maxLength !== undefined && (e as HTMLInputElement).maxLength > 0, 칸, { timeout: 10_000 }).catch(() => undefined);
  }

  async 표시설정열기(): Promise<void> {
    await this.표시설정.click();
    await this.추천탭보이기.waitFor();
  }

  async 칸채우기(칸: Locator, 글: string): Promise<void> {
    await 칸.fill(글);
  }

  async 칸길이(칸: Locator): Promise<number> {
    return (await 칸.inputValue()).length;
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 창저장(): Promise<Record<string, unknown>> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'PATCH' && new URL(r.url()).pathname === '/api/v1/profile');
    await this.저장.click();
    const 받음 = await 응답;
    return { 상태: 받음.status(), ...((await 받음.json().catch(() => ({}))) as Record<string, unknown>) };
  }

  async 창닫기(): Promise<void> {
    await this.page.keyboard.press('Escape');
  }

  async 사진고르기(파일: 올릴파일): Promise<void> {
    await this.아바타추가.click();
    const 고르기 = this.page.waitForEvent('filechooser');
    await this.파일탐색.click();
    await (await 고르기).setFiles(파일);
    await this.다음.or(this.대체텍스트칸).first().waitFor();
  }

  async 대체텍스트단계로(): Promise<void> {
    if ((await this.다음.count()) > 0) await this.다음.click();
    await this.대체텍스트칸.waitFor();
    await this.창문구('0/150').waitFor();
  }

  async 대체텍스트입력(글: string): Promise<void> {
    await this.대체텍스트칸.fill(글);
    await this.창문구(`${Math.min(글.length, 150)}/150`).waitFor();
  }

  async 사진저장(): Promise<Record<string, unknown>> {
    const 응답 = this.page.waitForResponse((r) => ['PATCH', 'POST', 'PUT'].includes(r.request().method()) && /^\/api\/v\d\/(profile|accounts\/update_credentials)/.test(new URL(r.url()).pathname));
    await this.창완료.click();
    const 받음 = await 응답;
    return { 상태: 받음.status(), ...((await 받음.json().catch(() => ({}))) as Record<string, unknown>) };
  }

  async 추천탭끄기(): Promise<void> {
    await this.추천탭보이기.click();
  }
}
