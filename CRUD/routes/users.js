import express from 'express';
import database from "../database.js";
const router = express.Router();
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import appLogger from '../logs/logger.js';

//DEVNOTE : Comments are under things so comment will be for statement above it

const pbkdf2 = promisify(crypto.pbkdf2);
// PBKDF2-SHA-256 password hashing


const ITERATIONS = 600000;
//600,000 iterations
const KEY_LENGTH = 32;
// true size should be about 100
const DIGEST = 'sha256';

async function hashPassword(password) {
  // method for password hashing via PBKFD2

  const salt = crypto.randomBytes(16).toString('hex'); // hexademical
  // make sure to salt, crypto.randomBytes is cryptographically secure
  // therefore good enough for our purposes

  const hash = await pbkdf2(password, salt, ITERATIONS, KEY_LENGTH, DIGEST);
  return `${ITERATIONS}:${salt}:${hash.toString('hex')}`;
}

async function verifyPassword(password, storedPassword) {

  const parts = storedPassword.split(':');
  // split because we return hash as iterations:salt:hash in above function

  if (parts.length !== 3) {
    return false;
    // there should only be 3 parts
  }

  const iterations = Number(parts[0]);
  // lowercase so as not to conflict with global
  // remember to start from 0
  const salt = parts[1];
  const storedHash = parts[2];

  if (
      !Number.isSafeInteger(iterations) || iterations < 1 || iterations > 600000 || !/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{64}$/i.test(storedHash)){
    // if the salt or hash is wrong in any way
    return false;
  }

  const hash = await pbkdf2(password, salt, iterations, KEY_LENGTH, DIGEST);
  // remember to use lowecase iterations for hash to be compared
  const originalHash = Buffer.from(storedHash, 'hex');
  // grab it and convert from hexadecima to a buffer so that they're the same format for comparison
  return crypto.timingSafeEqual(hash, originalHash);
  // compare the two of them using timingSafeEqual to prevent timing attacks
} // will return a bool based on if they're the same after the check

const MAX_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;
const loginAttempts = new Map();
// variables for max attempts and lock-out section

function recordFailedAttempt(accountKey) {

  const currentAttempts = loginAttempts.get(accountKey) || {
    count: 0,
    lockedUntil: 0
  };

  currentAttempts.count++;
  // raise count if there's a wrong answer

  //console.log(`Failed attempts for ${accountKey}: ${currentAttempts.count}`);
  // DEVNOTE : this ^ was used for testing and MIGHT be fine
  // but it does show username:email in the logs which a malicious user could read
  // removing because not entirely necessary and because work based on least-trust

  if (currentAttempts.count >= MAX_ATTEMPTS) {
    currentAttempts.lockedUntil = Date.now() + LOCK_TIME;
    // makes sure the lock time is based on current time
    // based on server thogh and doesn't have functionality to lock out based on IP
    appLogger.warn('Account temporarily locked');
  }

  loginAttempts.set(accountKey, currentAttempts);
}

router.get('/register', function (request, response, next){

  response.render('register',{title: 'Register Account', error: null});

});

router.post('/register', async function (request, response, next) {

  var username = request.body.username;
  var email = request.body.email;
  var password = request.body.password;

  username = username.trim().toLowerCase();
  email = email.trim().toLowerCase();
  // trim to remove spaces and make lowercase
  // theoretically this means less usernames but this is not an actual website


  const email_schema = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // has to have an @ and a .
  // not enough to check if the email actually exists though

  const password_schema = /^(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;
  // "at least 8 letters, a number, and a symbol"
  // needs a digit of any kind (aka a number), a symbol of any kind, and at least 8 letters

  if (!email_schema.test(email)) {
    return response.status(400).render('register', {title: 'Register', error: 'Please enter a valid email address.'});
  } // we use .render as opposed to .send so the user stays on the page but sees the error message regardless

  if (!password_schema.test(password)) {
    return response.status(400).render('register', {title: 'Register', error: 'Password must be at least 8 characters long and contain at least one number and one symbol.'});
  }

  try {
    // if it passes everything we add it to the database
    const hashedPassword = await hashPassword(password);
    const query = database.prepare(`INSERT INTO accounts (username, email, password) VALUES (?, ?, ?)`);
    //using .prepare() for prepared statements
    // ? as placeholder to make it a value and not a statement to prevent SQL injection as per OWASP wanting paramerterized queries
    query.run(username, email, hashedPassword);

    appLogger.info('New account registered :', {username: username});
    response.redirect('/users/login');
  } catch (error) {
    return next(error);
  }
});

router.get('/login', function (request, response, next){
  //console.log(`BIG TEST THING HERE HI HELLO`);
  // DEVNOTE : My attempt to try and log the login page loading to see if refreshing was causing the failed attempts counter to not go up.
  // Note to future self : make sure attempts.lockedUntil is not 0
  response.render('login',{title: 'Log in', error: null});
});

router.post('/login', async function (request, response, next) {
      var username = request.body.username;
      var email = request.body.email;
      var password = request.body.password;
      if (!username || !password || !email) {
        return response.status(401).render('login', {title: 'Log in', error: 'Please fill in all fields.'});
      }
      username = username.trim().toLowerCase();
      email = email.trim().toLowerCase();
      // we trimmed and standardized them already but it's best practice

      const accountKey = `${username}:${email}`

      try {
        const attempts = loginAttempts.get(accountKey);
        if (attempts && attempts.lockedUntil > Date.now()) {
          // if locked-out user tries to log in before lock-out timer ends
          return response.status(429).render('login', {title: 'Log in', error: 'Too many failed login attempts. Please try again later.'});
        }

        if (attempts && attempts.lockedUntil !== 0 && attempts.lockedUntil <= Date.now()) {
          loginAttempts.delete(accountKey);
          // reset the counter and unlock once the lock-out timer ends
        }

        const query = database.prepare('SELECT * FROM accounts WHERE username = ? AND email = ?')

        const account = query.get(username, email);

        if (!account) {
          recordFailedAttempt(accountKey);
          return response.status(401).render('login', {title: 'Log in', error: 'Incorrect username or password.'});
        }

        const passwordMatch = await verifyPassword(password, account.password);

        if (!passwordMatch) {
          appLogger.warn('Failed login attempt', {username: username});
          recordFailedAttempt(accountKey);
          return response.status(401).render('login', {title: 'Log in', error: 'Incorrect username or password.'});
        }

        loginAttempts.delete(accountKey);
        request.session.regenerate(function(error) {

          if (error) {
            return next(error);
          }

          request.session.userId = account.id;
          request.session.username = account.username;

          request.session.save(function (error) {
            if (error) {
              return next(error);
            }
            appLogger.info('Login recorded : user ', {userId: account.id});
            response.redirect('/sample_data');
          });
        });
      } catch (error) {
        return next(error);
      }
});

  export default router;