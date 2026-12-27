import { Request, Response, NextFunction } from "express";
import { prisma } from "./db";
import { Role } from "@prisma/client";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ error: "UNAUTHORIZED" });
  const user = await prisma.user.findUnique({ where: { id: req.session.userId } });
  if (!user) return res.status(401).json({ error: "UNAUTHORIZED" });
  res.locals.user = user;
  next();
}
export function allowRoles(...roles: Role[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(res.locals.user.role)) return res.status(403).json({ error: "FORBIDDEN" });
    next();
  };
}
