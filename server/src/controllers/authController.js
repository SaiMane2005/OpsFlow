import { createUser, invalidateSession, listEngineers, listPendingEngineers, loginUser, reviewEngineer } from "../services/authService.js";

export function authController(session) {
  return {
    async register(req, res) {
      const user = await createUser(req.validated.body);
      res.status(201).json({ success: true, data: user });
    },
    async login(req, res) {
      const user = await loginUser(req.validated.body);
      session.issue(res, user);
      res.json({ success: true, data: user });
    },
    async logout(req, res) {
      const token = session.identify(req);
      if (token) await invalidateSession(token);
      session.clear(res);
      res.json({ success: true, message: "Logged out" });
    },
    me(req, res) {
      res.json({ success: true, data: req.user });
    },
  };
}

export async function getUsers(_req, res) {
  res.json({ success: true, data: await listEngineers() });
}

export async function getPendingUsers(_req, res) {
  res.json({ success: true, data: await listPendingEngineers() });
}

export async function updateUserStatus(req, res) {
  const data = await reviewEngineer(req.validated.params.id, req.validated.body.status);
  res.json({ success: true, data });
}
