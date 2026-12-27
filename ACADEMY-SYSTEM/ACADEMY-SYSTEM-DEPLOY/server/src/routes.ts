import { Router } from "express";
import { z } from "zod";
import { prisma } from "./db";
import { requireAuth, allowRoles } from "./middleware";
import { Role, Rank, TraineeStatus } from "@prisma/client";

export const api = Router();
api.use(requireAuth);

api.get("/dashboard", async (_req, res) => {
  const [total, active, rejected, graduated, trainers, exams, pendingPromotions, latest] = await Promise.all([
    prisma.trainee.count(),
    prisma.trainee.count({ where: { status: "IN_TRAINING" } }),
    prisma.trainee.count({ where: { status: "REJECTED" } }),
    prisma.trainee.count({ where: { status: "GRADUATED" } }),
    prisma.trainer.count({ where: { active: true } }),
    prisma.exam.count(),
    prisma.promotion.count({ where: { status: "PENDING" } }),
    prisma.trainee.findMany({ take: 6, orderBy: { createdAt: "desc" }, include: { user: true, trainer: { include: { user: true } } } })
  ]);
  res.json({ stats: { total, active, rejected, graduated, trainers, exams, pendingPromotions }, latest });
});

api.get("/trainees", async (req, res) => {
  const q = String(req.query.q || "");
  const rows = await prisma.trainee.findMany({
    where: q ? { OR: [{ cityName: { contains: q, mode: "insensitive" } }, { user: { username: { contains: q, mode: "insensitive" } } }, { serviceNumber: { contains: q } }] } : {},
    include: { user: true, trainer: { include: { user: true } } },
    orderBy: { createdAt: "desc" }
  });
  res.json(rows);
});

api.post("/trainees", allowRoles(Role.DIRECTOR, Role.SUPERVISOR, Role.INSTRUCTOR), async (req, res) => {
  const schema = z.object({ discordId: z.string().min(5), cityName: z.string().min(2), serviceNumber: z.string().optional(), notes: z.string().optional() });
  const data = schema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { discordId: data.discordId } });
  if (!user) return res.status(404).json({ error: "DISCORD_USER_NOT_FOUND", message: "يجب أن يسجل المستخدم الدخول مرة واحدة أولاً." });
  const trainee = await prisma.trainee.create({
    data: { cityName: data.cityName, serviceNumber: data.serviceNumber || null, notes: data.notes, userId: user.id },
    include: { user: true }
  });
  await prisma.auditLog.create({ data: { actorId: res.locals.user.id, action: "CREATE", entity: "Trainee", entityId: trainee.id, after: trainee as any } });
  res.status(201).json(trainee);
});

api.patch("/trainees/:id", allowRoles(Role.DIRECTOR, Role.SUPERVISOR, Role.INSTRUCTOR), async (req, res) => {
  const schema = z.object({
    cityName: z.string().min(2).optional(),
    serviceNumber: z.string().nullable().optional(),
    rank: z.nativeEnum(Rank).optional(),
    status: z.nativeEnum(TraineeStatus).optional(),
    notes: z.string().nullable().optional()
  });
  const data = schema.parse(req.body);
  const before = await prisma.trainee.findUnique({ where: { id: req.params.id } });
  if (!before) return res.status(404).json({ error: "NOT_FOUND" });
  const updated = await prisma.trainee.update({ where: { id: req.params.id }, data });
  await prisma.auditLog.create({ data: { actorId: res.locals.user.id, action: "UPDATE", entity: "Trainee", entityId: updated.id, before: before as any, after: updated as any } });
  res.json(updated);
});

api.get("/promotions", async (_req, res) => {
  res.json(await prisma.promotion.findMany({ include: { trainee: { include: { user: true } } }, orderBy: { createdAt: "desc" } }));
});
api.post("/promotions", allowRoles(Role.DIRECTOR, Role.SUPERVISOR, Role.INSTRUCTOR), async (req, res) => {
  const schema = z.object({ traineeId: z.string(), toRank: z.nativeEnum(Rank), reason: z.string().min(3) });
  const data = schema.parse(req.body);
  const trainee = await prisma.trainee.findUnique({ where: { id: data.traineeId } });
  if (!trainee) return res.status(404).json({ error: "TRAINEE_NOT_FOUND" });
  const promotion = await prisma.promotion.create({ data: { ...data, fromRank: trainee.rank, requestedBy: res.locals.user.id } });
  res.status(201).json(promotion);
});
api.post("/promotions/:id/decision", allowRoles(Role.DIRECTOR, Role.SUPERVISOR), async (req, res) => {
  const schema = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), note: z.string().optional() });
  const { decision, note } = schema.parse(req.body);
  const item = await prisma.promotion.findUnique({ where: { id: req.params.id } });
  if (!item || item.status !== "PENDING") return res.status(404).json({ error: "PENDING_REQUEST_NOT_FOUND" });
  const result = await prisma.$transaction(async tx => {
    const updated = await tx.promotion.update({ where: { id: item.id }, data: { status: decision, approvedBy: res.locals.user.id, decisionNote: note, decidedAt: new Date() } });
    if (decision === "APPROVED") await tx.trainee.update({ where: { id: item.traineeId }, data: { rank: item.toRank } });
    await tx.auditLog.create({ data: { actorId: res.locals.user.id, action: decision, entity: "Promotion", entityId: item.id, after: updated as any } });
    return updated;
  });
  res.json(result);
});

api.get("/audit", allowRoles(Role.DIRECTOR, Role.SUPERVISOR), async (_req, res) => {
  res.json(await prisma.auditLog.findMany({ include: { actor: true }, orderBy: { createdAt: "desc" }, take: 200 }));
});
api.get("/meta", (_req, res) => res.json({
  ranks: ["CADET","SOLO_CADET","OFFICER_I","OFFICER_II","OFFICER_III","SENIOR_OFFICER","SENIOR_LEAD_OFFICER","SERGEANT","FIRST_SERGEANT","STAFF_SERGEANT"],
  roles: ["DIRECTOR","SUPERVISOR","INSTRUCTOR","CADET"],
  statuses: ["NEW","IN_TRAINING","AWAITING_TEST","PASSED","REJECTED","GRADUATED"]
}));
