<?php
/*
  Consigliere MRO: prueba el correo del sitio SIN enviar ningún correo.

  - Sin config-correo.php: revisa los servidores de correo posibles, si cifran
    y a nombre de quién está su certificado. No usa ninguna clave.
  - Con config-correo.php: además entra con la cuenta y se despide.
  Nunca muestra la clave. Bórralo del hosting después de revisarlo.
*/
declare(strict_types=1);
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
require __DIR__ . '/correo-smtp.php';

// Servidores que se prueban si todavía no hay configuración (lista fija: no se aceptan datos desde la dirección)
const CANDIDATOS = [
  ['mail.consiglieremro.cl', 465],
  ['mail.consiglieremro.cl', 587],
  ['localhost', 465],
  ['localhost', 587],
];

/** Intenta conectar. Devuelve null si funciona o el mensaje del paso que falló. */
function probar(array $cfg, bool $verificar, bool $autenticar): ?string {
  try {
    $s = cmro_smtp_abrir($cfg, $verificar, $autenticar);
    cmro_smtp_cerrar($s);
    return null;
  } catch (Throwable $e) {
    return $e->getMessage();
  }
}

/** Revisa un servidor: cifrado, certificado y, si se pide, la clave. */
function revisar(array $cfg, bool $autenticar): void {
  echo "\n== " . $cfg['host'] . ':' . $cfg['puerto'] . " ==\n";
  $error = probar($cfg, true, $autenticar);
  if ($error === null) {
    echo $autenticar
      ? "Funciona: conexión cifrada, certificado verificado y clave aceptada.\n"
      : "Funciona: conexión cifrada y certificado verificado.\n";
    return;
  }
  if (!preg_match('/^(conexion|cifrado)/', $error)) {
    echo 'Certificado verificado, pero falló en ' . $error . "\n";
    return;
  }
  // ¿Responde sin verificar? Si sí, ver a nombre de quién está el certificado.
  try {
    $s = cmro_smtp_abrir($cfg, false, false, true);
    $nombres = cmro_smtp_nombres_cert($s);
    cmro_smtp_cerrar($s);
  } catch (Throwable $e) {
    echo 'No responde: ' . $e->getMessage() . "\n";
    return;
  }
  echo 'El certificado está a nombre de: ' . ($nombres ? implode(', ', $nombres) : '(sin nombre)') . "\n";
  foreach ($nombres as $n) {
    if (strpos($n, '*') !== false) {
      continue;
    }
    $otro = $cfg + [];
    $otro['nombre_certificado'] = $n;
    $e2 = probar($otro, true, $autenticar);
    if ($e2 === null) {
      echo 'Funciona verificando el certificado con el nombre ' . $n . ($autenticar ? ' (clave aceptada)' : '') . ".\n";
      return;
    }
    if (!preg_match('/^(conexion|cifrado)/', $e2)) {
      echo 'Con el nombre ' . $n . ' el certificado se verifica, pero falló en ' . $e2 . "\n";
      return;
    }
  }
  echo "El certificado no se puede verificar con ningún nombre (puede ser autofirmado o vencido).\n";
}

$cfg = cmro_smtp_config();
if ($cfg === null) {
  echo "Sin config-correo.php todavía: se revisan los servidores sin usar ninguna clave.\n";
  foreach (CANDIDATOS as [$host, $puerto]) {
    revisar(['host' => $host, 'puerto' => $puerto, 'usuario' => '', 'clave' => ''], false);
  }
} else {
  revisar($cfg, true);
}
echo "\nNo se envió ningún correo.\n";
