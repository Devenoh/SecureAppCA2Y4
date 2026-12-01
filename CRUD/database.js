import sqlite3 from 'node:sqlite';
import {DatabaseSync} from 'node:sqlite';

var database = new DatabaseSync('litebase.db');
export default database;