import test from "node:test";
import assert from "node:assert/strict";
const { parseCitations, citationMarkers } = await import("../src/lib/citations.ts");
const { answerFingerprint } = await import("../src/lib/spokenText.ts");
const names = (text) => parseCitations(text).citations;

test("a title on its own is kept, which is how every guide cites now", () => {
  assert.deepEqual(names('Keep accounts. [Source: "Advice to a Young Tradesman"]'), ["Advice to a Young Tradesman"]);
});
test("authors, titles containing by, inner quotes and lists", () => {
  assert.deepEqual(names('[Source: "Titan" by Ron Chernow]'), ["Titan by Ron Chernow"]);
  assert.deepEqual(names('[Source: "You Cannot Flee Yourself by Changing Country"]'), ["You Cannot Flee Yourself by Changing Country"]);
  assert.deepEqual(names('[Source: "The "Nerdy" Predecessors, 1955"]'), ['The "Nerdy" Predecessors, 1955']);
  assert.deepEqual(names('[Source: "One"; "Two"] and [Source: "One"]'), ["One", "Two"]);
});
test("saving an answer and reading it back loses nothing", () => {
  const all = ["Advice to a Young Tradesman", "Titan by Ron Chernow", 'The "Nerdy" Predecessors, 1955'];
  assert.deepEqual(names(`Answer.\n\n${citationMarkers(all)}`), all);
});
test("removing a marker leaves clean prose that still matches the voiced answer", () => {
  const answer = 'Will they stay when it is unpleasant [Source: "Speech"].\n\nWhat is the team for?';
  assert.equal(parseCitations(answer).body, "Will they stay when it is unpleasant.\n\nWhat is the team for?");
  assert.equal(answerFingerprint(parseCitations(answer).body), answerFingerprint(answer));
});
