import express from 'express';
import database from "../database.js";
const router = express.Router();
import session from 'express-session';





router.get('/register', function (request, response, next){

  response.render('register',{
    title: 'Register Account'
  });

});

router.post('/register', function (request, response, next) {

  var username = request.body.username;
  var email = request.body.email;
  var password = request.body.password;

  try {
    const query = database.prepare('INSERT INTO accounts (username, email, password) VALUES (?, ?, ?)')

    query.run(username, email, password);
    response.redirect("/sample_data")

  } catch (error){
    return next(error);
  }
});

router.get('/login', function (request, response, next){

  response.render('login',{
    title: 'Log in'
  });

});

router.post('/login', function (request, response, next) {

  var username = request.body.username;
  var email = request.body.email;
  var password = request.body.password;


  if(!username || !password || !email){
    response.status(400).send('please fill in all fields.');
  }

  try {
    const query = database.prepare('SELECT * FROM accounts WHERE username = ? AND email = ?')

    const account = query.get(username, email);

    if(!account){
      response.status(401).send('Account not found.'); // fix to be more secure later
    }
    if(account.password !== password){
      response.status(401).send('Incorrect password.'); // fix to be more secure later
    }

    response.redirect('/sample_data');


  } catch (error){
    return next(error);
  }
});


export default router;