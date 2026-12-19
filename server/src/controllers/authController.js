import { createUser, loginUser, listEngineers } from "../services/authService.js";

export function authController(session) {
  return {
    async register(req, res) {
      const user = await createUser(req.validated.body);
      session.issue(res, user.id);
      res.status(201).json({ success: true, data: user });
    },
    async login(req, res) {
      const user = await loginUser(req.validated.body);
      session.issue(res, user.id);
      res.json({ success: true, data: user });
    },
    logout(_req, res) {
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
