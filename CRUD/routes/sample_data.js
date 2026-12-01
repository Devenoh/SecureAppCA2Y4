var express = require('express');
var router = express.Router();

var database = require('../database').default;

//console.log(database.default);

router.get("/", function (request, response, next) {
    const query = database.prepare('SELECT * FROM to_do_list');
    const data = query.all();
    console.log(data);
    response.render('sample_data', {title: 'Node.js SQLite CRUD application', action: 'list', sampleData: data})

    /*database.exec(query, function(error, data){
       if(error){
           throw(error);
       } else{
           response.render('sample_data', {title:'Node.js SQLite CRUD application', action:'list', sampleData:data})
       }
    });*/

})

router.get("/add", function (request, response, next){

    response.send('Add Sample Data');
})

module.exports=router;