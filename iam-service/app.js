import express from 'express';
import corsMiddleware from './src/middlewares/corsMiddleware.js';
import path from 'path';
import { fileURLToPath } from 'url';
import globalVariable from './src/utils/globalvariable.js';
import bodyParser from 'body-parser';
import RoutesIndex from './src/routes/index.js';
import env from 'dotenv';
import passport from 'passport';
import pgSession from 'connect-pg-simple';
import session from 'express-session';
import db from './src/config/db.js';
import './src/middlewares/auth/passportConfig.js';
import initiator from './src/utils/initiator.js';
import { errorHandler } from '../libs/middlewares/errorMiddleware.js';

env.config();

const app = express();
await globalVariable(app);
await initiator(app);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsPath = path.resolve(__dirname, '..', 'uploads');
const publicPath = path.resolve(__dirname, '..', 'public');

app.use(corsMiddleware);

app.use(bodyParser.urlencoded({ limit: '50mb', extended: false }));
app.use(bodyParser.json({ limit: '50mb' }));

const pgSessionStore = pgSession(session);
app.use(
  session({
    store: new pgSessionStore({
      pool: db,
      createTableIfMissing: true,
      tableName: 'user_session',
      pruneSessionInterval: 60 * 60 //expiry
    }),
    secret: process.env.PG_SESSION_SECRET  ,
    resave: false,
    saveUninitialized: false,
    rolling: true, 
    cookie: {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
      secure: process.env.NODE_ENV === "production",
    },
  })
);

app.use(express.json());
app.use(passport.initialize());
app.use(passport.session());

app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'views')));
app.use("/uploads", express.static(uploadsPath));
app.use("/static", express.static(publicPath));

app.use('/api', RoutesIndex);

app.use(errorHandler);

export default app;