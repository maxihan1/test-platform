// 기획서 워드의 빈칸 의심 목록 · 빈칸 문장 알림 · 빌드 문구 후보 (도메인/작성-기획서 §3.6 "빈칸 문장")
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';

import { 빈칸목록두기, 빈칸목록읽기, 빈칸안내줄들, 빈칸알림줄들, 빈칸항목들, 빈칸후보들, 채운사람문장줄 } from './authoring-prd-blanks.js';

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const 런 = (...글: string[]) => `<w:p>${글.map((g) => `<w:r><w:t xml:space="preserve">${g}</w:t></w:r>`).join('')}</w:p>`;

async function 워드(문단: string[]): Promise<Uint8Array> {
  const z = new JSZip();
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml" /></Relationships>');
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document ${W}><w:body>${문단.join('')}<w:sectPr /></w:body></w:document>`);
  return z.generateAsync({ type: 'uint8array' });
}

const 폴더들: string[] = [];
const 새폴더 = () => {
  const 폴더 = mkdtempSync(join(tmpdir(), 'prd-blanks-'));
  폴더들.push(폴더);
  return 폴더;
};
afterEach(() => {
  for (const 폴더 of 폴더들.splice(0)) rmSync(폴더, { recursive: true, force: true });
});

describe('빈칸목록두기', () => {
  it('런으로 갈린 겹 공백과 따옴표 안 빈칸이 있는 문단만 목록 파일에 원본 그대로 남기고 자리 수를 돌려준다', async () => {
    const 폴더 = 새폴더();
    const 바이트 = await 워드([런('“보스 처치!', ' ', ' ', '획득” 알림이 뜬다'), 런('“CHEER” 버튼을 누른다'), 런('카드 위에 “ 님이 부스트했습니다” 줄이 보인다')]);
    expect(await 빈칸목록두기(바이트, { id: 7, name: 'BR 기획서.docx' }, 폴더, () => {})).toBe(2);
    expect(빈칸목록읽기(폴더)).toEqual([{ 이름: 'BR 기획서.docx', 문단: ['“보스 처치!  획득” 알림이 뜬다', '카드 위에 “ 님이 부스트했습니다” 줄이 보인다'] }]);
  });

  it('빈칸이 없으면 앞 목록을 지우고 0 이다. 워드가 아니면 알리고 0 이다', async () => {
    const 폴더 = 새폴더();
    const 알림: string[] = [];
    await 빈칸목록두기(await 워드([런('“ 획득”')]), { id: 7, name: 'a.docx' }, 폴더, (g) => 알림.push(g));
    expect(await 빈칸목록두기(await 워드([런('“CHEER”')]), { id: 7, name: 'a.docx' }, 폴더, (g) => 알림.push(g))).toBe(0);
    expect(빈칸목록읽기(폴더)).toEqual([]);
    expect(await 빈칸목록두기(new TextEncoder().encode('워드 아님'), { id: 8, name: 'b.docx' }, 폴더, (g) => 알림.push(g))).toBe(0);
    expect(알림).toEqual(['기획서 "b.docx" 의 빈칸 목록을 못 만들었다(작성은 간다): 워드 파일을 열지 못했다']);
  });
});

describe('빈칸항목들', () => {
  it('글자본이 겹 공백을 한 칸으로 접은 인용도 빈칸 자리를 옮긴 항목으로 찾는다', () => {
    const 문단 = ['“보스 처치!  획득” 알림이 뜬다'];
    const 항목 = (reqId: string, quote: string, text = quote) => ({ reqId, text, basis: [{ quote }] });
    expect(빈칸항목들([항목('BRA-REQ-001', '“보스 처치! 획득” 알림이 뜬다'), 항목('BRA-REQ-002', '“CHEER” 버튼을 누른다'), { 임시: 'BRA-NEW-001', text: '“보스 처치! 획득” 알림을 띄운다', basis: [] }], 문단)).toEqual(['BRA-REQ-001', 'BRA-NEW-001']);
  });
});

describe('빈칸후보들', () => {
  const 문구 = ['%1$s님이 부스트했습니다', '%1$s님이 좋아합니다', '골드 획득', '경험치 획득', '불러오는 중...'];

  it('빈칸 자리에만 글자가 더 있는 빌드 문구를 찾고, 문장 부호 차이는 안 본다', () => {
    expect(빈칸후보들('카드 위에 “ 님이 부스트했습니다” 줄', 문구)).toEqual(['%1$s님이 부스트했습니다']);
    expect(빈칸후보들('“  불러오는 중…”', [...문구, '목록을 불러오는 중...'])).toEqual(['목록을 불러오는 중...']);
  });

  it('네 글자보다 짧은 따옴표와 빈칸이 없는 따옴표는 찾지 않는다', () => {
    expect(빈칸후보들('“ 획득” 알림', 문구)).toEqual([]);
    expect(빈칸후보들('“님이 부스트했습니다”', 문구)).toEqual([]);
  });
});

describe('빈칸알림줄들 · 빈칸안내줄들', () => {
  const 목록 = [{ 이름: 'MDA 기획서.docx', 문단: ['카드 위에 “ 님이 부스트했습니다” 줄이 보인다', '알림 “”이 뜬다'] }];
  const 항목들 = [
    { reqId: 'MDA-REQ-165', text: '카드 위에 “ 님이 부스트했습니다” 줄이 보인다', basis: [{ quote: '카드 위에 “ 님이 부스트했습니다” 줄이 보인다' }], byPerson: true as const },
    { reqId: 'MDA-REQ-170', text: '알림이 뜬다', basis: [{ quote: '알림 “”이 뜬다' }] },
    { reqId: 'MDA-REQ-171', text: '“CHEER” 버튼', basis: [{ quote: '“CHEER” 버튼' }] },
  ];

  it('파일마다 자리 수와 번호를, 사람이 확정한 빈칸 문장과 빌드 문구 후보를 한 줄씩 싣는다', () => {
    expect(빈칸알림줄들(목록, 항목들, ['%1$s님이 부스트했습니다'])).toEqual([
      '⚠️ 기획서 빈칸 의심 2곳 "MDA 기획서.docx" — 그 문단을 근거로 단 요구사항 2: MDA-REQ-165 · MDA-REQ-170',
      '⚠️ 사람이 확정한 빈칸 문장(빈칸을 채운 기획서를 업로드하면 문서 문장으로 변경된다) 1 — MDA-REQ-165',
      '⚠️ 빈칸에 들어갈 빌드 문구 후보 1 — MDA-REQ-165 "%1$s님이 부스트했습니다"',
    ]);
    expect(빈칸알림줄들([], 항목들.slice(1), [])).toEqual([]);
  });

  it('자식에게는 빈칸 문장 번호만 막지 않는 안내 한 줄로 준다', () => {
    expect(빈칸안내줄들(목록, 항목들)).toEqual(['⚠️ 빈칸 문장 2건(막지 않는다) — 문장은 문서 그대로 두고 확정으로 적는다. 케이스는 빈칸 앞뒤 글자만 확인한다: MDA-REQ-165 · MDA-REQ-170']);
    expect(빈칸안내줄들([], 항목들)).toEqual([]);
  });
});

describe('채운사람문장줄', () => {
  const 항 = (reqId: string, text: string, byPerson = false) => ({ reqId, feature: '알림', text, basis: [], status: 'CONFIRMED' as const, ...(byPerson ? { byPerson: true as const } : {}) });

  it('업로드 앞에 사람 것이던 빈칸 문장이 저장된 버전에서 빈칸만 채운 문서 문장이 된 번호만 알린다', () => {
    expect(
      채운사람문장줄(
        [항('MDA-REQ-165', '카드 위에 “ 님이 부스트했습니다” 줄이 보인다', true), 항('MDA-REQ-166', '“ 1개 구매” 알림이 뜬다', true), 항('MDA-REQ-167', '“ 님이 좋아합니다” 가 보인다')],
        [항('MDA-REQ-165', '카드 위에 “앨리스 님이 부스트했습니다” 줄이 보인다'), 항('MDA-REQ-166', '“ 1개 구매” 알림이 뜬다', true), 항('MDA-REQ-167', '“앨리스 님이 좋아합니다” 가 보인다')],
      ),
    ).toEqual(['⚠️ 빈칸을 채운 문서 문장으로 변경한 사람 확정 문장 1 — MDA-REQ-165']);
  });
});
