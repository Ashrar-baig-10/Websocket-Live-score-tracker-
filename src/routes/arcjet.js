import arcjet, { detectBot, shield, slidingWindow } from "@arcjet/node";

const arcjet_key = process.env.ARCJET_KEY;
const arcjet_mode = process.env.ARCJET_MODE === "DRY_RUN" ? "DRY_RUN" : "LIVE";

if (!arcjet_key) {
  throw new Error("arcjet key missing");
}

export const httpArcjet = arcjet_key
  ? arcjet({
      key: arcjet_key,
      rules: [
        // waf shield for sql injection and xss
        shield({ mode: arcjet_mode }),
        detectBot({
          mode: arcjet_mode,
          // search engine for crawlers and preview for thumbnails when sharing like on social media
          allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"],
        }),
        // ratelimiting interval 50 req in 10s
        slidingWindow({ mode: arcjet_mode, interval: "10s", max: 50 }),
      ],
    })
  : null;
export const wsArcjet = arcjet_key
  ? arcjet({
      key: arcjet_key,
      rules: [
        // waf shield for sql injection and xss
        shield({ mode: arcjet_mode }),
        detectBot({
          mode: arcjet_mode,
          // search engine for crawlers and preview for thumbnails when sharing like on social media
          allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"],
        }),
        // ratelimiting interval 5 connection req in 2s
        slidingWindow({ mode: arcjet_mode, interval: "2s", max: 5 }),
      ],
    })
  : null;

export function securityMiddleware() {
  return async (req, res, next) => {
    if (!httpArcjet) {
      return next();
    }
    try {
      // This will analyze the request locally where possible and otherwise call the Arcjet decision API. decides wether to let it through ornot based on rules we provided above
      const decision = await httpArcjet.protect(req);
      if (decision.isDenied()) {
        if (decision.reason.isRateLimit()) {
          return res.status(429).json({ error: "too many requests" });
        }
        return res.status(403).json({ error: "forbidden" });
      }
    } catch (error) {
      console.error("arcjet middleware error", error);
      return res.status(503).json({ error: "service unavailable" });
    }
    next();
  };
}
