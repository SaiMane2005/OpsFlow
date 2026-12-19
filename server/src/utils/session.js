import jwt from "jsonwebtoken";

const duration = 60 * 60;
const tokenOptions = { issuer: "opsflow", audience: "opsflow-api" };

export function createSession(config) {
  const production = config.NODE_ENV === "production";
  const name = production ? "__Host-opsflow_session" : "opsflow_session";
  const cookieOptions = { httpOnly: true, secure: production, sameSite: "lax", path: "/" };

  return {
    issue(res, user) {
      const token = jwt.sign({ tokenVersion: user.tokenVersion }, config.JWT_SECRET, {
        ...tokenOptions,
        algorithm: "HS256",
        subject: user.id,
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
        const { sub, exp, tokenVersion } = payload;
        return typeof sub === "string" && /^[a-f0-9]{24}$/i.test(sub)
          && Number.isSafeInteger(exp) && Number.isSafeInteger(tokenVersion) && tokenVersion >= 0
          ? { userId: sub, tokenVersion }
          : null;
      } catch {
        return null;
      }
    },
  };
}
