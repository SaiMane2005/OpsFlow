import jwt from "jsonwebtoken";

const duration = 60 * 60;
const tokenOptions = { issuer: "opsflow", audience: "opsflow-api" };

export function createSession(config) {
  const production = config.NODE_ENV === "production";
  const name = production ? "__Host-opsflow_session" : "opsflow_session";
  const cookieOptions = { httpOnly: true, secure: production, sameSite: "lax", path: "/" };

  return {
    issue(res, userId) {
      const token = jwt.sign({}, config.JWT_SECRET, {
        ...tokenOptions,
        algorithm: "HS256",
        subject: String(userId),
        expiresIn: duration,
      });
      res.cookie(name, token, { ...cookieOptions, maxAge: duration * 1000 });
    },
    clear(res) {
      res.clearCookie(name, cookieOptions);
    },
    identify(req) {
      const token = req.cookies[name];
      if (!token) return null;

      try {
        const payload = jwt.verify(token, config.JWT_SECRET, {
          ...tokenOptions,
          algorithms: ["HS256"],
        });
        return typeof payload.sub === "string" && /^[a-f0-9]{24}$/i.test(payload.sub)
          ? payload.sub
          : null;
      } catch {
        return null;
      }
    },
  };
}
