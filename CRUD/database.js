import {DatabaseSync} from 'node:sqlite';

var database = new DatabaseSync('./database/litebase.db');
export default database;