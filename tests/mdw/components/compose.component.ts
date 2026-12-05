import type { Locator, Page } from '@playwright/test';

export class 작성상자 {
  readonly 상자: Locator;
  readonly 입력칸: Locator;
  readonly 게시: Locator;
  readonly 공개범위: Locator;
  readonly 언어: Locator;
  readonly 미디어추가: Locator;
  readonly 설문추가: Locator;
  readonly 열람주의추가: Locator;
  readonly 에모지추가: Locator;
  readonly 남은글자수: Locator;
  readonly 열람주의칸: Locator;

  constructor(private readonly page: Page) {
    this.상자 = page.locator('.compose-form').first();
    this.입력칸 = this.상자.getByRole('textbox', { name: /무슨 생각/ });
    this.게시 = this.상자.getByRole('button', { name: /^(게시|답글|저장|수정)/ }).last();
    this.공개범위 = this.상자.locator('.compose-form__dropdowns button').first();
    this.언어 = this.상자.locator('.compose-form__dropdowns button').nth(1);
    this.미디어추가 = this.상자.getByRole('button', { name: /이미지, 영상, 오디오/ });
    this.설문추가 = this.상자.getByRole('button', { name: /설문/ });
    this.열람주의추가 = this.상자.getByRole('button', { name: /열람 주의/ });
    this.에모지추가 = this.상자.getByRole('button', { name: /에모지/ });
    this.남은글자수 = this.상자.locator('.character-counter');
    this.열람주의칸 = this.상자.locator('input.spoiler-input__input');
  }

  async 그려질때까지(): Promise<void> {
    await this.입력칸.waitFor();
  }

  async 쓰기(글: string): Promise<void> {
    await this.입력칸.fill(글);
  }

  async 게시하고글번호(): Promise<string> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses$/.test(new URL(r.url()).pathname));
    await this.게시.click();
    const 끝 = await 응답;
    if (!끝.ok()) throw new Error(`글 게시 응답이 ${String(끝.status())} 다`);
    return ((await 끝.json()) as { id: string }).id;
  }
}
