<?php
/*
  Consigliere MRO: recibe los dos formularios del sitio (piloto de 60 días y
  primera cotización) y los envía por correo a contacto@consiglieremro.cl.

  Si existe config-correo.php, envía por SMTP con la cuenta contacto@; si no,
  usa mail() del hosting (iHosting). La clave nunca va en este archivo.
  Responde en JSON: {"ok":true} o {"ok":false,"error":"..."}, que es lo que
  espera formularios.js.
*/
declare(strict_types=1);
date_default_timezone_set('America/Santiago');
require __DIR__ . '/correo-smtp.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const DESTINO   = 'contacto@consiglieremro.cl';
const REMITENTE = 'contacto@consiglieremro.cl';   // cuenta del propio dominio, para que el correo no caiga en spam
const DOMINIOS  = ['consiglieremro.cl', 'www.consiglieremro.cl'];
const ESPERA    = 20;                              // segundos mínimos entre dos envíos desde la misma conexión

// Campos de cada formulario: nombre del campo => [etiqueta en el correo, obligatorio, largo máximo]
const FORMULARIOS = [
  'piloto' => [
    'asunto' => 'Solicitud de piloto de 60 días',
    'campos' => [
      'nombre'     => ['Nombre', true, 120],
      'empresa'    => ['Empresa', true, 160],
      'cargo'      => ['Cargo', false, 120],
      'rubro'      => ['Industria', false, 120],
      'correo'     => ['Correo', true, 160],
      'telefono'   => ['Teléfono', false, 40],
      'categorias' => ['Categorías críticas', false, 3000],
    ],
  ],
  'cotizacion' => [
    'asunto' => 'Solicitud de primera cotización',
    'campos' => [
      'nombre'   => ['Nombre', true, 120],
      'empresa'  => ['Empresa', true, 160],
      'correo'   => ['Correo', true, 160],
      'telefono' => ['Teléfono', true, 40],
      'detalle'  => ['Qué necesita cotizar', true, 3000],
      'plazo'    => ['Para cuándo', false, 40],
      'entrega'  => ['Lugar de entrega', false, 120],
    ],
  ],
];

function responder(bool $ok, string $error = '', int $codigo = 200): void {
  http_response_code($codigo);
  echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE);
  exit;
}

function cortar(string $v, int $max): string {
  return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

function una_linea(string $v): string {
  return trim((string) preg_replace('/[\r\n\t]+/', ' ', $v));
}

// 1) Solo envíos por POST
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  responder(false, 'metodo', 405);
}

// 2) Solo desde el propio sitio (los navegadores mandan el encabezado Origin)
$origen = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origen !== '' && !in_array(parse_url($origen, PHP_URL_HOST), DOMINIOS, true)) {
  responder(false, 'origen', 403);
}

// 3) Trampa para robots: el campo oculto "sitio_web" debe venir vacío.
//    Si viene lleno, se responde "ok" sin enviar nada.
if (trim((string) ($_POST['sitio_web'] ?? '')) !== '') {
  responder(true);
}

// 4) Qué formulario es
$tipo = (string) ($_POST['tipo'] ?? '');
if (!isset(FORMULARIOS[$tipo])) {
  responder(false, 'tipo', 400);
}
$form = FORMULARIOS[$tipo];

// 5) Leer y revisar los campos
$datos = [];
foreach ($form['campos'] as $nombre => [$etiqueta, $obligatorio, $max]) {
  $valor = str_replace(["\r\n", "\r"], "\n", trim((string) ($_POST[$nombre] ?? '')));
  $valor = cortar($valor, $max);
  if ($obligatorio && $valor === '') {
    responder(false, 'falta:' . $nombre, 422);
  }
  $datos[$nombre] = $valor;
}
$correo = una_linea($datos['correo']);
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
  responder(false, 'correo', 422);
}

// 6) Freno simple contra envíos repetidos desde la misma conexión
$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
$marca = rtrim(sys_get_temp_dir(), '/') . '/cmro-form-' . sha1($ip);
if (is_file($marca) && (time() - (int) filemtime($marca)) < ESPERA) {
  responder(false, 'espera', 429);
}
@touch($marca);

// 7) Armar el correo (texto simple)
$empresa = una_linea($datos['empresa']);
$asunto  = 'Web: ' . $form['asunto'] . ' | ' . $empresa;

$cuerpo = $form['asunto'] . " desde consiglieremro.cl\n\n";
foreach ($form['campos'] as $nombre => [$etiqueta]) {
  $valor = $datos[$nombre] !== '' ? $datos[$nombre] : '(sin dato)';
  $cuerpo .= (strpos($valor, "\n") !== false)
    ? $etiqueta . ":\n" . $valor . "\n\n"
    : $etiqueta . ': ' . $valor . "\n";
}
$cuerpo .= "\nBotón de origen: " . una_linea(cortar((string) ($_POST['origen'] ?? ''), 60));
$cuerpo .= "\nFecha: " . date('d-m-Y H:i');
$cuerpo .= "\n\nPara responder, usa Responder: el correo va directo a " . $correo . ".\n";

// 8) Enviar: por SMTP si existe config-correo.php; si no, con el correo del propio hosting
$cfg = cmro_smtp_config();
try {
  if ($cfg !== null) {
    cmro_smtp_enviar($cfg, DESTINO, REMITENTE, 'Sitio web Consigliere MRO', $correo, $asunto, $cuerpo);
  } else {
    $encabezados = [
      'From: =?UTF-8?B?' . base64_encode('Sitio web Consigliere MRO') . '?= <' . REMITENTE . '>',
      'Reply-To: <' . $correo . '>',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
    ];
    $enviado = @mail(DESTINO, '=?UTF-8?B?' . base64_encode($asunto) . '?=', chunk_split(base64_encode($cuerpo)), implode("\r\n", $encabezados), '-f' . REMITENTE);
    if (!$enviado) {
      throw new RuntimeException('mail() rechazado por el hosting');
    }
  }
} catch (Throwable $e) {
  error_log('consiglieremro formulario: ' . $e->getMessage());
  responder(false, 'envio', 500);
}
responder(true);
