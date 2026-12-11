<?php
/*
  Consigliere MRO: prueba la conexión SMTP SIN enviar ningún correo.
  Se conecta, cifra, entra con la cuenta y se despide. No muestra la clave.
  Bórralo del hosting después de revisarlo.
*/
declare(strict_types=1);
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
require __DIR__ . '/correo-smtp.php';

$cfg = cmro_smtp_config();
if ($cfg === null) {
  echo "Falta config-correo.php o está incompleto.\n";
  exit;
}
echo 'Servidor: ' . $cfg['host'] . ':' . $cfg['puerto'] . "\n";

function probar(array $cfg, bool $verificar): ?string {
  try {
    $s = cmro_smtp_abrir($cfg, $verificar);
    cmro_smtp_cerrar($s);
    return null;
  } catch (Throwable $e) {
    return $e->getMessage();
  }
}

$error = probar($cfg, (bool) $cfg['verificar']);
if ($error === null) {
  echo "SMTP funciona: conexión cifrada y clave aceptada.\n";
  echo 'Certificado verificado: ' . ($cfg['verificar'] ? 'sí' : 'no') . "\n";
  echo "No se envió ningún correo.\n";
  exit;
}
echo 'SMTP falló en ' . $error . "\n";
if ($cfg['verificar'] && preg_match('/^(conexion|cifrado)/', $error)) {
  $otro = probar($cfg, false);
  echo $otro === null
    ? "Sin verificar el certificado sí funciona: hay que ajustar la configuración.\n"
    : 'Sin verificar el certificado también falla en ' . $otro . "\n";
}
echo "No se envió ningún correo.\n";
