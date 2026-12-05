import express from 'express';
import database from "../database.js";
const router = express.Router();
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2 = promisify(crypto.pbkdf2);

const ITERATIONS = 600000;
const KEY_LENGTH = 32;
const DIGEST = 'sha256';

async function hashPassword(password) {

  const salt = crypto.randomBytes(16).toString('hex');

  const hash = await pbkdf2(
      password,
      salt,
      ITERATIONS,
      KEY_LENGTH,
      DIGEST
  );

  return `${ITERATIONS}:${salt}:${hash.toString('hex')}`;
}

async function verifyPassword(password, storedPassword) {

  const parts = storedPassword.split(':');

  if (parts.length !== 3) {
    return false;
  }

  const iterations = Number(parts[0]);
  const salt = parts[1];
  const storedHash = parts[2];

  if (
      !Number.isSafeInteger(iterations) ||
      iterations < 1 ||
      iterations > 600000 ||
      !/^[a-f0-9]{32}$/i.test(salt) ||
      !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    return false;
  }

  const hash = await pbkdf2(
      password,
      salt,
      iterations,
      KEY_LENGTH,
      DIGEST
  );

  const originalHash = Buffer.from(storedHash, 'hex');

  return crypto.timingSafeEqual(hash, originalHash);
}

router.get('/register', function (request, response, next){

  response.render('register',{
    title: 'Register Account'
  });

});

router.post('/register', async function (request, response, next) {

  var username = request.body.username;
  var email = request.body.email;
  var password = request.body.password;

  username = username.trim();
  email = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

  if (!emailRegex.test(email)) {
    return response.status(400).send('Please enter a valid email address.');
  }

  if (!passwordRegex.test(password)) {
    return response.status(400).send(
        'Password must be at least 8 characters long and contain at least one number and one symbol.'
    );
  }

  try {

    const hashedPassword = await hashPassword(password);

    const query = database.prepare(`
      INSERT INTO accounts (username, email, password)
      VALUES (?, ?, ?)
    `);

    query.run(username, email, hashedPassword);

    response.redirect('/users/login');

  } catch (error) {
    return next(error);
  }
});

router.get('/login', function (request, response, next){

  response.render('login',{
    title: 'Log in'
  });

});

router.post('/login', async function (request, response, next) {

      var username = request.body.username;
      var email = request.body.email;
      var password = request.body.password;

      email = email.trim().toLowerCase();


      if (!username || !password || !email) {
        return response.status(400).send('please fill in all fields.');
      }

      try {
        const query = database.prepare('SELECT * FROM accounts WHERE username = ? AND email = ?')

        const account = query.get(username, email);

        if (!account) {
          return response.status(401).send('Incorrect email or password.');
        }

        const passwordMatch = await verifyPassword(
            password,
            account.password
        );

        if (!passwordMatch) {
          return response.status(401).send('Incorrect email or password.');
        }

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
            response.redirect('/sample_data');
          });
        });
      } catch (error) {
        return next(error);
      }
});

  export default router;