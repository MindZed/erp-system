/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS script */
const assert = require("node:assert/strict");
const { test, after } = require("node:test");
const { randomUUID } = require("node:crypto");
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({
  module: "commonjs",
  moduleResolution: "node",
});
require("ts-node/register/transpile-only");
const { approve, access } = require("../src/lib/planner/store");
const { schema, validate } = require("../src/lib/planner/plan");
const db = require("../src/lib/prisma").default;
const { generate } = require("../src/lib/planner/gemini");
const { dailyBriefing } = require("../src/lib/planner/briefing");
const work = {
  name: "Research",
  description: "",
  start: "2026-12-01",
  end: "2026-12-02",
  owner: "P1",
};
const task = {
  ...work,
  milestone: "Design",
  hours: 4,
  allocation: 10,
  acceptance: "Approved brief",
  after: [],
  subtasks: [{ ...work, name: "Interview" }],
};
const plan = {
  name: "Demo",
  description: "",
  priority: "MEDIUM",
  budget: 20,
  agreedPrice: 11598,
  quoteDiscount: 12000,
  currency: "INR",
  start: "",
  end: "",
  managerId: "P1",
  team: ["P1"],
  clientId: "client",
  tasks: [
    task,
    { ...task, name: "Review", start: work.end, after: [1], subtasks: [] },
  ],
};
after(() => db.$disconnect());
test("dates, dependencies, owner, duplicate, budget", () => {
  assert.deepEqual(validate(schema.parse(plan)), []);
  assert.ok(validate({ ...plan, budget: null }).length);
  for (const patch of [
    { after: [2] },
    { owner: "P2" },
    { end: "2026-11-10" },
    { allocation: 21 },
  ])
    assert.ok(validate({ ...plan, tasks: [{ ...task, ...patch }] }).length);
  assert.ok(validate(plan, ["Review"]).length);
  assert.equal(schema.safeParse({ ...plan, tasks: [] }).success, false);
});
const local =
  process.env.DATABASE_URL === "postgresql://planner@127.0.0.1:54993/postgres";
test(
  "Gemini mock, scoped approval, retries, append, and rollback",
  { skip: !local },
  async () => {
    const manager = await db.user.create({ data: { role: "MANAGER" } });
    const other = await db.user.create({ data: { role: "MANAGER" } });
    const employee = await db.user.create({ data: { role: "EMPLOYEE" } });
    const client = await db.client.create({ data: { name: "Test" } });
    process.env.GEMINI_API_KEY = "mock";
    const original = global.fetch;
    let calls = 0;
    global.fetch = async (_, req) => {
      assert.ok(
        JSON.parse(req.body).generationConfig.responseJsonSchema.properties
          .tasks,
      );
      calls++;
      return Response.json({
        candidates: [
          {
            content: {
              parts: [{ text: calls === 1 ? "invalid" : JSON.stringify(plan) }],
            },
          },
        ],
      });
    };
    try {
      for (const brief of [
        "shop",
        "mobile",
        "site",
        "API",
        "CRM",
        "SEO",
        "testing",
        "backend",
        "design",
        "support",
      ])
        assert.equal((await generate(manager.id, { brief })).tasks.length, 2);
      assert.equal(calls, 11);
      global.fetch = async () => new Response("", { status: 429 });
      await assert.rejects(generate(manager.id, {}), /quota/);
    } finally {
      global.fetch = original;
    }
    const data = {
      ...JSON.parse(JSON.stringify(plan).replaceAll("P1", manager.id)),
      name: randomUUID(),
      clientId: client.id,
    };
    const draft = async (p, targetId = null) =>
      db.aIProjectDraft.create({
        data: { plan: p, userId: manager.id, targetId },
      });
    data.tasks[0].price = 15.25;
    data.tasks[1].price = 8;
    const d = await draft(data);
    await assert.rejects(access(db, employee.id, null));
    await assert.rejects(approve(db, other.id, d.id, 1));
    await assert.rejects(approve(db, manager.id, d.id, 3));
    const result = await approve(db, manager.id, d.id, 1);
    const id = result.projectId;
    const saved = await db.project.findUniqueOrThrow({where:{id}});
    assert.equal(saved.budgetAmount,11598);
    assert.equal(saved.quoteDiscount,12000);
    assert.equal(saved.executionBudget,20);
    assert.equal((await access(db,manager.id,id)).fixed.budget,0);
    assert.ok(validate({...plan,agreedPrice:19}).length);
    const quotes = await db.task.findMany({where:{projectId:id},orderBy:{price:"asc"},select:{price:true,plannedAmount:true}});
    assert.deepEqual(quotes, [{price:8,plannedAmount:10},{price:15.25,plannedAmount:10}]);
    const founder = await db.user.create({ data: { role: "ADMIN" } });
    const colleague = await db.user.create({ data: { role: "ADMIN" } });
    await assert.rejects(access(db, manager.id, null, "ADMIN"));
    await assert.rejects(access(db, employee.id, null, "MANAGER"));
    await assert.rejects(access(db, founder.id, id, "MANAGER"));
    assert.equal((await access(db, founder.id, id, "ADMIN")).role, "ADMIN");
    const own = await db.aIProjectDraft.create({
      data: {
        userId: founder.id,
        plan: {
          ...data,
          name: randomUUID(),
          managerId: founder.id,
          team: [founder.id, colleague.id],
          tasks: [
            {
              ...task,
              owner: founder.id,
              subtasks: [{ ...work, owner: colleague.id }],
            },
          ],
        },
      },
    });
    await assert.rejects(approve(db, founder.id, own.id, 1, "EMPLOYEE"));
    const created = await approve(db, founder.id, own.id, 1, "MANAGER");
    assert.equal(
      await db.taskMember.count({
        where: { task: { projectId: created.projectId } },
      }),
      2,
    );
    assert.equal(
      (await db.user.findUniqueOrThrow({ where: { id: founder.id } })).role,
      "ADMIN",
    );
    assert.equal(
      (
        await db.auditLog.findFirstOrThrow({
          where: { targetId: created.projectId },
        })
      ).userRole,
      "MANAGER",
    );
    assert.equal((await approve(db, manager.id, d.id, 1)).projectId, id);
    await assert.rejects(access(db, other.id, id));
    assert.equal(await db.task.count({ where: { projectId: id } }), 2);
    assert.equal(
      await db.taskDependency.count({ where: { task: { projectId: id } } }),
      1,
    );
    const duplicate = await draft(data);
    await assert.rejects(approve(db, manager.id, duplicate.id, 1));
    assert.equal(
      (await db.aIProjectDraft.findUnique({ where: { id: duplicate.id } }))
        .revision,
      1,
    );
    const addition = await draft(
      {
        ...data,
        team: [employee.id],
        tasks: [
          {
            ...task,
            owner: employee.id,
            allocation: 0,
            price: 25,
            name: "Deploy",
            subtasks: [],
          },
        ],
      },
      id,
    );
    const appended = await approve(db, manager.id, addition.id, 1);
    assert.equal((await db.task.findFirstOrThrow({where:{projectId:id,name:"Deploy"}})).price,25);
    assert.equal(appended.notifications.length, 1);
    assert.equal(await db.task.count({ where: { projectId: id } }), 3);
    const now = new Date("2026-12-02T04:00:00Z");
    const rows = await dailyBriefing(db, now);
    assert.ok(rows.some((n) => n.userId === employee.id));
    assert.equal((await dailyBriefing(db, now)).length, 0);
  },
);
