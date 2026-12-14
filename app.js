const path = require("path");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");

const env = require("./config/env");
const configurePassport = require("./config/passport");
const sanitizeRequest = require("./middleware/sanitize");
const sameOrigin = require("./middleware/sameOrigin");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const apiRoutes = require("./routes");

const app = express();

app.set("trust proxy", env.trustProxy);
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "https://cdn.jsdelivr.net", "'unsafe-inline'"],
        fontSrc: ["'self'", "https://cdn.jsdelivr.net", "data:"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: null // the app may be served over plain http inside a campus network
      }
    }
  })
);
if (process.env.NODE_ENV !== "test") app.use(morgan(env.isProd ? "combined" : "dev"));

app.use(express.json({ limit: "100kb" }));
app.use(sanitizeRequest);

app.use(
  session({
    name: "sms.sid",
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: env.mongoUri,
      collectionName: "sessions",
      ttl: 60 * 60 * 4
    }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProd,
      maxAge: 4 * 60 * 60 * 1000
    }
  })
);

configurePassport();
app.use(passport.initialize());
app.use(passport.session());

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Student Management System API is running." });
});

app.use("/api", sameOrigin, apiRoutes);
app.use("/api", notFound);

app.use(express.static(path.join(__dirname, "public")));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
