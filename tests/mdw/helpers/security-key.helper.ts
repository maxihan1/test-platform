import type { Page } from '@playwright/test';

export async function 가상보안키(page: Page): Promise<void> {
  const 연결 = await page.context().newCDPSession(page);
  await 연결.send('WebAuthn.enable');
  await 연결.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'usb', hasResidentKey: false, hasUserVerification: false, automaticPresenceSimulation: true },
  });
}
