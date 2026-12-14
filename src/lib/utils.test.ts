import { describe, expect, test } from "bun:test";
import { cn } from "./utils";

describe("cn", () => {
	test("keeps custom type-ramp sizes next to a text colour", () => {
		for (const size of ["micro", "heading", "lead", "field", "page"]) {
			expect(cn(`text-${size}`, "text-muted")).toBe(`text-${size} text-muted`);
		}
	});

	test("a later size still replaces an earlier one", () => {
		expect(cn("text-micro", "text-xs")).toBe("text-xs");
	});
});
