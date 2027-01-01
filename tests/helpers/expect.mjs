import test from 'node:test';
import assert from 'node:assert/strict';

test.describe = test.suite ?? ((name, fn) => test(name, fn));
test.skip = (condition, ...rest) => {
  if (typeof condition === 'boolean') return;
  return test(condition, { skip: true }, ...rest);
};

function makeMatchers(actual, negated = false) {
  const pass = (ok, message) => {
    if (negated ? ok : !ok) assert.fail(message);
  };
  return {
    get not() {
      return makeMatchers(actual, !negated);
    },
    toBe(expected) {
      if (negated) assert.notStrictEqual(actual, expected);
      else assert.strictEqual(actual, expected);
    },
    toEqual(expected) {
      if (negated) assert.notDeepStrictEqual(actual, expected);
      else assert.deepStrictEqual(actual, expected);
    },
    toBeDefined() {
      pass(actual !== undefined, `Expected value ${negated ? 'to be undefined' : 'to be defined'}`);
    },
    toBeNull() {
      pass(actual === null, `Expected ${String(actual)} ${negated ? 'not ' : ''}to be null`);
    },
    toBeGreaterThan(expected) {
      pass(actual > expected, `Expected ${actual} ${negated ? 'not ' : ''}to be > ${expected}`);
    },
    toBeGreaterThanOrEqual(expected) {
      pass(actual >= expected, `Expected ${actual} ${negated ? 'not ' : ''}to be >= ${expected}`);
    },
    toBeLessThan(expected) {
      pass(actual < expected, `Expected ${actual} ${negated ? 'not ' : ''}to be < ${expected}`);
    },
    toHaveLength(expected) {
      const len = actual?.length;
      pass(len === expected, `Expected length ${len} ${negated ? 'not ' : ''}to equal ${expected}`);
    },
    toContain(expected) {
      const ok = typeof actual === 'string'
        ? actual.includes(String(expected))
        : Array.isArray(actual)
          ? actual.includes(expected)
          : false;
      pass(ok, `Expected ${JSON.stringify(actual)} ${negated ? 'not ' : ''}to contain ${JSON.stringify(expected)}`);
    },
    toMatch(pattern) {
      const rx = pattern instanceof RegExp ? pattern : new RegExp(String(pattern));
      pass(rx.test(String(actual)), `Expected ${JSON.stringify(actual)} ${negated ? 'not ' : ''}to match ${rx}`);
    },
    toThrow(expected) {
      let threw = false;
      let err;
      try {
        actual();
      } catch (caught) {
        threw = true;
        err = caught;
      }
      pass(threw, `Expected function ${negated ? 'not ' : ''}to throw`);
      if (!negated && expected !== undefined && threw) {
        if (typeof expected === 'function') {
          assert.ok(err instanceof expected, `Expected ${err?.constructor?.name} to be instance of ${expected.name}`);
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          if (expected instanceof RegExp) assert.match(msg, expected);
          else assert.ok(msg.includes(String(expected)), `Expected "${msg}" to include "${expected}"`);
        }
      }
    },
  };
}

export function expect(actual) {
  return makeMatchers(actual, false);
}

export { test };
