import type { Page } from '@playwright/test';

async function 일회용코드(비밀: string, 칸이동: number): Promise<string> {
  const 글자표 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let 비트 = '';
  for (const 글자 of 비밀.replace(/\s|=/g, '').toUpperCase()) 비트 += 글자표.indexOf(글자).toString(2).padStart(5, '0');
  const 열쇠 = Uint8Array.from((비트.match(/.{8}/g) ?? []).map((조각) => parseInt(조각, 2)));
  const 시각 = new Uint8Array(8);
  new DataView(시각.buffer).setBigUint64(0, BigInt(Math.floor(Date.now() / 30000) + 칸이동));
  const 키 = await globalThis.crypto.subtle.importKey('raw', 열쇠, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const 값 = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', 키, 시각));
  const 자리 = (값[19] ?? 0) & 15;
  const 수 = new DataView(값.buffer).getUint32(자리) & 0x7fffffff;
  return String(수 % 1_000_000).padStart(6, '0');
}

async function 다음코드칸까지(): Promise<void> {
  const 지금칸 = Math.floor(Date.now() / 30_000);
  while (Math.floor((Date.now() - 1_500) / 30_000) <= 지금칸) await new Promise((끝) => setTimeout(끝, 250));
}

export async function 이단계인증켜기(사용자창: Page, 암호: string | undefined): Promise<void> {
  if (암호 === undefined) throw new Error('2단계 인증을 켤 계정 암호가 비었다');
  const 본문 = 사용자창.getByRole('main');
  const 확인칸 = 본문.getByRole('textbox', { name: '계속하려면 암호를 확인하세요' });
  const 코드칸 = 본문.getByRole('textbox', { name: '이중 인증 코드' });
  const 설정 = 본문.getByRole('link', { name: '설정', exact: true });
  await 사용자창.goto('/settings/otp_authentication');
  await 설정.or(확인칸).first().waitFor();
  if (await 확인칸.isVisible()) {
    await 확인칸.fill(암호);
    await 본문.getByRole('button', { name: '계속' }).click();
  }
  await 설정.click();
  await 코드칸.or(확인칸).first().waitFor();
  if (await 확인칸.isVisible()) {
    await 확인칸.fill(암호);
    await 본문.getByRole('button', { name: '계속' }).click();
  }
  const 켜짐 = 사용자창.getByText('2단계 인증이 활성화 되었습니다').first();
  const 거절 = 본문.getByText('코드가 올바르지 않습니다').first();
  for (let 번 = 1; 번 <= 3; 번 += 1) {
    if (번 === 3) await 다음코드칸까지();
    await 코드칸.waitFor();
    const 비밀 = /((?:[A-Z2-7]{4} ){5,}[A-Z2-7]{1,4})/.exec(await 본문.innerText())?.[1];
    if (비밀 === undefined) throw new Error('2단계 인증 화면에서 비밀 코드를 못 읽었다');
    await 코드칸.fill(await 일회용코드(비밀, 번 === 1 ? 0 : 1));
    await Promise.all([사용자창.waitForEvent('load'), 본문.getByRole('button', { name: '활성화' }).click()]);
    await 켜짐.or(거절).first().waitFor();
    if (await 켜짐.isVisible()) return;
  }
  throw new Error('2단계 인증 코드가 세 번 다 거절됐다. 서버와 이 컴퓨터의 시각을 본다');
}
