'use strict';

const API_URL = 'php/acciones.php';
const UMBRAL_STOCK_BAJO = 5;

const estado = {
    productos: [],
    idEditando: null,
    temporizadorBusqueda: null
};

const elementos = {
    formulario: document.getElementById('formProducto'),
    codigo: document.getElementById('codigo'),
    nombre: document.getElementById('nombre'),
    categoria: document.getElementById('categoria'),
    precio: document.getElementById('precio'),
    cantidad: document.getElementById('cantidad'),
    btnGuardar: document.getElementById('btnGuardar'),
    btnCancelar: document.getElementById('btnCancelar'),
    tituloFormulario: document.getElementById('tituloFormulario'),
    modoFormulario: document.getElementById('modoFormulario'),
    mensaje: document.getElementById('mensaje'),
    busqueda: document.getElementById('busqueda'),
    filtroCategoria: document.getElementById('filtroCategoria'),
    btnLimpiarFiltros: document.getElementById('btnLimpiarFiltros'),
    tabla: document.getElementById('tablaProductos'),
    contadorResultados: document.getElementById('contadorResultados'),
    totalProductos: document.getElementById('totalProductos'),
    unidadesTotales: document.getElementById('unidadesTotales'),
    valorInventario: document.getElementById('valorInventario'),
    productosStockBajo: document.getElementById('productosStockBajo'),
    tarjetaStockBajo: document.getElementById('tarjetaStockBajo'),
    estadoServidor: document.getElementById('estadoServidor'),
    fechaHoy: document.getElementById('fechaHoy')
};

document.addEventListener('DOMContentLoaded', iniciarAplicacion);

function iniciarAplicacion() {
    elementos.fechaHoy.textContent = new Intl.DateTimeFormat('es-MX', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(new Date());

    elementos.formulario.addEventListener('submit', manejarEnvio);
    elementos.btnCancelar.addEventListener('click', cancelarEdicion);
    elementos.busqueda.addEventListener('input', manejarCambioBusqueda);
    elementos.filtroCategoria.addEventListener('change', cargarProductos);
    elementos.btnLimpiarFiltros.addEventListener('click', limpiarFiltros);
    elementos.tabla.addEventListener('click', manejarAccionesTabla);

    cargarProductos();
}

function escapeHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caracter]);
}

function mostrarMensaje(texto, tipo = 'info') {
    elementos.mensaje.textContent = texto;
    elementos.mensaje.className = `alerta alerta-${tipo}`;
    elementos.mensaje.hidden = false;
    elementos.mensaje.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function ocultarMensaje() {
    elementos.mensaje.hidden = true;
    elementos.mensaje.textContent = '';
}

async function solicitarAPI(url, opciones = {}) {
    let respuesta;

    try {
        respuesta = await fetch(url, opciones);
    } catch (error) {
        throw new Error('No se pudo contactar al servidor. Abre el proyecto desde http://localhost/papeleria_cbtis157/ y confirma que Apache esté iniciado.');
    }

    const tipoContenido = respuesta.headers.get('content-type') || '';
    const texto = await respuesta.text();

    if (!tipoContenido.toLowerCase().includes('application/json')) {
        const pareceCodigoPHP = texto.includes('<?php') || texto.includes('ini_set(') || texto.includes('header(');
        if (pareceCodigoPHP) {
            throw new Error('Apache está entregando el código PHP como texto: PHP no se está ejecutando. Usa XAMPP y entra por http://localhost/papeleria_cbtis157/; no uses Live Server ni abras el HTML con doble clic.');
        }
        throw new Error(`El servidor no devolvió JSON (HTTP ${respuesta.status}). Comprueba que php/acciones.php exista y que Apache esté procesando PHP.`);
    }

    let datos;
    try {
        datos = JSON.parse(texto);
    } catch {
        throw new Error('El servidor respondió, pero el contenido JSON está dañado. Revisa el registro de errores de PHP/Apache.');
    }

    if (!respuesta.ok || datos.exito === false) {
        throw new Error(datos.mensaje || `Error HTTP ${respuesta.status}.`);
    }

    return datos;
}

async function cargarProductos() {
    ocultarMensaje();
    const parametros = new URLSearchParams({
        accion: 'listar',
        q: elementos.busqueda.value.trim(),
        categoria: elementos.filtroCategoria.value
    });

    try {
        const datos = await solicitarAPI(`${API_URL}?${parametros.toString()}`);
        estado.productos = Array.isArray(datos.productos) ? datos.productos : [];
        renderizarTabla(estado.productos);
        actualizarMetricas(datos.metricas || {});
        elementos.estadoServidor.innerHTML = '<span class="punto"></span> Conectado';
        elementos.estadoServidor.setAttribute('aria-label', 'Servidor conectado');
    } catch (error) {
        renderizarErrorTabla(error.message);
        elementos.estadoServidor.innerHTML = '<span class="punto"></span> Sin conexión';
        mostrarMensaje(error.message, 'error');
    }
}

function renderizarTabla(productos) {
    elementos.contadorResultados.textContent = `${productos.length} ${productos.length === 1 ? 'resultado' : 'resultados'}`;

    if (productos.length === 0) {
        elementos.tabla.innerHTML = '<tr><td colspan="7" class="estado-tabla">No se encontraron productos con esos criterios.</td></tr>';
        return;
    }

    elementos.tabla.innerHTML = productos.map(producto => {
        const stockBajo = Number(producto.cantidad) < UMBRAL_STOCK_BAJO;
        const claseFila = stockBajo ? 'fila-stock-bajo' : '';
        const etiquetaStock = stockBajo
            ? '<span class="estado-stock bajo">⚠ Stock bajo</span>'
            : '<span class="estado-stock">Disponible</span>';

        return `
            <tr class="${claseFila}">
                <td class="codigo">${escapeHTML(producto.codigo)}</td>
                <td>${escapeHTML(producto.nombre)}</td>
                <td>${escapeHTML(producto.categoria)}</td>
                <td class="precio">${formatearMoneda(producto.precio)}</td>
                <td>${Number(producto.cantidad)}</td>
                <td>${etiquetaStock}</td>
                <td>
                    <div class="acciones-tabla">
                        <button class="boton-mini" type="button" data-accion="editar" data-id="${Number(producto.id)}">Editar</button>
                        <button class="boton-mini eliminar" type="button" data-accion="eliminar" data-id="${Number(producto.id)}">Eliminar</button>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

function renderizarErrorTabla(mensaje) {
    elementos.contadorResultados.textContent = 'Sin datos';
    elementos.tabla.innerHTML = `<tr><td colspan="7" class="estado-tabla">${escapeHTML(mensaje)}</td></tr>`;
}

function actualizarMetricas(metricas) {
    elementos.totalProductos.textContent = Number(metricas.total_productos || 0).toLocaleString('es-MX');
    elementos.unidadesTotales.textContent = Number(metricas.unidades_totales || 0).toLocaleString('es-MX');
    elementos.valorInventario.textContent = formatearMoneda(metricas.valor_inventario || 0);
    const stockBajo = Number(metricas.productos_stock_bajo || 0);
    elementos.productosStockBajo.textContent = stockBajo.toLocaleString('es-MX');
    elementos.tarjetaStockBajo.classList.toggle('metrica-alerta', stockBajo > 0);
}

function formatearMoneda(valor) {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(Number(valor) || 0);
}

function manejarCambioBusqueda() {
    window.clearTimeout(estado.temporizadorBusqueda);
    estado.temporizadorBusqueda = window.setTimeout(cargarProductos, 300);
}

function limpiarFiltros() {
    elementos.busqueda.value = '';
    elementos.filtroCategoria.value = '';
    cargarProductos();
}

function validarFormulario() {
    const campos = [
        [elementos.codigo, elementos.codigo.value.trim() !== '', 'Ingresa el código del producto.'],
        [elementos.nombre, elementos.nombre.value.trim() !== '', 'Ingresa el nombre del producto.'],
        [elementos.categoria, elementos.categoria.value !== '', 'Selecciona una categoría.'],
        [elementos.precio, Number(elementos.precio.value) > 0, 'El precio debe ser mayor que cero.'],
        [elementos.cantidad, Number.isInteger(Number(elementos.cantidad.value)) && Number(elementos.cantidad.value) >= 1, 'La cantidad debe ser un entero de al menos 1.']
    ];

    let primerCampoInvalido = null;
    for (const [campo, valido, mensaje] of campos) {
        campo.setAttribute('aria-invalid', String(!valido));
        if (!valido) {
            primerCampoInvalido ||= campo;
            mostrarMensaje(mensaje, 'error');
        }
    }

    if (primerCampoInvalido) {
        primerCampoInvalido.focus();
        return false;
    }
    return true;
}

async function manejarEnvio(evento) {
    evento.preventDefault();
    ocultarMensaje();

    if (!validarFormulario()) return;

    const producto = {
        accion: estado.idEditando === null ? 'crear' : 'actualizar',
        codigo: elementos.codigo.value.trim().toUpperCase(),
        nombre: elementos.nombre.value.trim(),
        categoria: elementos.categoria.value,
        precio: Number(elementos.precio.value),
        cantidad: Number(elementos.cantidad.value)
    };

    if (estado.idEditando !== null) producto.id = estado.idEditando;

    elementos.btnGuardar.disabled = true;
    elementos.btnGuardar.textContent = 'Guardando...';

    try {
        const datos = await solicitarAPI(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(producto)
        });

        mostrarMensaje(datos.mensaje, 'exito');
        limpiarFormulario();
        await cargarProductos();
    } catch (error) {
        mostrarMensaje(error.message, 'error');
    } finally {
        elementos.btnGuardar.disabled = false;
        elementos.btnGuardar.textContent = estado.idEditando === null ? 'Guardar producto' : 'Guardar cambios';
    }
}

function manejarAccionesTabla(evento) {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;
    if (!Number.isInteger(id) || id < 1) return;

    if (accion === 'editar') editarProducto(id);
    if (accion === 'eliminar') eliminarProducto(id);
}

function editarProducto(id) {
    const producto = estado.productos.find(item => Number(item.id) === id);
    if (!producto) {
        mostrarMensaje('No se encontró el producto que deseas editar. Actualiza la lista.', 'error');
        return;
    }

    estado.idEditando = id;
    elementos.codigo.value = producto.codigo;
    elementos.nombre.value = producto.nombre;
    elementos.categoria.value = producto.categoria;
    elementos.precio.value = producto.precio;
    elementos.cantidad.value = producto.cantidad;

    elementos.tituloFormulario.textContent = 'Editar producto';
    elementos.modoFormulario.textContent = `Editando #${id}`;
    elementos.btnGuardar.textContent = 'Guardar cambios';
    elementos.btnCancelar.hidden = false;
    document.querySelectorAll('#formProducto [aria-invalid]').forEach(campo => campo.removeAttribute('aria-invalid'));
    elementos.formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
    elementos.codigo.focus();
}

function cancelarEdicion() {
    limpiarFormulario();
    mostrarMensaje('Edición cancelada. No se realizaron cambios.', 'info');
}

function limpiarFormulario() {
    estado.idEditando = null;
    elementos.formulario.reset();
    elementos.tituloFormulario.textContent = 'Registrar producto';
    elementos.modoFormulario.textContent = 'Nuevo registro';
    elementos.btnGuardar.textContent = 'Guardar producto';
    elementos.btnCancelar.hidden = true;
    document.querySelectorAll('#formProducto [aria-invalid]').forEach(campo => campo.removeAttribute('aria-invalid'));
}

async function eliminarProducto(id) {
    const producto = estado.productos.find(item => Number(item.id) === id);
    const nombre = producto ? producto.nombre : `ID ${id}`;

    if (!window.confirm(`¿Seguro que deseas eliminar "${nombre}"? Esta acción no se puede deshacer.`)) {
        return;
    }

    try {
        const datos = await solicitarAPI(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accion: 'eliminar', id })
        });
        if (estado.idEditando === id) limpiarFormulario();
        mostrarMensaje(datos.mensaje, 'exito');
        await cargarProductos();
    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }
}
