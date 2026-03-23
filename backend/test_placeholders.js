const Database = require('better-sqlite3');
const db = new Database(':memory:');
db.exec('CREATE TABLE test (name TEXT)');
try {
    const stmt = db.prepare('INSERT INTO test (name) VALUES ($1)');
    stmt.run(['John']);
    console.log('Success with array and $1');
} catch (err) {
    console.log('Failed with array and $1:', err.message);
}
try {
    const stmt = db.prepare('INSERT INTO test (name) VALUES (?)');
    stmt.run(['Jane']);
    console.log('Success with array and ?');
} catch (err) {
    console.log('Failed with array and ?:', err.message);
}
db.close();
