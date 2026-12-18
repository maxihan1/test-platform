// 실행 명령의 준비 요청 — 기다렸다 쥐고 풀기 · 실패는 4 와 연속 3번 안내 · 기한을 넘기면 3 · 옛 관리 서버는 준비 없이 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  실행전준비,
  실패수읽기,
  준비실패코드,
} from "./authoring-run3-prep-hold.js";

const 중계 = "http://127.0.0.1:9/비밀";
const env = { AUTHORING_PREP_URL: 중계 };
const 폴더 = () => mkdtempSync(join(tmpdir(), "prep-hold-"));

/** 답을 차례로 돌려주는 가짜 fetch — 부른 기록을 남긴다 */
function 가짜(답들: { status?: number; body: object }[]) {
  const 부름: { url: string; method: string; body: unknown }[] = [];
  const 부르기 = (async (url: string, init?: RequestInit) => {
    부름.push({
      url,
      method: init?.method ?? "GET",
      body:
        init?.body === undefined ? undefined : JSON.parse(String(init.body)),
    });
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    const 답 = 답들.shift() ?? { body: { state: "READY", hold: "h1" } };
    return new Response(JSON.stringify(답.body), { status: 답.status ?? 200 });
  }) as typeof fetch;
  return { 부름, 부르기 };
}

describe("실행 명령의 준비 요청", () => {
  it("중계 주소 · 서버 주소가 없으면 부르지 않고 바로 실행한다", async () => {
    const f = 가짜([]);
    expect(
      "풀기" in
        (await 실행전준비({}, 폴더(), "http://x", null, f.부르기, () => {})),
    ).toBe(true);
    expect(
      "풀기" in (await 실행전준비(env, 폴더(), null, null, f.부르기, () => {})),
    ).toBe(true);
    expect(f.부름).toEqual([]);
  });

  it("차례를 기다렸다 쥐고, 실행이 완료되면 풀기를 보낸다", async () => {
    const f = 가짜([
      { body: { state: "WAITING", hold: "h1" } },
      { body: { state: "READY", hold: "h1" } },
    ]);
    const 쥠 = await 실행전준비(
      env,
      폴더(),
      "http://mastodon.invalid",
      null,
      f.부르기,
      () => {},
    );
    expect("풀기" in 쥠).toBe(true);
    if ("풀기" in 쥠) await 쥠.풀기();
    expect(f.부름.map((b) => [b.method, b.body])).toEqual([
      ["POST", { baseUrl: "http://mastodon.invalid" }],
      ["POST", { hold: "h1" }],
      ["DELETE", undefined],
    ]);
    expect(f.부름[2]!.url).toBe(`${중계}/h1`);
  });

  it("준비 실패는 4 로 끝내고 케이스를 수정하지 말라고 한다. 3번 이어지면 결과 요약에 적고 완료하라고 하고, 준비가 되면 0 부터 다시 센다", async () => {
    const 자리 = 폴더();
    const 줄들: string[] = [];
    for (let i = 0; i < 3; i++) {
      const f = 가짜([
        { body: { state: "FAILED", note: "HTTP 500 · 시드 실패" } },
      ]);
      expect(
        await 실행전준비(env, 자리, "http://x", null, f.부르기, (글) =>
          줄들.push(글),
        ),
      ).toEqual({ 코드: 준비실패코드 });
    }
    expect(줄들[0]).toBe("준비 실패 — HTTP 500 · 시드 실패");
    expect(줄들[1]).toContain("케이스를 수정하지 않는다");
    expect(줄들[5]).toContain('결과 요약에 "준비 실패로 실행 못 함"');
    expect(줄들[5]).toContain('held("보류 — 실행 못 함(테스트 데이터 준비 실패)")');
    expect(실패수읽기(자리)).toBe(3);
    const 쥠 = await 실행전준비(
      env,
      자리,
      "http://x",
      null,
      가짜([]).부르기,
      () => {},
    );
    if ("풀기" in 쥠) await 쥠.풀기();
    expect(실패수읽기(자리)).toBe(0);
  });

  it("같은 묶음의 실패는 붙은 명령이 여럿이어도 한 번으로 센다", async () => {
    const 자리 = 폴더();
    for (const 묶음 of ["b1", "b1", "b1", "b2"])
      await 실행전준비(
        env,
        자리,
        "http://x",
        null,
        가짜([{ body: { state: "FAILED", note: "500", bundle: 묶음 } }]).부르기,
        () => {},
      );
    expect(실패수읽기(자리)).toBe(2);
  });

  it("줄에 선 뒤 관리 서버 오류 · 연결 끊김으로 나가면 그 hold 를 푼다", async () => {
    const 오류 = 가짜([
      { body: { state: "WAITING", hold: "h3" } },
      { status: 502, body: { error: "RELAY" } },
    ]);
    expect(
      await 실행전준비(env, 폴더(), "http://x", null, 오류.부르기, () => {}),
    ).toEqual({ 코드: 준비실패코드 });
    expect(오류.부름.map((b) => [b.method, b.url])).toEqual([
      ["POST", 중계],
      ["POST", 중계],
      ["DELETE", `${중계}/h3`],
    ]);

    let 번 = 0;
    const 부름: string[] = [];
    const 끊김 = (async (url: string, init?: RequestInit) => {
      부름.push(`${init?.method ?? "GET"} ${url}`);
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      if (++번 === 1)
        return new Response(JSON.stringify({ state: "WAITING", hold: "h4" }));
      throw new Error("socket hang up");
    }) as typeof fetch;
    expect(
      await 실행전준비(env, 폴더(), "http://x", null, 끊김, () => {}),
    ).toEqual({ 코드: 준비실패코드 });
    expect(부름.at(-1)).toBe(`DELETE ${중계}/h4`);
  });

  it("기한 안에 차례를 못 받으면 줄을 빼고 3 이다", async () => {
    const f = 가짜([{ body: { state: "WAITING", hold: "h9" } }]);
    expect(
      await 실행전준비(env, 폴더(), "http://x", -1, f.부르기, () => {}),
    ).toEqual({ 코드: 3 });
    expect(f.부름.map((b) => b.method)).toEqual(["POST", "DELETE"]);
  });

  it("준비 주소가 없는 줄이거나 옛 관리 서버(통로 없음)면 준비 없이 실행한다. 잃어버린 hold 는 실패다", async () => {
    expect(
      "풀기" in
        (await 실행전준비(
          env,
          폴더(),
          "http://x",
          null,
          가짜([{ body: { state: "NONE" } }]).부르기,
          () => {},
        )),
    ).toBe(true);
    expect(
      "풀기" in
        (await 실행전준비(
          env,
          폴더(),
          "http://x",
          null,
          가짜([
            {
              status: 404,
              body: {
                message: "Route POST:/api/authoring/requests/1/prep not found",
                error: "Not Found",
                statusCode: 404,
              },
            },
          ]).부르기,
          () => {},
        )),
    ).toBe(true);
    const 잃음 = 가짜([
      { body: { state: "WAITING", hold: "h2" } },
      { status: 404, body: { error: "NO_HOLD" } },
    ]);
    expect(
      await 실행전준비(env, 폴더(), "http://x", null, 잃음.부르기, () => {}),
    ).toEqual({ 코드: 준비실패코드 });
  });
});
