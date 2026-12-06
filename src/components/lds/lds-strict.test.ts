// 🔁 LDS 사본 — 원본 lumpen-admin/src/components/lds/(button.tsx 는 src/components/ui/button.tsx) · lds.css 1.19.0 · 어드민 main 70e58f9 · 2026-12-06 복사(M-047). 고친 것: 단추 import 경로 · CSS 경로(styles/lds/)뿐 — 모양은 원본에서 고친다.
// §13-9 원본 LDS(묶음 부품 parts-* 포함 · 곳곳 요청 3) 는 엄격한 타입 설정(noUncheckedIndexedAccess · exactOptionalPropertyTypes)에서도 컴파일된다 — 다른 앱 사본이 그 설정을 쓴다.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../..");

describe("LDS 엄격 타입 컴파일", () => {
  it("tsconfig.lds-strict.json — 오류 없음", () => {
    let out = "";
    try {
      execFileSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"), "-p", join(ROOT, "tsconfig.lds-strict.json"), "--noEmit"], { cwd: ROOT, encoding: "utf8" });
    } catch (e) {
      out = String((e as { stdout?: string }).stdout ?? e);
    }
    expect(out).toBe("");
  }, 180_000);
});
