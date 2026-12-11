import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { guardDomAgainstTranslation } from "@/lib/browser-guards";

// A stand-in for the DOM's Node with the same failure mode: both calls throw
// when the node they act on is not a child of `this`.
class FakeNode {
	parentNode: FakeNode | null = null;
	children: FakeNode[] = [];

	removeChild(child: FakeNode) {
		const index = this.children.indexOf(child);
		if (index === -1) throw new Error("NotFoundError: removeChild");
		this.children.splice(index, 1);
		child.parentNode = null;
		return child;
	}

	insertBefore(node: FakeNode, child: FakeNode | null) {
		const index = child ? this.children.indexOf(child) : this.children.length;
		if (index === -1) throw new Error("NotFoundError: insertBefore");
		this.children.splice(index, 0, node);
		node.parentNode = this;
		return node;
	}

	append(node: FakeNode) {
		return this.insertBefore(node, null);
	}
}

describe("guardDomAgainstTranslation", () => {
	const globals = globalThis as { Node?: unknown };
	let saved: unknown;

	beforeEach(() => {
		saved = globals.Node;
		globals.Node = FakeNode;
		guardDomAgainstTranslation();
	});

	afterEach(() => {
		globals.Node = saved;
	});

	it("still removes and inserts real children", () => {
		const parent = new FakeNode();
		const a = parent.append(new FakeNode());
		const b = parent.insertBefore(new FakeNode(), a);
		expect(parent.children).toEqual([b, a]);

		parent.removeChild(a);
		expect(parent.children).toEqual([b]);
	});

	it("skips a node that translation moved elsewhere instead of throwing", () => {
		const parent = new FakeNode();
		const translated = new FakeNode();
		const moved = new FakeNode();
		translated.append(moved);

		expect(parent.removeChild(moved)).toBe(moved);
		expect(translated.children).toEqual([moved]);

		const inserted = new FakeNode();
		expect(parent.insertBefore(inserted, moved)).toBe(inserted);
		expect(parent.children).toEqual([]);
	});
});
