import { Router } from "express";
import { prisma } from "./db";

export const authRouter = Router();

authRouter.get("/discord", (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID || "",
    redirect_uri: process.env.DISCORD_CALLBACK_URL || "",
    response_type: "code",
    scope: "identify guilds"
  });
  res.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
});

authRouter.get("/discord/callback", async (req, res) => {
  const code = String(req.query.code || "");
  if (!code) return res.status(400).send("Discord authorization code missing");
  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID || "",
        client_secret: process.env.DISCORD_CLIENT_SECRET || "",
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.DISCORD_CALLBACK_URL || ""
      })
    });
    if (!tokenResponse.ok) throw new Error("Discord token exchange failed");
    const token = await tokenResponse.json() as { access_token: string };
    const meResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    if (!meResponse.ok) throw new Error("Discord profile request failed");
    const me = await meResponse.json() as { id: string; username: string; avatar: string | null };
    const guildResponse = await fetch("https://discord.com/api/users/@me/guilds", {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    const guilds = guildResponse.ok ? await guildResponse.json() as Array<{id:string}> : [];
    const requiredGuild = process.env.DISCORD_GUILD_ID;
    if (requiredGuild && !guilds.some(g => g.id === requiredGuild)) {
      return res.status(403).send("يجب أن تكون عضواً في سيرفر Discord المعتمد.");
    }
    const user = await prisma.user.upsert({
      where: { discordId: me.id },
      update: { username: me.username, avatar: me.avatar },
      create: { discordId: me.id, username: me.username, avatar: me.avatar }
    });
    req.session.userId = user.id;
    res.redirect(process.env.CLIENT_URL || "http://localhost:5173");
  } catch (error) {
    console.error(error);
    res.status(502).send("تعذر تسجيل الدخول عبر Discord.");
  }
});

authRouter.get("/me", async (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = await prisma.user.findUnique({
    where: { id: req.session.userId },
    include: { trainee: true, instructor: true }
  });
  res.json({ user });
});

authRouter.post("/logout", (req, res) => {
  req.session.destroy(() => res.clearCookie("academy.sid").json({ ok: true }));
});
