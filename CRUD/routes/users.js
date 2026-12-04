import express from 'express';
import database from "../database.js";
const router = express.Router();


router.get('/register', function (request, response, next){

  response.render('register',{
    title: 'Register Account'
  });

  console.log("Register route reached.");

  response.send("Registration route works.");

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


export default router;