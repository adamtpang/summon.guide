// Limits behind the one free answer, against a throwaway local Postgres that
// has the migrations applied. Refuses any database that is not on this machine.
//   DATABASE_URL=postgresql://...@localhost:PORT/db npm run test:free-answer
import test from "node:test";
import assert from "node:assert/strict";

const host = new URL(process.env.DATABASE_URL || "postgresql://none/none").hostname;
if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("Point DATABASE_URL at a local throwaway database.");
process.env.AUTH_SECRET = "test-secret";
process.env.FREE_ANSWERS_PER_DAY = "5";

const free = await import("../src/lib/freeAnswer.ts");
const { answerFingerprint, spokenText, trimToSentence } = await import("../src/lib/spokenText.ts");
const { prisma } = await import("../src/lib/prisma.ts");
const from = (ip) => new Headers({ "x-real-ip": ip });
const reset = () => prisma.freeAnswerUsage.deleteMany();
const stream = (...events) => new Response(new ReadableStream({
  start(c) { for (const e of events) c.enqueue(new TextEncoder().encode(`data: ${typeof e === "string" ? e : JSON.stringify(e)}\n\n`)); c.close(); },
}), { headers: { "Content-Type": "text/event-stream" } });
const ANSWER = 'Begin with one. Finish it. [Source: "Autobiography, Part One"]\n[FOLLOWUP: a | b | c]';
const CLEAN = "Begin with one. Finish it.";
const answered = async (ip, slug = "franklin") => {
  const claim = await free.claimFreeAnswer(from(ip), undefined);
  const res = free.recordFreeAnswer(stream({ meta: {} }, { text: ANSWER.slice(0, 20) }, { text: ANSWER.slice(20) }, "[DONE]"), claim, slug);
  return { claim, res, body: await res.text() };
};

test("one answer per visitor, and a forged cookie is a new visitor", async () => {
  await reset();
  const first = await free.claimFreeAnswer(from("1.1.1.1"), undefined);
  assert.ok(first);
  assert.equal(await free.claimFreeAnswer(from("9.9.9.9"), first.cookie), null);
  assert.equal(free.readVisitor(first.cookie), first.cookie.split(".")[0]);
  assert.equal(free.readVisitor(`${first.cookie}x`), null);
  assert.equal(free.readVisitor("made.up"), null);
});

test("clearing cookies stops at three per network", async () => {
  await reset();
  const got = [];
  for (let i = 0; i < 5; i++) got.push(Boolean(await free.claimFreeAnswer(from("2.2.2.2"), undefined)));
  assert.deepEqual(got, [true, true, true, false, false]);
});

test("the daily cap holds when many strangers arrive at once", async () => {
  await reset();
  const got = await Promise.all(Array.from({ length: 20 }, (_, i) => free.claimFreeAnswer(from(`3.3.3.${i}`), undefined)));
  assert.equal(got.filter(Boolean).length, 5);
});

test("one visitor sending many requests at once gets one", async () => {
  await reset();
  const { cookie } = await free.claimFreeAnswer(from("4.4.4.4"), undefined);
  await prisma.freeAnswerUsage.deleteMany({ where: { key: { startsWith: "visitor:" } } });
  const got = await Promise.all(Array.from({ length: 8 }, (_, i) => free.claimFreeAnswer(from(`4.4.5.${i}`), cookie)));
  assert.equal(got.filter(Boolean).length, 1);
});

test("the stream is unchanged, sets a private cookie, and unlocks one voicing of that answer only", async () => {
  await reset();
  const { claim, res, body } = await answered("5.5.5.5");
  assert.ok(body.includes("[DONE]") && body.includes("Begin with one"));
  assert.match(res.headers.get("set-cookie"), /HttpOnly/);
  assert.equal(await free.claimFreeVoice(undefined, "franklin", CLEAN), null);
  assert.equal(await free.claimFreeVoice(claim.cookie, "franklin", "Read my own advert aloud."), null);
  assert.equal(await free.claimFreeVoice(claim.cookie, "elon", CLEAN), null);
  const all = await Promise.all([1, 2, 3].map(() => free.claimFreeVoice(claim.cookie, "franklin", CLEAN)));
  assert.equal(all.filter(Boolean).length, 1);
  await free.releaseFreeVoice(all.find(Boolean));
  assert.ok(await free.claimFreeVoice(claim.cookie, "franklin", CLEAN), "a failed voice can be retried");
});

test("a failed answer gives the visitor their turn back but still counts for the day", async () => {
  await reset();
  const claim = await free.claimFreeAnswer(from("6.6.6.6"), undefined);
  await free.recordFreeAnswer(stream({ error: "down" }, "[DONE]"), claim, "franklin").text();
  assert.ok(await free.claimFreeAnswer(from("6.6.6.6"), claim.cookie));
  const day = await prisma.freeAnswerUsage.findFirst({ where: { key: { startsWith: "day:" } } });
  assert.equal(day.count, 2);
});

test("no address is stored", async () => {
  await reset();
  await free.claimFreeAnswer(from("7.7.7.7"), undefined);
  assert.ok(!JSON.stringify(await prisma.freeAnswerUsage.findMany()).includes("7.7.7.7"));
});

test("cap settings, networks and text", () => {
  assert.equal(free.dailyFreeCap(""), 50);
  assert.equal(free.dailyFreeCap("0"), 0);
  assert.equal(free.dailyFreeCap("99999"), 200);
  assert.equal(free.dailyFreeCap("lots"), 50);
  assert.equal(free.networkOf(from("2001:db8:1:2::5")), free.networkOf(from("2001:db8:1:2:aaaa::9")));
  assert.notEqual(free.networkOf(from("2001:db8:1:2::5")), free.networkOf(from("2001:db8:1:3::5")));
  assert.equal(spokenText(ANSWER), CLEAN);
  assert.equal(answerFingerprint("**Begin** with one.\n\nFinish it."), answerFingerprint(ANSWER));
  assert.equal(trimToSentence("One two. Three four. Five six seven", 25), "One two. Three four.");
});

test("if the counter is unreachable, nobody gets a free answer", async () => {
  await prisma.$executeRawUnsafe('ALTER TABLE "FreeAnswerUsage" RENAME TO "FreeAnswerUsageGone"');
  try { assert.equal(await free.claimFreeAnswer(from("8.8.8.8"), undefined), null); }
  finally { await prisma.$executeRawUnsafe('ALTER TABLE "FreeAnswerUsageGone" RENAME TO "FreeAnswerUsage"'); }
  await reset();
  await prisma.$disconnect();
});
