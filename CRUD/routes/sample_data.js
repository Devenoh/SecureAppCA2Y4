import express from 'express';
import database from "../database.js";
import requireLogin from '../middleware/auth.js';
import session from "express-session";
const router = express.Router();
router.use(requireLogin);


router.get("/", function (request, response, next) {

    try{
        const query = database.prepare('SELECT * FROM to_do_list WHERE user_id = ?');
        const data = query.all(request.session.userId);
        response.render('sample_data', {title: 'Node.js SQLite CRUD application', action: 'list', sampleData: data, username:request.session.username})

    }catch (error){
        next(error);
    }
})
router.get('/add', function (request, response, next){

    response.render("sample_data", {title:'Insert into to_do_list default values', action:'add', username:request.session.username});
});

router.get('/edit/:id', function (request, response, next){

    var id = request.params.id;

    try {
        var query = database.prepare('SELECT * FROM to_do_list WHERE id = ? AND user_id = ?')
        var data = query.get(id, request.session.userId); // this is line 31.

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

        query.run(task, desc, due_date, id, userId);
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
        const query = database.prepare('INSERT INTO to_do_list (task, desc, due_date, user_id) VALUES (?, ?, ?, ?)')

        query.run(task, desc, due_date, userId);
        response.redirect("/sample_data")

    } catch (error){
        return next(error);
    }
});

router.post('/delete/:id', function (request, response, next) {

    var id = request.params.id;

    try {
        const query = database.prepare('DELETE FROM to_do_list WHERE id = ? AND user_id = ?');

        query.run(id, request.session.userId);
        response.redirect("/sample_data")
    } catch (error){
        return next(error);
    }

});
export default router;