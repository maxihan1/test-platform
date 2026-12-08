// fun QA 여러 캐릭터 세계 코드 예시 — 2026-12-08 CAT(Cats Go!) 시험에서 쓴 것이다. 고양이 · 고기 · 루미 오라 · 캣피 할인은 그 게임의 규칙이라 다른 게임에서는 그 게임 지도대로 쓴다 (funqa-author.md §2)
// 게임 세계 — 시뮬 플랫폼이 0.1초마다 부른다. 적 출현 · 걷기 · 설치물 공격 · 처치 · 재화 · 줍기 · 웨이브 · 놓기 판정 같은 게임 진행 규칙을 여기 쓴다
// 플랫폼은 시간을 흘리고 · 캐릭터가 할 일을 고르고(정책 · 순서 찾기) · 걷는 시간과 손 시간을 세고 · 판 기록과 견준다. 그 밖은 다 이 코드다
// 지킬 것: 가져오기(import · require) · 파일 · 네트워크 · Math.random · Date 를 못 쓴다. 같은 입력이면 늘 같은 결과여야 한다
// 받는 것: 모델글(시뮬 입력을 읽은 모델 JSON) · 시작글(판 중간에서 이어 흘릴 때의 상태 JSON 또는 빈 글). 돌려주는 것: 아래 함수들을 담은 객체
(function 세계(모델글, 시작글) {
  const m = JSON.parse(모델글);
  const 시 = 시작글 ? JSON.parse(시작글) : null;
  const 칸초 = 0.1;
  const 거리 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const 누적길이 = (길) => { const r = [0]; for (let i = 1; i < 길.length; i += 1) r.push(r[i - 1] + 거리(길[i - 1], 길[i])); return r; };
  const 길위자리 = (길, 누적, 진행) => {
    let i = 1;
    while (i < 누적.length - 1 && 누적[i] < 진행) i += 1;
    const a = 길[i - 1];
    const b = 길[i];
    const 구간 = 누적[i] - 누적[i - 1];
    const t = 구간 === 0 ? 0 : Math.min(1, (진행 - 누적[i - 1]) / 구간);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const 캐체력최대 = m.캐릭터.체력 === undefined ? Infinity : m.캐릭터.체력;
  const 적들 = [];
  // Cats Go — 불 꽃 탄(RedflowerProjectile)은 처음 속도 3 에서 빨라지며 적을 쫓아 날아간다. 맞는 때까지 다른 불 꽃은 같은 적을 또 노릴 수 있고, 그 적이 먼저 죽으면 탄은 헛된다(ask:겨울불꽃늦게맞힘)
  const 탄들 = [];
  // 처음 속도 3 · 가속 약 7(rule:불꽃탄비행 — 7칸 거리 · 멀어지는 유령(초당 3)을 약 1.4초에 맞힘) · 적이 멀어지는 빠르기 v 를 뺀다
  const 비행초 = (d, v) => { const b = 3 - v; return (-b + Math.sqrt(b * b + 2 * 7 * d)) / 7; };
  const 탑들 = [];
  // 줍기만 — 판에서 읽은 바닥 재화. 캐릭터가 둘레에 서 있어도 판에서 안 주워진 채 있던 것이라 줍기 행동으로만 줍는다
  const 떨어진 = [];
  // 시험 사본(2P~4P): 팀은 고양이 목록. 고기는 주운 고양이 지갑으로(m.재화함께면 한 지갑) · 시작 고기는 고양이마다
  const 팀 = m.팀 || [{ 종류: '', 공격: m.캐릭터.공격 }];
  const 함께 = m.재화함께 === true;
  const 지갑 = 팀.map(() => (시 ? 시.재화 : m.재화.시작));
  if (함께) 지갑[0] = 지갑.reduce((a, b) => a + b, 0);
  let k = 0;
  const 지 = (i) => (함께 ? 0 : i);
  const 캐자리들 = 팀.map(() => (시 ? 시.자리 : m.캐릭터.자리));
  const 캐쿨들 = 팀.map(() => 0);
  let 지킬것 = 시 ? 시.지킬것 : m.지킬것.체력;
  let 캐자리 = 시 ? 시.자리 : m.캐릭터.자리;
  let 캐체력 = 캐체력최대;
  let 쓰러짐 = 0;
  let 지금 = 0;
  let 번호 = 0;
  let 짐 = null;
  const 쿨 = {};
  const 남은개수 = {};
  for (const x of Object.values(m.아이템)) 남은개수[x.이름] = x.개수 === undefined ? Infinity : x.개수;
  const 결과웨이브 = [];
  const 셈 = m.웨이브.map(() => ({ 처치: 0, 새어나감: 0, 남은출현: 0, 새체력: 0 }));
  let 출현표 = [];
  let 웨이브i = -1;
  let 다음시작 = 시 ? 시.첫웨이브까지초 : m.웨이브[0].시작초 !== undefined ? m.웨이브[0].시작초 : m.웨이브[0].쉬는초;
  const 둘레반경 = m.설치물둘레 ? m.설치물둘레.반경 : 0.5;

  // 길 끝에 닿은 악마는 마지막 길 점 한 자리에 겹쳐 선다(2026-12-06 지켜보기 20261206184058038 — 유령 14마리가 (16.7,40.0) · (23.9,40.2) 에 그대로 섰다)
  const 자리 = (e) => 길위자리(e.길, e.누적, e.진행);
  const 남은 = (e) => e.누적[e.누적.length - 1] - e.진행;
  // 캐릭터가 죽인 적은 그 칸 끝 처치 단계까지 남아 있다 — 살아 있는 것만 센다
  const 산적 = () => 적들.filter((e) => e.체력 > 0);
  const 둘레적 = (p, r) => 산적().filter((e) => 거리(자리(e), p) <= r);
  const 맞기 = (e, 피해, 둔화, 기절) => {
    e.체력 -= 피해;
    if (둔화) { e.배율 = Math.min(e.배율 < 1 && e.둔화 > 0 ? e.배율 : 1, 둔화.배율); e.둔화 = Math.max(e.둔화, 둔화.초); }
    if (기절 !== undefined) e.기절 = Math.max(e.기절, 기절);
  };
  // 유지를 받는 탑 — 유지가 있고 지금 레벨이 유지없음이 아니다
  const 유지받나 = (t) => m.설치물종류[t.종류].유지 !== undefined && m.설치물종류[t.종류].레벨[t.레벨].유지없음 !== true;
  const 새탑 = (종류, 자) => { const 종 = m.설치물종류[종류]; 번호 += 1; return { 번호, 종류, 레벨: 0, 자리: 자, 자람: 종.자라는초, 쿨: 0, 유지: 종.유지 !== undefined ? 종.유지.체력 : Infinity }; };
  const 싼 = Math.min(Infinity, ...Object.values(m.적종류).map((e) => e.보상).filter((v) => v > 0));
  // 바닥 고기 한 덩이 값 — 보상은 1 짜리 덩이 여럿으로 떨어진다
  const 싼보상 = Number.isFinite(싼) ? 싼 / Math.max(1, Math.round(싼)) : 1;
  // 이어 흘리기 — 판에 놓인 설치물은 다 자란 것으로, 바닥 재화는 값을 못 읽어 가장 싼 보상으로 친다. 판에서 읽은 적(시.적)은 첫 웨이브가 시작할 때 세운다
  if (시) {
    for (const p of 시.떨어진) 떨어진.push({ 자리: p, 값: 싼보상, 줍기만: true });
    for (const s of 시.설치물) {
      const 종 = m.설치물종류[s.종류];
      if (종 === undefined) continue;
      const t = 새탑(종.이름, s.자리);
      t.레벨 = Math.min(종.레벨.length, Math.max(1, Math.round(s.레벨))) - 1;
      t.자람 = 0;
      t.유지 = 종.유지 === undefined ? Infinity : 종.유지.체력 * Math.min(1, Math.max(0, s.유지 === undefined ? 1 : s.유지));
      탑들.push(t);
    }
  }
  const 주워담기 = (곳, 다, 누구) => { for (let i = 떨어진.length - 1; i >= 0; i -= 1) if ((다 || 떨어진[i].줍기만 !== true) && 거리(떨어진[i].자리, 곳) <= m.재화.줍는거리) 지갑[지(누구)] += 떨어진.splice(i, 1)[0].값; };
  const 탑 = (n) => 탑들.find((t) => t.번호 === n);
  const 적 = (n) => 적들.find((e) => e.번호 === n);

  return {
    // 한 칸(0.1초) 흘린다 — 웨이브 시작 · 출현 · 적 걷기와 닿기 · 캐릭터 때리기 · 설치물 공격과 유지 · 처치와 보상 · 초당 재화 · 캐릭터 둘레 줍기. 캐릭터가 하는 일은 그 뒤에 플랫폼이 부른다
    흘리기(t, 캐x, 캐z) {
      지금 = t;
      캐자리 = [캐x, 캐z];
      if (팀.length === 1) 캐자리들[0] = 캐자리;
      if (웨이브i + 1 < m.웨이브.length && 지금 >= 다음시작) {
        웨이브i += 1;
        const w = m.웨이브[웨이브i];
        for (const o of w.출현) for (let n = 0; n < o.수; n += 1) 출현표.push({ 초: 지금 + o.처음초 + n * o.간격, 웨이브: 웨이브i, 종류: o.종류, 길: o.길 });
        셈[웨이브i].남은출현 = w.출현.reduce((a, o) => a + o.수, 0);
        // 이어 흘리기의 첫 웨이브 — 판에서 읽은 적은 그 길의 진행 거리에 바로 선다(체력은 가득)
        if (웨이브i === 0 && 시 && 시.적) for (const e of 시.적) {
          const 종 = m.적종류[e.종류];
          const 길 = m.길[e.길];
          if (종 === undefined || 길 === undefined) continue;
          const 누적 = 누적길이(길);
          const 끝 = 누적[누적.length - 1];
          // 길 끝에 선 적은 닿음 피해를 이미 줬다(판의 지킬것에 들었다) — 끝초당피해가 있으면 서서 깎고, 없으면 판에 남아 있을 수 없다
          if (e.진행 >= 끝 && 종.끝초당피해 === undefined) continue;
          번호 += 1;
          적들.push({ 번호, 종류: 종.이름, 체력: 종.체력, 길, 누적, 진행: Math.min(e.진행, 끝), 둔화: 0, 배율: 1, 기절: 0, 웨이브: 0, 쿨: 0, 닿음: e.진행 >= 끝, 때림: 지금 + 2 });
        }
        // 시작초를 적은 다음 웨이브는 앞 웨이브가 안 끝나도 그 시각에 나온다(시간으로 넘어가는 게임)
        다음시작 = m.웨이브[웨이브i + 1] && m.웨이브[웨이브i + 1].시작초 !== undefined ? m.웨이브[웨이브i + 1].시작초 : Infinity;
      }
      for (const s of 출현표.filter((x) => x.초 <= 지금)) {
        const 종 = m.적종류[s.종류];
        const 길 = m.길[s.길];
        번호 += 1;
        적들.push({ 번호, 종류: 종.이름, 체력: 종.체력, 길, 누적: 누적길이(길), 진행: 0, 둔화: 0, 배율: 1, 기절: 0, 웨이브: s.웨이브, 쿨: 0, 닿음: false });
        셈[s.웨이브].남은출현 -= 1;
      }
      출현표 = 출현표.filter((x) => x.초 > 지금);
      for (const e of 산적()) {
        // 기절한 적은 안 걷고 길 끝에서도 안 깎는다 · 길 끝에 선 적은 안 걷고 지킬것을 깎는다
        if (e.기절 > 0) e.기절 -= 칸초;
        // Cats Go — 세계수에 닿은 악마는 AttackTime(2초)마다 한 번 친다. 닿고 2초 뒤 첫 타라 그 안에 죽으면 안 깎는다(MonsterAI.TypeData.AttackTime 2 · behavior:세계수공격)
        else if (e.닿음) { if (지금 >= e.때림) { 지킬것 -= m.적종류[e.종류].끝초당피해 * 2; e.때림 += 2; } }
        else e.진행 += m.적종류[e.종류].속도 * (e.둔화 > 0 ? e.배율 : 1) * 칸초;
        if (e.둔화 > 0) e.둔화 -= 칸초;
        const 공 = m.적종류[e.종류].공격;
        if (공 !== undefined && 쓰러짐 <= 지금 && e.쿨 <= 지금 && 거리(자리(e), 캐자리) <= 공.사거리) {
          캐체력 -= 공.피해;
          e.쿨 = 지금 + 공.간격;
          if (캐체력 <= 0) { 쓰러짐 = 지금 + m.캐릭터.쓰러지면초; 캐체력 = 캐체력최대; }
        }
      }
      for (const e of 산적().filter((x) => !x.닿음 && 남은(x) <= 0)) {
        지킬것 -= m.적종류[e.종류].닿으면피해;
        셈[e.웨이브].새어나감 += 1;
        셈[e.웨이브].새체력 += Math.max(0, e.체력);
        // 끝초당피해가 있으면 사라지지 않고 서서 죽을 때까지 깎는다
        if (m.적종류[e.종류].끝초당피해 !== undefined) { e.닿음 = true; e.때림 = 지금 + 2; e.진행 = e.누적[e.누적.length - 1]; } else e.체력 = -Infinity;
      }
      for (let i = 탄들.length - 1; i >= 0; i -= 1) {
        const b = 탄들[i];
        if (b.때 > 지금) continue;
        탄들.splice(i, 1);
        const e = 적(b.번호);
        if (e === undefined || e.체력 <= 0) continue;
        for (const x of b.l.범위 > 0 ? 둘레적(자리(e), b.l.범위) : [e]) 맞기(x, b.l.공격력, b.l.둔화, b.l.기절);
      }
      // 설치물 — 자란 것이 사거리 안에서 길 끝에 가장 가까운 적부터 타깃수만큼
      for (const t of [...탑들]) {
        // 유지 — 체력이 시간에 따라 줄고 다하면 멈추거나 사라진다 · 유지없음 레벨로 키우면 다시 때린다
        const 유 = m.설치물종류[t.종류].유지;
        // Cats Go — 식물 체력은 웨이브가 도는 동안에만 준다(rule:식물체력줄어듦 · 쉬는 시간 6초 동안 5 그대로)
        const 웨이브도는중 = 웨이브i >= 0 && 결과웨이브.length <= 웨이브i;
        if (유 !== undefined && 유지받나(t) && t.유지 > 0 && 웨이브도는중) t.유지 = Math.max(0, t.유지 - 유.초당감소 * 칸초);
        if (유지받나(t) && t.유지 <= 0) {
          if (유.다하면 === '사라짐') 탑들.splice(탑들.indexOf(t), 1);
          continue;
        }
        if (t.자람 > 0) { t.자람 -= 칸초; continue; }
        if (t.쿨 > 지금) continue;
        const l = m.설치물종류[t.종류].레벨[t.레벨];
        const 날아감 = (e) => 탄들.reduce((a, b) => a + (b.번호 === e.번호 ? b.l.공격력 : 0), 0);
        const 대상들 = 둘레적(t.자리, l.사거리).filter((e) => e.체력 > 0 && 날아감(e) < e.체력).sort((a, b) => 남은(a) - 남은(b)).slice(0, l.타깃수);
        if (대상들.length === 0) continue;
        const 오라 = 팀.some((c, i) => c.종류 === '루미' && 거리(캐자리들[i], t.자리) <= 7);
        const 탄l = 오라 ? { ...l, 공격력: l.공격력 * 1.2 } : l;
        for (const e of 대상들) 탄들.push({ 번호: e.번호, 때: 지금 + 비행초(거리(t.자리, 자리(e)), e.닿음 || e.기절 > 0 ? 0 : m.적종류[e.종류].속도), l: 탄l });
        t.쿨 = 지금 + l.간격;
      }
      // 처치 · 보상 — 줍기 게임이면 그 자리에 떨어져 주워야 들어온다
      for (const e of 적들.filter((x) => x.체력 <= 0 && x.체력 !== -Infinity)) {
        셈[e.웨이브].처치 += 1;
        const 보상 = m.적종류[e.종류].보상;
        // Cats Go — 고기는 떨어지며 옆으로 튄다(MeatItem.HorizontalSpeed 1 · MoveDir 은 고기마다 다름) — 번호로 정한 방향으로 0.8 비켜 둔다
        // 고기는 1 짜리 덩이로 보상 수만큼 떨어진다(rule:고기줍는거리 — 한 덩이 1) · 덩이마다 다른 방향으로 0.6 튄다
        if (m.재화.줍기) { const p = 자리(e); const n = Math.max(1, Math.round(보상)); for (let k = 0; k < n; k += 1) { const 각 = e.번호 * 2.39996 + k * 2.1; 떨어진.push({ 자리: [p[0] + Math.cos(각) * 1.5, p[1] + Math.sin(각) * 1.5], 값: 보상 / n }); } }
        else 지갑[0] += 보상;
      }
      for (let i = 적들.length - 1; i >= 0; i -= 1) if (적들[i].체력 <= 0) 적들.splice(i, 1);
      지갑[0] += m.재화.초당 * 칸초;
      for (let i = 0; i < 팀.length; i += 1) 주워담기(캐자리들[i], false, i);
    },
    // 캐릭터가 할 일을 한 뒤 — 지킬것이 다하면 '짐', 마지막 웨이브가 닫히면 '이김', 아니면 null. 다 나왔고 그 웨이브 적이 없으면 웨이브를 닫는다
    끝내기(t) {
      지금 = t;
      if (지킬것 <= 0) {
        짐 = { 웨이브: m.웨이브[웨이브i] ? m.웨이브[웨이브i].이름 : '시작 전', 초: t, 새어나간체력: Math.round(셈[웨이브i] ? 셈[웨이브i].새체력 : 0), 쥔재화: Math.round(지갑.reduce((a, b) => a + b, 0)) };
        return '짐';
      }
      for (let j = 결과웨이브.length; j <= 웨이브i && 셈[j].남은출현 === 0 && !적들.some((e) => e.웨이브 === j); j += 1) {
        결과웨이브.push({ 이름: m.웨이브[j].이름, 처치: 셈[j].처치, 새어나감: 셈[j].새어나감, 끝지킬것: Math.round(지킬것 * 10) / 10, 끝재화: Math.round(지갑.reduce((a, b) => a + b, 0)), 끝초: t });
        const 다음 = m.웨이브[j + 1];
        if (다음 === undefined) return '이김';
        if (j === 웨이브i && 다음.시작초 === undefined) 다음시작 = t + 다음.쉬는초;
      }
      return null;
    },
    // 읽기 — 정책 조건 · 예상 값이 쓴다. 웨이브는 지금까지 시작한 웨이브 수 · 처치는 지금까지 처치한 수 · 쓰러짐까지는 캐릭터가 다시 움직이는 시각
    읽기() {
      return { 재화: 지갑[지(k)], 지킬것, 웨이브: 웨이브i + 1, 처치: 셈.reduce((a, s) => a + s.처치, 0), 캐체력비율: Number.isFinite(캐체력최대) ? 캐체력 / 캐체력최대 : 1, 쓰러짐까지: 쓰러짐 };
    },
    적들() { return 산적().map((e) => { const p = 자리(e); return { 번호: e.번호, x: p[0], z: p[1], 남은: 남은(e) }; }); },
    // 시험 사본: 그 적이 초 뒤에 있을 자리 — 지금 빠르기(둔화 · 기절 반영)로 길을 따라 간다. 길 끝에서는 선다
    앞자리(n, 초) {
      const e = 적(n);
      if (e === undefined) return null;
      const v = e.닿음 || e.기절 > 0 ? 0 : m.적종류[e.종류].속도 * (e.둔화 > 0 ? e.배율 : 1);
      return 길위자리(e.길, e.누적, Math.min(e.진행 + v * 초, e.누적[e.누적.length - 1]));
    },
    설치물들() { return 탑들.map((t) => ({ 번호: t.번호, 종류: t.종류, 레벨: t.레벨, x: t.자리[0], z: t.자리[1], 유지중: 유지받나(t), 유지: t.유지 })); },
    떨어진() { return 떨어진.map((d) => ({ x: d.자리[0], z: d.자리[1], 값: d.값 })); },
    놓을수있나(종류, x, z) { return !탑들.some((t) => 거리(t.자리, [x, z]) < 둘레반경); },
    // 언제 다시 쓸 수 있나(그 시각) — 못 쓰면 Infinity
    // 시험 사본: 지금 행동할 고양이 · 고양이들 자리
    캐릭터(i) { k = i; },
    자리들(목록글) { const 목록 = JSON.parse(목록글); for (let i = 0; i < 팀.length; i += 1) if (목록[i]) 캐자리들[i] = 목록[i]; },
    쿨(무엇, 대상) { return 무엇 === '공격' ? 캐쿨들[k] : 무엇 === '아이템' && 남은개수[대상] <= 0 ? Infinity : 쿨[대상] || 0; },
    // 행동 — 됐으면 true. 판에서됨은 재현(판에서 놓인 놓기) — 자리를 안 본다
    놓기(종류, x, z, 판에서됨) {
      const 종 = m.설치물종류[종류];
      if (종 === undefined || 지갑[지(k)] < 종.레벨[0].값) return false;
      if (!판에서됨 && 탑들.some((t) => 거리(t.자리, [x, z]) < 둘레반경)) return false;
      지갑[지(k)] -= 종.레벨[0].값;
      탑들.push(새탑(종.이름, [x, z]));
      return true;
    },
    키우기(n) {
      const t = 탑(n);
      const 값 = t === undefined || m.설치물종류[t.종류].레벨[t.레벨 + 1] === undefined ? undefined : m.설치물종류[t.종류].레벨[t.레벨 + 1].값;
      if (값 === undefined) return false;
      const 낼값 = 팀[k].종류 === '캣피' ? Math.max(1, Math.round(값 * 0.8)) : 값;
      if (지갑[지(k)] < 낼값) return false;
      지갑[지(k)] -= 낼값;
      t.레벨 += 1;
      return true;
    },
    먹이(n) {
      const t = 탑(n);
      const 먹 = t === undefined || m.설치물종류[t.종류].유지 === undefined ? undefined : m.설치물종류[t.종류].유지.먹이;
      if (t === undefined || 먹 === undefined || !유지받나(t) || 지갑[지(k)] < 먹.값) return false;
      // Cats Go — 판 손동작은 체력이 최대의 80%(HealFirstHPRate) 가 될 때까지 C 를 거듭 눌러 치료한다. 이미 80% 이상이면 누르지 않고 안 된 행동으로 돌아온다(rule:치료우선 · calc:치료 · play.helper 먹이)
      const 최대 = m.설치물종류[t.종류].유지.체력;
      if (t.유지 >= 최대 * 0.8) return false;
      while (t.유지 < 최대 * 0.8 && 지갑[지(k)] >= 먹.값) { 지갑[지(k)] -= 먹.값; t.유지 = Math.min(최대, t.유지 + 먹.양); }
      return true;
    },
    // 캐릭터가 바닥 재화 자리에 와서 줍는다 — 판에서 읽은 바닥 재화도 줍는다
    줍기(x, z) { 주워담기([x, z], true, k); return true; },
    // 재현의 줍기 — 판에서 주운 자리 둘레(줍는거리 세 배 · 적어도 3)의 가장 가까운 바닥 재화 하나, 없으면 판에서 주운 것이니 가장 싼 보상으로 친다
    재현줍기(x, z) {
      const 둘레 = Math.max(3, m.재화.줍는거리 * 3);
      const i = 떨어진.reduce((b, d, j) => (거리(d.자리, [x, z]) <= 둘레 && (b < 0 || 거리(d.자리, [x, z]) < 거리(떨어진[b].자리, [x, z])) ? j : b), -1);
      지갑[지(k)] += i >= 0 ? 떨어진.splice(i, 1)[0].값 : 싼보상;
    },
    공격(n, t, 캐x, 캐z) {
      const e = 적(n);
      const 공 = 팀[k].공격 || m.캐릭터.공격;
      // 시험 사본: 노린 적이 비켜 갔으면 사거리 안의 가장 가까운 산 적을 친다(Z 는 눈앞의 적을 친다)
      let 대상 = e !== undefined && e.체력 > 0 && 거리(자리(e), [캐x, 캐z]) <= 공.사거리 * (공.맞는배 ?? 1) ? e : 둘레적([캐x, 캐z], 공.사거리 * (공.맞는배 ?? 1)).sort((a, b) => 거리(자리(a), [캐x, 캐z]) - 거리(자리(b), [캐x, 캐z]))[0];
      if (대상 === undefined) return false;
      맞기(대상, 공.공격력);
      캐쿨들[k] = t + 공.간격;
      return true;
    },
    아이템(이름, n, 적x, 적z, t) {
      const 템 = m.아이템[이름];
      if ((쿨[이름] || 0) > t) return false;
      const e = 적(n);
      const 중심 = e !== undefined && e.체력 > 0 ? 자리(e) : [적x, 적z];
      for (const x of 둘레적(중심, Math.max(템.범위, 0.01))) 맞기(x, 템.피해, undefined, 템.기절);
      쿨[이름] = t + 템.쿨타임;
      남은개수[이름] -= 1;
      return true;
    },
    회복(이름, t) {
      const 수단 = m.회복[이름];
      if (지갑[지(k)] < 수단.값) return false;
      지갑[지(k)] -= 수단.값;
      쿨[이름] = t + 수단.쿨타임;
      if (수단.대상 === '캐릭터') 캐체력 = Math.min(캐체력최대, 캐체력 + 수단.양);
      else 지킬것 = Math.min(m.지킬것.체력, 지킬것 + 수단.양);
      return true;
    },
    결과() { return { 웨이브: 결과웨이브, 짐, 지금웨이브: m.웨이브[웨이브i] ? m.웨이브[웨이브i].이름 : '시작 전' }; },
  };
})
