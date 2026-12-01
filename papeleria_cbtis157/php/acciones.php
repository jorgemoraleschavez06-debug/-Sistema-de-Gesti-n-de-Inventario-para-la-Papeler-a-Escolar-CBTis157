<?php
declare(strict_types=1);

/*
 * API JSON de Papelería CBTis 157.
 * GET: listar/buscar/filtrar productos y métricas.
 * POST JSON: crear, actualizar y eliminar.
 */

ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

require_once __DIR__ . '/conexion.php';

const CATEGORIAS_VALIDAS = ['Papelería', 'Escritura', 'Electrónica', 'Servicios'];

function respuesta(bool $exito, string $mensaje, array $datos = [], int $codigoHttp = 200): never
{
    http_response_code($codigoHttp);
    echo json_encode(
        array_merge(['exito' => $exito, 'mensaje' => $mensaje], $datos),
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );
    exit;
}

function leerJson(): array
{
    $contenido = file_get_contents('php://input');
    if ($contenido === false || trim($contenido) === '') {
        respuesta(false, 'El cuerpo de la petición está vacío.', [], 400);
    }

    try {
        $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        respuesta(false, 'El JSON enviado no tiene un formato válido.', [], 400);
    }

    if (!is_array($datos)) {
        respuesta(false, 'Se esperaba un objeto JSON.', [], 400);
    }
    return $datos;
}

function validarProducto(array $datos): array
{
    $codigo = strtoupper(trim((string)($datos['codigo'] ?? '')));
    $nombre = trim((string)($datos['nombre'] ?? ''));
    $categoria = trim((string)($datos['categoria'] ?? ''));
    $precioOriginal = $datos['precio'] ?? null;
    $cantidadOriginal = $datos['cantidad'] ?? null;

    if ($codigo === '' || $nombre === '' || $categoria === '') {
        respuesta(false, 'Código, nombre y categoría son obligatorios.', [], 422);
    }
    if (mb_strlen($codigo) > 30 || mb_strlen($nombre) > 120) {
        respuesta(false, 'El código admite hasta 30 caracteres y el nombre hasta 120.', [], 422);
    }
    if (!in_array($categoria, CATEGORIAS_VALIDAS, true)) {
        respuesta(false, 'La categoría seleccionada no es válida.', [], 422);
    }
    if (!is_numeric($precioOriginal) || (float)$precioOriginal <= 0) {
        respuesta(false, 'El precio debe ser un número mayor que cero.', [], 422);
    }
    if (filter_var($cantidadOriginal, FILTER_VALIDATE_INT) === false || (int)$cantidadOriginal < 1) {
        respuesta(false, 'La cantidad debe ser un número entero de al menos 1.', [], 422);
    }

    return [
        'codigo' => $codigo,
        'nombre' => $nombre,
        'categoria' => $categoria,
        'precio' => number_format((float)$precioOriginal, 2, '.', ''),
        'cantidad' => (int)$cantidadOriginal,
    ];
}

try {
    $pdo = obtenerConexion();
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($metodo === 'GET') {
        $accion = $_GET['accion'] ?? 'listar';
        if ($accion !== 'listar') {
            respuesta(false, 'Acción GET no reconocida.', [], 400);
        }

        $busqueda = trim((string)($_GET['q'] ?? ''));
        $categoria = trim((string)($_GET['categoria'] ?? ''));

        $condiciones = [];
        $parametros = [];

        if ($busqueda !== '') {
            $condiciones[] = '(codigo LIKE :busqueda_codigo OR nombre LIKE :busqueda_nombre)';
            $termino = '%' . $busqueda . '%';
            $parametros[':busqueda_codigo'] = $termino;
            $parametros[':busqueda_nombre'] = $termino;
        }

        if ($categoria !== '' && in_array($categoria, CATEGORIAS_VALIDAS, true)) {
            $condiciones[] = 'categoria = :categoria';
            $parametros[':categoria'] = $categoria;
        }

        $sql = 'SELECT id, codigo, nombre, categoria, precio, cantidad, creado_en, actualizado_en FROM productos';
        if ($condiciones) {
            $sql .= ' WHERE ' . implode(' AND ', $condiciones);
        }
        $sql .= ' ORDER BY nombre ASC';

        $consulta = $pdo->prepare($sql);
        $consulta->execute($parametros);
        $productos = $consulta->fetchAll();

        $metricas = $pdo->query(
            'SELECT COUNT(*) AS total_productos,
                    COALESCE(SUM(cantidad), 0) AS unidades_totales,
                    COALESCE(SUM(precio * cantidad), 0) AS valor_inventario,
                    COALESCE(SUM(CASE WHEN cantidad < 5 THEN 1 ELSE 0 END), 0) AS productos_stock_bajo
             FROM productos'
        )->fetch();

        respuesta(true, 'Inventario consultado correctamente.', [
            'productos' => $productos,
            'metricas' => $metricas,
        ]);
    }

    if ($metodo !== 'POST') {
        header('Allow: GET, POST');
        respuesta(false, 'Método HTTP no permitido.', [], 405);
    }

    $datos = leerJson();
    $accion = (string)($datos['accion'] ?? '');

    if ($accion === 'crear') {
        $producto = validarProducto($datos);

        $duplicado = $pdo->prepare('SELECT id FROM productos WHERE codigo = :codigo LIMIT 1');
        $duplicado->execute([':codigo' => $producto['codigo']]);
        if ($duplicado->fetch()) {
            respuesta(false, 'Ya existe un producto con ese código.', [], 409);
        }

        $sql = 'INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
                VALUES (:codigo, :nombre, :categoria, :precio, :cantidad)';
        $consulta = $pdo->prepare($sql);
        $consulta->execute([
            ':codigo' => $producto['codigo'],
            ':nombre' => $producto['nombre'],
            ':categoria' => $producto['categoria'],
            ':precio' => $producto['precio'],
            ':cantidad' => $producto['cantidad'],
        ]);

        respuesta(true, 'Producto creado correctamente.', ['id' => (int)$pdo->lastInsertId()], 201);
    }

    if ($accion === 'actualizar') {
        $id = filter_var($datos['id'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            respuesta(false, 'El identificador del producto no es válido.', [], 422);
        }
        $producto = validarProducto($datos);

        $existe = $pdo->prepare('SELECT id FROM productos WHERE id = :id LIMIT 1');
        $existe->execute([':id' => $id]);
        if (!$existe->fetch()) {
            respuesta(false, 'El producto que intentas actualizar ya no existe.', [], 404);
        }

        $duplicado = $pdo->prepare('SELECT id FROM productos WHERE codigo = :codigo AND id <> :id LIMIT 1');
        $duplicado->execute([':codigo' => $producto['codigo'], ':id' => $id]);
        if ($duplicado->fetch()) {
            respuesta(false, 'Otro producto ya utiliza ese código.', [], 409);
        }

        $sql = 'UPDATE productos
                SET codigo = :codigo, nombre = :nombre, categoria = :categoria,
                    precio = :precio, cantidad = :cantidad
                WHERE id = :id';
        $consulta = $pdo->prepare($sql);
        $consulta->execute([
            ':codigo' => $producto['codigo'],
            ':nombre' => $producto['nombre'],
            ':categoria' => $producto['categoria'],
            ':precio' => $producto['precio'],
            ':cantidad' => $producto['cantidad'],
            ':id' => $id,
        ]);

        respuesta(true, 'Producto actualizado correctamente.');
    }

    if ($accion === 'eliminar') {
        $id = filter_var($datos['id'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            respuesta(false, 'El identificador del producto no es válido.', [], 422);
        }

        $consulta = $pdo->prepare('DELETE FROM productos WHERE id = :id');
        $consulta->execute([':id' => $id]);

        if ($consulta->rowCount() === 0) {
            respuesta(false, 'El producto no existe o ya fue eliminado.', [], 404);
        }
        respuesta(true, 'Producto eliminado correctamente.');
    }

    respuesta(false, 'Acción POST no reconocida.', [], 400);

} catch (PDOException $error) {
    error_log('[Papeleria CBTis 157] PDO: ' . $error->getMessage());

    if ($error->getCode() === '23000') {
        respuesta(false, 'No se pudo guardar: el código ya está registrado o existe una restricción de datos.', [], 409);
    }
    respuesta(false, 'Ocurrió un error al consultar la base de datos. Revisa la configuración de MySQL.', [], 500);
} catch (Throwable $error) {
    error_log('[Papeleria CBTis 157] Error inesperado: ' . $error->getMessage());
    respuesta(false, 'Ocurrió un error interno en el servidor.', [], 500);
}
