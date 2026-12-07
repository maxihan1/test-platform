import type { Page } from '@playwright/test';

import { 가입요청, 이메일확인처리, type 새계정 } from './account.helper.js';
import { 다른계정새창 } from './account-window.helper.js';
import { 화면바뀔때까지 } from './wait.helper.js';

export type 관리조치 = 'disable' | 'suspend' | 'silence' | 'none' | 'unsuspend' | 'unsilence';

async function 요청표(창: Page, 주소: string): Promise<string> {
  const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(await (await 창.request.get(주소)).text())?.[1];
  if (!표) throw new Error(`${주소} 에서 요청 표를 못 찾았다`);
  return 표;
}

async function 관리계정번호(창: Page, 사용자명: string): Promise<string> {
  const 목록 = await (await 창.request.get(`/admin/accounts?username=${encodeURIComponent(사용자명)}&origin=local`)).text();
  const 번호 = new RegExp(`href="/admin/accounts/(\\d+)"[^>]*>[\\s\\S]{0,600}?${사용자명}`).exec(목록)?.[1];
  if (!번호) throw new Error(`관리자 계정 목록에서 ${사용자명} 을 못 찾았다`);
  return 번호;
}

export async function 관리자계정조치(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 사용자명: string, 조치: 관리조치): Promise<void> {
  const 창 = await 다른계정새창(page, 관리자아이디, 관리자암호);
  try {
    const 번호 = await 관리계정번호(창, 사용자명);
    if (조치 === 'unsuspend' || 조치 === 'unsilence') {
      const 표 = await 요청표(창, `/admin/accounts/${번호}`);
      const 응답 = await 창.request.post(`/admin/accounts/${번호}/${조치}`, { form: { _method: 'post', authenticity_token: 표 }, maxRedirects: 0 });
      if (응답.status() >= 400) throw new Error(`${사용자명} ${조치} 가 ${String(응답.status())} 로 끝났다`);
      return;
    }
    const 표 = await 요청표(창, `/admin/accounts/${번호}/action/new?type=${조치}`);
    const 응답 = await 창.request.post(`/admin/accounts/${번호}/action`, {
      form: { authenticity_token: 표, 'admin_account_action[type]': 조치, 'admin_account_action[send_email_notification]': '0', 'admin_account_action[text]': '' },
      maxRedirects: 0,
    });
    if (응답.status() >= 400) throw new Error(`${사용자명} ${조치} 조치가 ${String(응답.status())} 로 끝났다`);
  } finally {
    await 창.context().close();
  }
}

export async function 관리자계정되돌리기(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 사용자명: string): Promise<void> {
  const 창 = await 다른계정새창(page, 관리자아이디, 관리자암호);
  try {
    const 번호 = await 관리계정번호(창, 사용자명);
    const 상세 = await (await 창.request.get(`/admin/accounts/${번호}`)).text();
    const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(상세)?.[1];
    if (!표) throw new Error('관리자 계정 화면에서 요청 표를 못 찾았다');
    for (const 길 of ['enable', 'unsuspend']) {
      if (!상세.includes(`/admin/accounts/${번호}/${길}"`)) continue;
      const 응답 = await 창.request.post(`/admin/accounts/${번호}/${길}`, { form: { _method: 'post', authenticity_token: 표 }, maxRedirects: 0 });
      if (응답.status() >= 400) throw new Error(`${사용자명} ${길} 이 ${String(응답.status())} 로 끝났다`);
    }
  } finally {
    await 창.context().close();
  }
}

export async function 이메일도메인차단(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 도메인: string): Promise<void> {
  const 창 = await 다른계정새창(page, 관리자아이디, 관리자암호);
  try {
    const 표 = await 요청표(창, '/admin/email_domain_blocks/new');
    const 응답 = await 창.request.post('/admin/email_domain_blocks', {
      form: { authenticity_token: 표, 'email_domain_block[domain]': 도메인, 'email_domain_block[allow_with_approval]': '0', save: '' },
      maxRedirects: 0,
    });
    if (응답.status() >= 400) throw new Error(`이메일 도메인 ${도메인} 차단이 ${String(응답.status())} 로 끝났다`);
  } finally {
    await 창.context().close();
  }
}

export async function 이메일도메인차단풀기(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 도메인: string): Promise<void> {
  const 창 = await 다른계정새창(page, 관리자아이디, 관리자암호);
  try {
    const 목록 = await (await 창.request.get('/admin/email_domain_blocks')).text();
    const 자리 = 목록.indexOf(도메인);
    if (자리 < 0) return;
    const 번호들 = [...목록.slice(Math.max(0, 자리 - 1500), 자리).matchAll(/email_domain_block_ids\]\[\]" id="form_email_domain_block_batch_email_domain_block_ids_(\d+)"/g)];
    const 번호 = 번호들.at(-1)?.[1];
    if (!번호) throw new Error(`이메일 도메인 차단 목록에서 ${도메인} 번호를 못 찾았다`);
    const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(목록)?.[1];
    if (!표) throw new Error('이메일 도메인 차단 화면에서 요청 표를 못 찾았다');
    const 응답 = await 창.request.post('/admin/email_domain_blocks/batch', {
      form: { authenticity_token: 표, 'form_email_domain_block_batch[email_domain_block_ids][]': 번호, delete: '' },
      maxRedirects: 0,
    });
    if (응답.status() >= 400) throw new Error(`이메일 도메인 ${도메인} 차단 풀기가 ${String(응답.status())} 로 끝났다`);
  } finally {
    await 창.context().close();
  }
}

export async function 관리자이단계인증끄기(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 사용자명: string): Promise<void> {
  const 창 = await 다른계정새창(page, 관리자아이디, 관리자암호);
  try {
    const 번호 = await 관리계정번호(창, 사용자명);
    await 창.goto(`/admin/accounts/${번호}`);
    const 끄기 = 창.getByRole('link', { name: '2단계 인증을 비활성화' }).or(창.getByRole('button', { name: '2단계 인증을 비활성화' })).first();
    await 창.getByRole('main').waitFor();
    if (!(await 끄기.isVisible())) return;
    창.once('dialog', (확인) => void 확인.accept());
    await 화면바뀔때까지(창, async () => {
      await 끄기.click();
    });
  } finally {
    await 창.context().close();
  }
}

export async function 신규계정만들기(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined): Promise<새계정> {
  const 계정 = await 가입요청(page);
  await 이메일확인처리(page, 관리자아이디, 관리자암호, 계정.사용자명);
  return 계정;
}

export async function 해시태그사용바꾸기(관리창: Page, 태그: string, 사용: boolean): Promise<void> {
  const 태그정보 = await 관리창.request.get(`/api/v1/tags/${encodeURIComponent(태그)}`);
  if (!태그정보.ok()) throw new Error(`#${태그} 해시태그를 못 찾았다: ${String(태그정보.status())}`);
  const 번호 = ((await 태그정보.json()) as { id: string }).id;
  const 화면 = await (await 관리창.request.get(`/admin/tags/${번호}`)).text();
  const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(화면)?.[1];
  if (!표) throw new Error(`#${태그} 관리 화면에서 요청 표를 못 찾았다`);
  const 켜짐 = (칸: string): string => ([...화면.matchAll(/<input[^>]*>/g)].some((m) => m[0].includes(`name="tag[${칸}]"`) && m[0].includes('type="checkbox"') && m[0].includes('checked')) ? '1' : '0');
  const 응답 = await 관리창.request.post(`/admin/tags/${번호}`, {
    form: { _method: 'patch', authenticity_token: 표, 'tag[display_name]': 태그, 'tag[usable]': 사용 ? '1' : '0', 'tag[trendable]': 켜짐('trendable'), 'tag[listable]': 켜짐('listable') },
    maxRedirects: 0,
  });
  if (응답.status() >= 400) throw new Error(`#${태그} 사용 설정이 ${String(응답.status())} 로 끝났다`);
}
