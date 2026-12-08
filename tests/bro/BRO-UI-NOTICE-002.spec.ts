import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-NOTICE-002',
  name: '공지 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '[QA] 제목 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-UI-NOTICE-002 버튼 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  let 번호 = 0;
  await test.step('[QA] 제목 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: '버튼 반응 확인용' });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    await verify('[QA] 제목 공지가 공지 표에 1건 표시된다', await 화면.줄(제목).count(), 1, { blocker: true });
  });
  await test.step('[새 공지] 버튼 선택', async () => {
    await 화면.새공지열기();
    const 제목칸 = await verify('[새 공지] 창에 제목 칸이 노출된다', await 화면.제목칸.isVisible(), true);
    const 내용칸 = await verify('[새 공지] 창에 내용 칸이 노출된다', await 화면.내용칸.isVisible(), true);
    const 시작칸 = await verify('[새 공지] 창에 보이기 시작 칸이 노출된다', await 화면.시작칸.isVisible(), true);
    const 끝칸 = await verify('[새 공지] 창에 보이기 끝 칸이 노출된다', await 화면.끝칸.isVisible(), true);
    const 켜기 = await verify('[새 공지] 창의 [켜기]가 체크된 채 표시된다', await 화면.켜기체크.isChecked(), true);
    const 닫기 = await verify('[새 공지] 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    const 저장 = await verify('[새 공지] 창에 [저장] 버튼이 노출된다', await 화면.창.버튼('저장').isVisible(), true);
    await verify('[새 공지] 창이 제목 · 내용 · 보이기 시작 · 보이기 끝 칸, 체크된 [켜기], [닫기] · [저장] 버튼과 함께 노출된다', 제목칸 && 내용칸 && 시작칸 && 끝칸 && 켜기 && 닫기 && 저장, true);
    await 화면.창.버튼('닫기').click();
    await 화면.창닫힘();
  });
  await test.step('그 공지 [고치기] 버튼 선택', async () => {
    await 화면.고치기열기(제목);
    await verify('"공지 #<번호> 고치기" 창이 노출된다', (await 화면.창.제목.innerText()).trim(), `공지 #${String(번호)} 고치기`);
    await 화면.창.버튼('닫기').click();
    await 화면.창닫힘();
  });
  await test.step('그 공지 [지우기] 버튼 선택', async () => {
    await 화면.지우기열기(제목);
    await 화면.창.제목이('확인').waitFor();
    const 문구 = await verify('확인 창에 [QA] 공지 제목을 담은 지우기 확인 문구가 노출된다', (await 화면.창.본문.innerText()).trim(), `「${제목}」 공지를 지울까요?`);
    const 지우기 = await verify('확인 창에 [지우기] 버튼이 노출된다', await 화면.창.버튼('지우기').isVisible(), true);
    const 닫기 = await verify('확인 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    await verify('제목을 담은 지우기 확인 창이 [지우기] · [닫기] 버튼과 함께 노출된다', 문구 && 지우기 && 닫기, true);
    await 화면.창.버튼('닫기').click();
    await 화면.창닫힘();
  });
});
