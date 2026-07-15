let datosActuales = [];
let tipoActual = ''; // 'peliculas' o 'series'

// selectores de UI
const btnPeliculas = document.getElementById('btn-peliculas');
const btnSeries = document.getElementById('btn-series');
const tablaTitulo = document.getElementById('tabla-titulo');
const tablaCabecera = document.getElementById('tabla-cabecera');
const tablaCuerpo = document.getElementById('tabla-cuerpo');
const seccionOrdenamiento = document.getElementById('seccion-ordenamiento');
const controlesOrden = document.getElementById('controles-orden');

// Formularios
const formPelicula = document.getElementById('form-pelicula');
const formSerie = document.getElementById('form-serie');

// EVENT LISTENERS DE CARGA
btnPeliculas.addEventListener('click', () => cargarContenido('peliculas'));
btnSeries.addEventListener('click', () => cargarContenido('series'));

// FUNCIÓN: Cargar Contenido desde la API REST
async function cargarContenido(tipo) {
  try {
    const respuesta = await fetch(`/api/contenido?tipo=${tipo}`);
    if (!respuesta.ok) throw new Error("Error al obtener los datos.");
    
    datosActuales = await respuesta.json();
    tipoActual = tipo;

    renderizarControlesOrdenamiento();
    renderizarTabla();
  } catch (error) {
    alert(error.message);
  }
}

// FUNCIÓN: Renderizar dinámicamente los botones de ordenamiento solicitados
function renderizarControlesOrdenamiento() {
  seccionOrdenamiento.style.display = 'block';
  controlesOrden.innerHTML = '';

  // Filtros comunes
  const btnNombre = crearBotonOrden('Por Nombre', () => ordenarPor('nombre'));
  const btnAnio = crearBotonOrden('Por Año', () => ordenarPor('anio'));
  controlesOrden.appendChild(btnNombre);
  controlesOrden.appendChild(btnAnio);

  if (tipoActual === 'peliculas') {
    const btnDirector = crearBotonOrden('Por Director', () => ordenarPor('director'));
    controlesOrden.appendChild(btnDirector);
  } else if (tipoActual === 'series') {
    const btnTemp = crearBotonOrden('Por Temporadas', () => ordenarPor('temporadas'));
    controlesOrden.appendChild(btnTemp);
  }
}

function crearBotonOrden(texto, callback) {
  const btn = document.createElement('button');
  btn.className = 'btn btn-outline-secondary btn-sm';
  btn.textContent = texto;
  btn.addEventListener('click', callback);
  return btn;
}

// FUNCIÓN: Reordenar los datos en memoria y re-dibujar la tabla
function ordenarPor(propiedad) {
  datosActuales.sort((a, b) => {
    if (typeof a[propiedad] === 'string') {
      return a[propiedad].localeCompare(b[propiedad]);
    }
    return a[propiedad] - b[propiedad];
  });
  renderizarTabla();
}

// FUNCIÓN: Dibujar tabla según la selección
function renderizarTabla() {
  tablaCuerpo.innerHTML = '';
  
  if (datosActuales.length === 0) {
    tablaCuerpo.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No hay registros guardados.</td></tr>`;
    return;
  }

  if (tipoActual === 'peliculas') {
    tablaTitulo.textContent = "Catálogo de Películas Disponibles";
    tablaCabecera.innerHTML = `
      <tr>
        <th>Película</th>
        <th>Director</th>
        <th>Año de Estreno</th>
        <th class="text-end">Acción</th>
      </tr>
    `;

    datosActuales.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="fw-bold">${item.nombre}</td>
        <td>${item.director}</td>
        <td><span class="badge bg-secondary">${item.anio}</span></td>
        <td class="text-end">
          <button class="btn btn-danger btn-sm fw-bold" onclick="eliminarRegistro('peliculas', '${item.nombre}')">ELIMINAR</button>
        </td>
      `;
      tablaCuerpo.appendChild(tr);
    });
  } else {
    tablaTitulo.textContent = "Catálogo de Series Disponibles";
    tablaCabecera.innerHTML = `
      <tr>
        <th>Nombre de la Serie</th>
        <th>Año Estreno</th>
        <th>Temporadas</th>
        <th class="text-end">Acción</th>
      </tr>
    `;

    datosActuales.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="fw-bold">${item.nombre}</td>
        <td><span class="badge bg-secondary">${item.anio}</span></td>
        <td><span class="badge bg-success">${item.temporadas} temporadas</span></td>
        <td class="text-end">
          <button class="btn btn-danger btn-sm fw-bold" onclick="eliminarRegistro('series', '${item.nombre}')">ELIMINAR</button>
        </td>
      `;
      tablaCuerpo.appendChild(tr);
    });
  }
}

// FUNCIÓN: Realizar DELETE del elemento
async function eliminarRegistro(tipo, nombre) {
  if (!confirm(`¿Seguro que deseas eliminar "${nombre}" de la base de datos?`)) return;

  try {
    const respuesta = await fetch(`/api/contenido?tipo=${tipo}&nombre=${encodeURIComponent(nombre)}`, {
      method: 'DELETE'
    });

    if (!respuesta.ok) throw new Error("Error al eliminar el elemento.");
    
    alert(`"${nombre}" fue eliminado con éxito.`);
    cargarContenido(tipo); // Recarga la tabla de forma asíncrona
  } catch (error) {
    alert(error.message);
  }
}

// CAPTURA Y ENVÍO DE FORMULARIOS POR POST (JSON)

formPelicula.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = {
    tipo: 'peliculas',
    nombre: document.getElementById('p-nombre').value,
    director: document.getElementById('p-director').value,
    anio: parseInt(document.getElementById('p-anio').value)
  };

  await enviarPost(datos, 'peliculas', formPelicula);
});

formSerie.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = {
    tipo: 'series',
    nombre: document.getElementById('s-nombre').value,
    anio: parseInt(document.getElementById('s-anio').value),
    temporadas: parseInt(document.getElementById('s-temp').value)
  };

  await enviarPost(datos, 'series', formSerie);
});

async function enviarPost(datosEnvio, tipoDestino, formulario) {
  try {
    const respuesta = await fetch('/api/contenido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosEnvio)
    });

    if (!respuesta.ok) throw new Error("No se pudo agregar el contenido.");

    alert("¡Contenido agregado con éxito!");
    formulario.reset();
    cargarContenido(tipoDestino); // Recargar la tabla con la inserción nueva
  } catch (error) {
    alert(error.message);
  }
}