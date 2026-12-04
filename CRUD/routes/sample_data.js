import express from 'express';
import database from "../database.js";
const router = express.Router();

router.get("/", function (request, response, next) {

    try{
        const query = database.prepare('SELECT * FROM to_do_list');
        const data = query.all();
        response.render('sample_data', {title: 'Node.js SQLite CRUD application', action: 'list', sampleData: data})

    }catch (error){
        next(error);
    }
})
router.get('/add', function (request, response, next){

    response.render("sample_data", {title:'Insert into to_do_list default values', action:'add'});
});

router.get('/edit/:id', function (request, response, next){

    var id = request.params.id;

    try {
        var query = database.prepare('SELECT * FROM to_do_list WHERE id = ?')
        var data = query.get(id);

        if(!data) {
            return response.status(404).send('Task not found')
        }

        response.render('sample_data', {
            title: 'Edit SQLite Table Data',
            action: 'edit',
            sampleData: data
        });

    } catch (error) {
        next(error)
    }
});

router.post('/edit/:id', function(request, response, next){

    var id = request.params.id;
    var task = request.body.task;
    var desc = request.body.desc;
    var due_date = request.body.due_date;

    try {
        const query = database.prepare('UPDATE to_do_list SET task = $task, "desc" = $desc, due_date = $due_date WHERE id = $id');

        query.run({
            $task: task,
            $desc: desc,
            $due_date: due_date,
            $id: id
        });
        response.redirect("/sample_data")
    } catch (error){
        return next(error);
    }
});



router.post('/add_sample_data', function (request, response, next) {

    var task = request.body.task;
    var desc = request.body.desc;
    var due_date = request.body.due_date;

    try {
        const query = database.prepare('INSERT INTO to_do_list (task, desc, due_date) VALUES (?, ?, ?)')

        query.run(task, desc, due_date);
        response.redirect("/sample_data")

    } catch (error){
        return next(error);
    }
});

router.post('/delete/:id', function (request, response, next) {

    var id = request.params.id;

    try {
        const query = database.prepare('DELETE FROM to_do_list WHERE id = $id');

        query.run({ $id: id});
        response.redirect("/sample_data")
    } catch (error){
        return next(error);
    }

});
export default router;