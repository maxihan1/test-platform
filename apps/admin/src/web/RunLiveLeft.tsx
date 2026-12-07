// 판정 알약 한 줄과 Blocked 덧글. 실행 중 화면(RunLiveView)과 끝난 진행 창(RunProgressModal)이 같이 쓴다

/** 판정 알약 하나 — 0 은 점선 회색이라 실패가 없을 때 빨간색이 안 보인다 (시안 A ④ · trialResult.css) */
export function 셈알약({ 종류, 이름, 수, 덧 }: { 종류: 'pass' | 'fail' | 'na'; 이름: string; 수: number; 덧?: string }) {
  return (
    <span className={수 === 0 ? 'pill zero' : `pill ${종류}`}>
      {이름} <b>{수}</b>
      {덧 === undefined ? null : ` ${덧}`}
    </span>
  );
}

/** Blocked 는 Not tested 의 사유다 — 0 이면 괄호를 안 적는다 (WORDS 「Not tested 3 (Blocked 2)」) */
export const 막힌덧 = ({ blocked = 0 }: { blocked?: number }): string | undefined => (blocked === 0 ? undefined : `(Blocked ${String(blocked)})`);
