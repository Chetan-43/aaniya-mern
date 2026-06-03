require('dotenv').config();
require('./config/db');          // boot DB connection pool
const app  = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀 ANIYA ADHAR CENTER API`);
  console.log(`   ► http://localhost:${PORT}`);
  console.log(`   ► ENV: ${process.env.NODE_ENV || 'development'}\n`);
});
