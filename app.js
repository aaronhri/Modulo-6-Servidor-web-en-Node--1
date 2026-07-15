const express = require('express');
const path = require('path');
const fs = require('fs').promises; // Non-blocking File System
const app = express();

// Middlewares para JSON, formularios y estáticos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Rutas a los archivos planos
const PATH_PELICULAS = path.join(__dirname, 'data', 'peliculas.txt');
const PATH_SERIES = path.join(__dirname, 'data', 'series.txt');

// --- FUNCIONES AUXILIARES DE LECTURA/ESCRITURA (NON-BLOCKING) ---

async function leerArchivo(ruta) {
  try {
    const data = await fs.readFile(ruta, 'utf-8');
    return data.split('\n').filter(linea => linea.trim() !== '');
  } catch (error) {
    // Si el archivo no existe, lo creamos vacío
    await fs.writeFile(ruta, '', 'utf-8');
    return [];
  }
}

async function guardarArchivo(ruta, lineas) {
  await fs.writeFile(ruta, lineas.join('\n') + '\n', 'utf-8');
}

// --- CONFIGURACIÓN DE LA RUTA API ---

app.route('/api/contenido')
  // a. GET: Obtener películas o series según query param (?tipo=peliculas o ?tipo=series)
  .get(async (req, res) => {
    const { tipo } = req.query;

    if (tipo === 'peliculas') {
      const lineas = await leerArchivo(PATH_PELICULAS);
      const peliculas = lineas.map(linea => {
        const [nombre, director, anio] = linea.split(',').map(s => s.trim());
        return { nombre, director, anio: parseInt(anio) };
      });
      return res.json(peliculas);
    } 
    
    if (tipo === 'series') {
      const lineas = await leerArchivo(PATH_SERIES);
      const series = lineas.map(linea => {
        const [nombre, anio, temporadas] = linea.split(',').map(s => s.trim());
        return { nombre, anio: parseInt(anio), temporadas: parseInt(temporadas) };
      });
      return res.json(series);
    }

    return res.status(400).json({ error: "Debe especificar el tipo 'peliculas' o 'series' en los parámetros." });
  })

  // b. POST: Insertar una nueva película o serie (Recibe JSON en el Body)
  .post(async (req, res) => {
    const { tipo, nombre, director, anio, temporadas } = req.body;

    if (!tipo || !nombre || !anio) {
      return res.status(400).json({ error: "Faltan campos obligatorios para el registro." });
    }

    if (tipo === 'peliculas') {
      if (!director) return res.status(400).json({ error: "El director es obligatorio para películas." });
      const nuevaLinea = `${nombre}, ${director}, ${anio}`;
      const lineas = await leerArchivo(PATH_PELICULAS);
      lineas.push(nuevaLinea);
      await guardarArchivo(PATH_PELICULAS, lineas);
      return res.status(201).json({ mensaje: "Película agregada con éxito." });
    }

    if (tipo === 'series') {
      if (!temporadas) return res.status(400).json({ error: "El número de temporadas es obligatorio para series." });
      const nuevaLinea = `${nombre}, ${anio}, ${temporadas}`;
      const lineas = await leerArchivo(PATH_SERIES);
      lineas.push(nuevaLinea);
      await guardarArchivo(PATH_SERIES, lineas);
      return res.status(201).json({ mensaje: "Serie agregada con éxito." });
    }

    return res.status(400).json({ error: "Tipo de contenido inválido." });
  })

  // c. DELETE: Eliminar un registro de los archivos planos
  .delete(async (req, res) => {
    const { tipo, nombre } = req.query; // Espera URL del tipo: /api/contenido?tipo=peliculas&nombre=The Matrix

    if (!tipo || !nombre) {
      return res.status(400).json({ error: "Se requiere el tipo y el nombre del elemento a eliminar." });
    }

    if (tipo === 'peliculas') {
      const lineas = await leerArchivo(PATH_PELICULAS);
      // Filtramos la película omitiendo la que tenga el nombre seleccionado (insensible a mayúsculas)
      const nuevasLineas = lineas.filter(linea => {
        const [pNombre] = linea.split(',').map(s => s.trim());
        return pNombre.toLowerCase() !== nombre.toLowerCase();
      });
      await guardarArchivo(PATH_PELICULAS, nuevasLineas);
      return res.json({ mensaje: "Película eliminada correctamente." });
    }

    if (tipo === 'series') {
      const lineas = await leerArchivo(PATH_SERIES);
      const nuevasLineas = lineas.filter(linea => {
        const [sNombre] = linea.split(',').map(s => s.trim());
        return sNombre.toLowerCase() !== nombre.toLowerCase();
      });
      await guardarArchivo(PATH_SERIES, nuevasLineas);
      return res.json({ mensaje: "Serie eliminada correctamente." });
    }

    return res.status(400).json({ error: "Tipo de contenido inválido para eliminar." });
  })

  // Control estricto de métodos no permitidos (Cualquier otro método es rechazado)
  .all((req, res) => {
    res.setHeader('Allow', 'GET, POST, DELETE');
    res.status(405).json({ error: `Método ${req.method} no permitido en este endpoint.` });
  });

module.exports = app;