// trace 가 없는 까닭 문장. 적재가 run_trace.reason 에 넣고 항목 상세 화면이 같은 문장으로 화면 글을 고른다 — 한쪽만 고치면 화면이 원문을 그대로 보인다
// 화면 묶음이 값을 읽는 파일이라 서버 전용 import(pg · fs)를 두지 않는다. 문장을 바꾸면 DB 에 이미 든 옛 문장은 화면에서 원문으로 나온다

export const trace없는까닭 = {
  앱: 'Android 앱 실행은 trace 가 없다',
  PC: 'Windows PC 게임 실행은 trace 가 없다',
  끊김: '러너가 실행을 끊어(제한 시간 · 멈춤) trace 가 남지 않았다',
  파일없음: '러너가 trace 파일을 남기지 않았다 — 다른 기계의 러너이거나 옮기다 실패했다',
} as const;
