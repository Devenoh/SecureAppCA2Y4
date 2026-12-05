import 'dotenv/config';
import createError from 'http-errors';
import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import appLogger from './logs/logger.js';
import { fileURLToPath } from 'url';
import session from 'express-session';
import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';
import sampleDataRouter from './routes/sample_data.js';
import helmet from 'helmet';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();


app.set('views', path.join(__dirname, 'views'));
// view engine setup
app.set('view engine', 'ejs');

app.use(morgan('combined', {stream: {write: (message) => appLogger.info(message.trim())}}));
// using Morgan to get HTTP request logging
// writing logs to file instead of terminal for monitoring
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(helmet({contentSecurityPolicy: { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), 'style-src': ["'self'", "https://cdn.jsdelivr.net"] } }}));
// helmet for CSP per OWASP cheat sheet recommendations
// also make sure the CSP doesn't block the bootstrap stylesheet
app.use(express.static(path.join(__dirname, 'public'))); // get public for the stylesheet io have
app.use(session({secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false, cookie: {maxAge: 1000 * 60 * 60, httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax'}}));
// express session to manage sessions so people stay logged in
// best practice would be to have something to change the key in the env on a regular basis but this is a CA.

app.use('/', indexRouter)
app.use('/users', usersRouter);
app.use('/sample_data', sampleDataRouter);
//app.use('/sample_data/edit', sampleDataRouter);

// catch 404 and forward to error handler
app.use(function(request, response, next) {next(createError(404));});

// error handler
app.use(function(error, request, response, next) {
  appLogger.error('Application error', {message: error.message, stack: error.stack, method: request.method, url: request.originalUrl});
  const isDevelopment = request.app.get('env') === 'development';
  response.locals.message = isDevelopment ? error.message : 'Something went wrong. Please try again.';
  response.locals.error = isDevelopment ? error : {};
  response.status(error.status || 500);
  response.render('error');
});
export default app;
