-- 빌드 실행 단계에 재검증(RECHECK)을 더한다 — 배포 신호가 결함 이슈의 딸린 케이스만 담아 건 실행 (docs/spec/공통/4-데이터모델.md "빌드로 시작한 실행" · 도메인/BTS §3.12 "새 기능 바퀴" 3)
-- 케이스 1~2건짜리라 다른 실행의 이전 실행 후보에서 뺀다(스모크와 같다 · 도메인/리포팅 §7 insights previous)

-- migrate:up

ALTER TABLE test_run DROP CONSTRAINT test_run_build_stage_check;
ALTER TABLE test_run ADD CONSTRAINT test_run_build_stage_check CHECK (build_stage IN ('SMOKE', 'FULL', 'RECHECK'));

-- migrate:down

UPDATE test_run SET build_stage = 'FULL' WHERE build_stage = 'RECHECK';
ALTER TABLE test_run DROP CONSTRAINT test_run_build_stage_check;
ALTER TABLE test_run ADD CONSTRAINT test_run_build_stage_check CHECK (build_stage IN ('SMOKE', 'FULL'));
