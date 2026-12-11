<?php
/*
  Consigliere MRO: cliente SMTP mínimo para enviar los formularios del sitio
  con la cuenta contacto@consiglieremro.cl (el hosting no permite mail()).

  No guarda ninguna clave: los datos de conexión vienen de config-correo.php,
  que se genera en el equipo de Felipe, se sube por FTP y NO está en el repositorio.
  Si alguien abre este archivo desde el navegador, no pasa nada: solo define funciones.
*/
declare(strict_types=1);

const CMRO_CONFIG = __DIR__ . '/config-correo.php';

/** Lee config-correo.php. Devuelve null si no existe o está incompleto. */
function cmro_smtp_config(): ?array {
  if (!is_file(CMRO_CONFIG)) {
    return null;
  }
  if (!defined('CMRO_CORREO')) {
    define('CMRO_CORREO', true);
  }
  $cfg = require CMRO_CONFIG;
  if (!is_array($cfg) || empty($cfg['host']) || empty($cfg['puerto']) || empty($cfg['usuario']) || !isset($cfg['clave_b64'])) {
    return null;
  }
  $cfg['clave'] = (string) base64_decode((string) $cfg['clave_b64'], true);
  $cfg['verificar'] = !isset($cfg['verificar']) || (bool) $cfg['verificar'];
  return $cfg;
}

/** Lee una respuesta SMTP completa (puede tener varias líneas). */
function cmro_smtp_leer($s): array {
  $texto = '';
  while (($linea = fgets($s, 2048)) !== false) {
    $texto .= $linea;
    if (strlen($linea) < 4 || $linea[3] === ' ') {
      break;
    }
  }
  return [(int) substr($texto, 0, 3), $texto];
}

/** Envía un comando y comprueba el código esperado. Lanza RuntimeException si no coincide. */
function cmro_smtp_cmd($s, string $comando, array $esperado, string $paso): string {
  if ($comando !== '') {
    fwrite($s, $comando . "\r\n");
  }
  [$codigo, $texto] = cmro_smtp_leer($s);
  if (!in_array($codigo, $esperado, true)) {
    throw new RuntimeException($paso . ': ' . ($codigo ?: 'sin respuesta') . ' ' . trim(substr($texto, 4, 200)));
  }
  return $texto;
}

/**
  Abre la conexión, cifra y se identifica. Devuelve el socket listo para MAIL FROM.
  Puerto 465: TLS desde el inicio. Otro puerto (587): STARTTLS obligatorio.
  Nunca manda la clave por una conexión sin cifrar.
*/
function cmro_smtp_abrir(array $cfg, bool $verificar, bool $autenticar = true, bool $capturar = false) {
  $host   = (string) $cfg['host'];
  $puerto = (int) $cfg['puerto'];
  // Si el certificado del servidor de correo está a nombre de otro servidor
  // (habitual en hostings compartidos), se verifica contra ese nombre en vez
  // de desactivar la verificación.
  $nombre_cert = !empty($cfg['nombre_certificado']) ? (string) $cfg['nombre_certificado'] : $host;
  $tls = [
    'verify_peer'       => $verificar,
    'verify_peer_name'  => $verificar,
    'allow_self_signed' => !$verificar,
    'peer_name'         => $nombre_cert,
    'SNI_enabled'       => true,
    'capture_peer_cert' => $capturar,
  ];
  $ctx = stream_context_create(['ssl' => $tls]);
  $directo = isset($cfg['tls_directo']) ? (bool) $cfg['tls_directo'] : ($puerto === 465);
  $destino = ($directo ? 'ssl://' : 'tcp://') . $host . ':' . $puerto;

  $s = @stream_socket_client($destino, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $ctx);
  if (!$s) {
    throw new RuntimeException('conexion: ' . ($errstr !== '' ? $errstr : 'no se pudo conectar') . ($directo ? ' (puede ser el certificado)' : ''));
  }
  stream_set_timeout($s, 20);
  $nombre = 'consiglieremro.cl';

  cmro_smtp_cmd($s, '', [220], 'saludo');
  $ehlo = cmro_smtp_cmd($s, 'EHLO ' . $nombre, [250], 'ehlo');

  if (!$directo) {
    if (stripos($ehlo, 'STARTTLS') === false) {
      throw new RuntimeException('cifrado: el servidor no ofrece STARTTLS en este puerto');
    }
    cmro_smtp_cmd($s, 'STARTTLS', [220], 'starttls');
    $metodo = STREAM_CRYPTO_METHOD_TLS_CLIENT;
    if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) { $metodo |= STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT; }
    if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) { $metodo |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT; }
    if (!@stream_socket_enable_crypto($s, true, $metodo)) {
      throw new RuntimeException('cifrado: falló el TLS (puede ser el certificado)');
    }
    $ehlo = cmro_smtp_cmd($s, 'EHLO ' . $nombre, [250], 'ehlo');
  }

  if (!$autenticar) {
    return $s;
  }

  // Autenticación con la cuenta del dominio
  $usuario = (string) $cfg['usuario'];
  $clave   = (string) $cfg['clave'];
  if (preg_match('/AUTH[ =][^\r\n]*PLAIN/i', $ehlo)) {
    cmro_smtp_cmd($s, 'AUTH PLAIN ' . base64_encode("\0" . $usuario . "\0" . $clave), [235], 'clave');
  } else {
    cmro_smtp_cmd($s, 'AUTH LOGIN', [334], 'clave');
    cmro_smtp_cmd($s, base64_encode($usuario), [334], 'clave');
    cmro_smtp_cmd($s, base64_encode($clave), [235], 'clave');
  }
  return $s;
}

/** Nombres a los que está emitido el certificado de una conexión abierta con $capturar = true. */
function cmro_smtp_nombres_cert($s): array {
  $params = stream_context_get_params($s);
  $cert = $params['options']['ssl']['peer_certificate'] ?? null;
  if (!$cert) {
    return [];
  }
  $info = openssl_x509_parse($cert) ?: [];
  $nombres = [];
  if (!empty($info['subject']['CN'])) {
    $nombres[] = (string) $info['subject']['CN'];
  }
  foreach (explode(',', (string) ($info['extensions']['subjectAltName'] ?? '')) as $alt) {
    $alt = trim($alt);
    if (stripos($alt, 'DNS:') === 0) {
      $nombres[] = substr($alt, 4);
    }
  }
  return array_values(array_unique($nombres));
}

function cmro_smtp_cerrar($s): void {
  if (is_resource($s)) {
    @fwrite($s, "QUIT\r\n");
    @fclose($s);
  }
}

/**
  Envía un correo de texto simple. $asunto y $remitente_nombre en UTF-8 normal.
  Lanza RuntimeException con el paso que falló.
*/
function cmro_smtp_enviar(array $cfg, string $para, string $de, string $de_nombre, string $responder_a, string $asunto, string $cuerpo): void {
  $s = cmro_smtp_abrir($cfg, (bool) $cfg['verificar']);
  try {
    cmro_smtp_cmd($s, 'MAIL FROM:<' . $de . '>', [250], 'remitente');
    cmro_smtp_cmd($s, 'RCPT TO:<' . $para . '>', [250, 251], 'destinatario');
    cmro_smtp_cmd($s, 'DATA', [354], 'data');

    $dominio = substr(strrchr($de, '@') ?: '@consiglieremro.cl', 1);
    $encabezados = [
      'Date: ' . date('r'),
      'From: =?UTF-8?B?' . base64_encode($de_nombre) . '?= <' . $de . '>',
      'To: <' . $para . '>',
      'Reply-To: <' . $responder_a . '>',
      'Subject: =?UTF-8?B?' . base64_encode($asunto) . '?=',
      'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $dominio . '>',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      'X-Mailer: consiglieremro.cl',
    ];
    // El cuerpo va en base64 en líneas de 76: así ninguna línea empieza con un punto.
    $mensaje = implode("\r\n", $encabezados) . "\r\n\r\n"
      . rtrim(chunk_split(base64_encode(str_replace("\n", "\r\n", $cuerpo)), 76, "\r\n"))
      . "\r\n.";
    cmro_smtp_cmd($s, $mensaje, [250], 'envio');
  } finally {
    cmro_smtp_cerrar($s);
  }
}
