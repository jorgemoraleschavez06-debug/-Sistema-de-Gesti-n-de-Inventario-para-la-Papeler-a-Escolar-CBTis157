# Papelería CBTis 157

Sistema CRUD de inventario para XAMPP con PHP 8+, PDO, MySQL/MariaDB, HTML, CSS y JavaScript Vanilla.

## 1. Instalación

1. Copia la carpeta `papeleria_cbtis157` dentro de `C:\xampp\htdocs\`.
2. Abre XAMPP Control Panel e inicia **Apache** y **MySQL**.
3. Entra a `http://localhost/phpmyadmin/`.
4. Abre la pestaña **Importar**, selecciona `database.sql` y pulsa **Importar**.
5. Abre `http://localhost/papeleria_cbtis157/`.

No abras `index.html` con doble clic ni uses Live Server. PHP debe ejecutarse mediante Apache de XAMPP.

## 2. Configuración de MySQL

La configuración predeterminada de `php/conexion.php` es:
- Host: `127.0.0.1`
- Puerto: `3306`
- Base de datos: `papeleria_dgeti`
- Usuario: `root`
- Contraseña: vacía

Si tu instalación tiene otra contraseña o puerto, edita las constantes `DB_PORT`, `DB_USER` y `DB_PASS`.

La extensión `pdo_mysql` debe estar habilitada en PHP. En XAMPP normalmente ya viene habilitada.

## 3. Prueba rápida del backend

Abre esta dirección en el navegador:

`http://localhost/papeleria_cbtis157/php/acciones.php`

Debe aparecer una respuesta JSON con `exito`, `productos` y `metricas`. Si aparece el código `<?php` o texto PHP sin ejecutar, Apache no está procesando PHP. Verifica que estás usando la dirección `http://localhost/...` y que Apache es el de XAMPP.

## 4. Estructura

- `database.sql`: crea la base y la tabla, además de insertar datos de demostración.
- `php/conexion.php`: centraliza la conexión PDO.
- `php/acciones.php`: API que valida solicitudes y ejecuta las consultas SQL.
- `index.html`: estructura semántica de la interfaz.
- `css/estilos.css`: diseño responsivo guinda y dorado.
- `js/app.js`: eventos, validaciones, fetch, JSON y renderizado de la tabla.

## 5. Guía para explicar el proyecto

### Arquitectura de tres capas

**Frontend:** `index.html`, `css/estilos.css` y `js/app.js`. Muestra el formulario, las métricas, filtros y tabla. JavaScript utiliza `fetch()` para enviar solicitudes HTTP a PHP y recibe respuestas JSON.

**Backend:** `php/acciones.php` recibe las solicitudes, valida los datos y ejecuta consultas preparadas. `php/conexion.php` crea la conexión PDO con MySQL.

**Base de datos:** MySQL/MariaDB almacena los productos en la tabla `productos`. El navegador nunca se conecta directamente a MySQL: siempre pasa por PHP.

Frase para defenderlo: “El frontend solicita operaciones mediante HTTP; el backend valida y consulta la base de datos; finalmente devuelve JSON para actualizar la interfaz sin recargarla”.

### Recorrido CRUD

| Operación | JavaScript | Petición | SQL |
|---|---|---|---|
| Create | `manejarEnvio()` | POST JSON con `accion: crear` y campos del producto | `INSERT INTO productos` |
| Read | `cargarProductos()` | GET con `accion=listar`, `q` y `categoria` | `SELECT` con filtros `LIKE` y categoría |
| Update | `editarProducto()` carga el formulario y `manejarEnvio()` guarda | POST JSON con `accion: actualizar`, `id` y campos | `UPDATE productos SET ... WHERE id = :id` |
| Delete | `eliminarProducto()` | POST JSON con `accion: eliminar` e `id` | `DELETE FROM productos WHERE id = :id` |

Después de crear, actualizar o eliminar, JavaScript vuelve a ejecutar `cargarProductos()` para refrescar tabla y métricas.

### Validación en dos capas

JavaScript valida antes de enviar para dar una respuesta rápida y cómoda. Sin embargo, el navegador no es confiable: sus validaciones se pueden modificar o saltar. Por eso PHP repite las validaciones en el servidor, que es quien protege la integridad de la información.

Además, `codigo` tiene un índice `UNIQUE` en MySQL para impedir duplicados incluso si dos solicitudes llegan casi al mismo tiempo.

### Stock bajo y seguridad

El umbral está definido como `UMBRAL_STOCK_BAJO = 5`. Si `cantidad < 5`, la fila recibe la clase `fila-stock-bajo` y se muestra la etiqueta “Stock bajo”. También se calcula el total de productos en esa condición.

PDO usa consultas preparadas: los valores se envían separados del texto SQL, lo que ayuda a prevenir inyección SQL. En el frontend, `escapeHTML()` convierte caracteres especiales antes de insertar datos en el HTML, para reducir el riesgo de XSS. Los mensajes se escriben con `textContent`.

### Preguntas frecuentes de evaluación

- **¿Qué es CRUD?** Crear, consultar, actualizar y eliminar registros.
- **¿Qué hace `fetch()`?** Envía solicitudes HTTP de forma asíncrona sin recargar toda la página.
- **¿Qué es JSON?** Un formato de texto para intercambiar datos entre JavaScript y PHP.
- **¿Por qué usamos PHP?** Para validar solicitudes y comunicarnos de forma segura con MySQL.
- **¿Por qué PDO?** Permite usar consultas preparadas y manejo de errores mediante excepciones.
- **¿Qué es una inyección SQL?** Un ataque que intenta alterar una consulta SQL mediante datos introducidos por el usuario; las consultas preparadas ayudan a evitarlo.
- **¿Qué es XSS?** La ejecución de contenido no confiable como HTML o JavaScript; `escapeHTML()` evita que los datos se interpreten como etiquetas.
- **¿Por qué validar en JS y PHP?** JS mejora la experiencia; PHP protege los datos porque el cliente puede manipularse.
- **¿Cómo se impiden códigos repetidos?** PHP comprueba el código y MySQL aplica una restricción `UNIQUE`.
- **¿Por qué stock bajo es menor que 5?** Es la regla definida para alertar cuando quedan 1, 2, 3 o 4 unidades.
- **¿Por qué no se permite cantidad cero?** Es la regla de captura establecida para este proyecto; si se quisiera registrar productos agotados, habría que cambiar la validación para aceptar cero.
- **¿Por qué el error “no devolvió JSON” puede aparecer?** Porque el frontend esperaba JSON, pero recibió HTML, texto o código PHP sin ejecutar. Hay que revisar la URL, Apache, PHP y la respuesta del endpoint.

## 6. Nota sobre el logo

El encabezado carga el logo desde `https://www.cbtis157.net/img/logo2.png`. Se necesita conexión a internet para descargarlo. Si no carga, aparece un recuadro alternativo con “157”.
