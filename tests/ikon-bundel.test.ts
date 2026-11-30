// Ikon yang ditulis di file .ts (mis. menu) tidak ikut terpindai bundel ikon offline,
// jadi wajib terdaftar di nuxt.config.ts (icon.clientBundle.icons). Kalau tidak, ikonnya kosong.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";

const POLA_TERDAFTAR = /"lucide:([a-z0-9-]+)"/g;
const POLA_IKON = /i-lucide-([a-z0-9-]+)/g;

const fileTs = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
	const p = join(dir, e.name);
	return e.isDirectory() ? fileTs(p) : p.endsWith(".ts") ? [p] : [];
});

describe("bundel ikon offline", () => {
	test("semua ikon di file .ts terdaftar di nuxt.config.ts", () => {
		const terdaftar = new Set(Array.from(readFileSync("nuxt.config.ts", "utf8").matchAll(POLA_TERDAFTAR), (m) => m[1]));
		const hilang = fileTs("app").flatMap((f) =>
			Array.from(readFileSync(f, "utf8").matchAll(POLA_IKON), (m) => m[1]).filter((n) => !terdaftar.has(n)).map((n) => `${n} (${f})`));
		expect([...new Set(hilang)]).toEqual([]);
	});
});
