const Database = require('better-sqlite3');
const path = require('path');
const dbPath = 'c:/Users/jmazh/prisoft/backend/data/bannaa.db';
const db = new Database(dbPath);
const rows = db.prepare('SELECT id, name, type FROM datasources').all();
console.log(JSON.stringify(rows, null, 2));
db.close();
