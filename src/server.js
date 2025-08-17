require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const { ensureRoot } = require('./config/seedRoot');

const PORT = process.env.PORT || 5001;
const server = http.createServer(app);

// Keep-Alive y headers timeout
server.keepAliveTimeout = 60 * 1000;
server.headersTimeout = 65 * 1000;

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    await ensureRoot(); // ⬅️ ejecuta el seeder aquí

    server.listen(PORT, () => {
      console.log(`🚀 Servidor escuchando en http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ No se pudo iniciar el servidor:', err);
    process.exit(1);
  }
})();

