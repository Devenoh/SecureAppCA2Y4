import express from 'express';
import database from "../database.js";
import requireLogin from '../middleware/auth.js';
const router = express.Router();
router.use(requireLogin);
import appLogger from '../logs/logger.js';

//DEVNOTE : Comments are under things so comment will be for statement above it
router.get("/", function (request, response, next) {

    try{
        const query = database.prepare('SELECT * FROM to_do_list WHERE user_id = ?');
        //using .prepare() for prepared statements
        // ? as placeholder to make it a value and not a statement to prevent SQL injection
        // as per OWASP wanting paramerterized queries

        const data = query.all(request.session.userId);
        // use .all() to pass the user ID separately

        response.render('sample_data', {title: 'Node.js SQLite CRUD application', action: 'list', sampleData: data, username:request.session.username})

    }catch (error){
        next(error);
    }
});
router.get('/add', function (request, response, next){
    response.render("sample_data", {title:'Insert into to_do_list default values', action:'add', username:request.session.username});
});

router.get('/edit/:id', function (request, response, next){

    var id = request.params.id;

    try {
        const query = database.prepare('SELECT * FROM to_do_list WHERE id = ? AND user_id = ?');
        // we once again use ? for placeholders to get data and not statements


        const data = query.get(id, request.session.userId);
        //and .get() to pass the user ID separately

        if(!data) {
            return response.status(404).send('Task not found')
        }

        response.render('sample_data', {title: 'Edit SQLite Table Data', action: 'edit', sampleData: data, username: request.session.username});

    } catch (error) {
        next(error)
    }
});

router.post('/edit/:id', function(request, response, next){

    var id = request.params.id;
    var task = request.body.task;
    var desc = request.body.desc;
    var due_date = request.body.due_date;
    var userId = request.session.userId;

    try {
        const query = database.prepare('UPDATE to_do_list SET task = ?, "desc" = ?, due_date = ? WHERE id = ? AND  user_id = ?');
        // ? for NOT ANY statements that can be injected, and to get the values separately
        // I set desc to "desc" because desc can mean descENDING in SQL so you have to make sure it's a descRIPTION
        // Best practice would be to just have the column as "description"

        query.run(task, "desc", due_date, id, userId);
        // theoretically you can use "desc" in the query and desc in the query.run()
        // as far as i can tell it worked
        // but that's bad practice

        appLogger.info('New task registered from : ', {user_id: userId});

        response.redirect("/sample_data")
    } catch (error){
        return next(error);
    }
});



router.post('/add_sample_data', function (request, response, next) {

    var task = request.body.task;
    var desc = request.body.desc;
    var due_date = request.body.due_date;
    var userId = request.session.userId;

    try {
        const query = database.prepare('INSERT INTO to_do_list (task, "desc", due_date, user_id) VALUES (?, ?, ?, ?)')
        // also prevents malicious input in the task name and such
        query.run(task, "desc", due_date, userId);
        response.redirect("/sample_data")
        appLogger.info('New task registered from : ', {user_id: userId});

    } catch (error){
        return next(error);
    }
});

router.post('/delete/:id', function (request, response, next) {

    var id = request.params.id;

    try {
        const query = database.prepare('DELETE FROM to_do_list WHERE id = ? AND user_id = ?');
        // .prepare() for parameterization
        query.run(id, request.session.userId);
        // keeps them separate, was seen in the other method
        response.redirect("/sample_data")
        appLogger.info('Task deleted by : ', {user_id: request.session.userId});
    } catch (error){
        return next(error);
    }

});
export default router;