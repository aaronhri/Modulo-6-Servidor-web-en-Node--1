const app = require('./app');
const port = 3000;

app.listen(port, () => {
  console.log(`Servidor de Netflix API corriendo en: http://localhost:${port}`);
});