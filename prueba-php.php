<?php
// Consigliere MRO: prueba de una sola vez para saber si el hosting corre PHP.
// No envía correos. Bórralo del hosting después de mirarlo.
header('Content-Type: text/plain; charset=utf-8');
echo "PHP funciona.\n";
echo 'Versión de PHP: ' . PHP_VERSION . "\n";
echo 'Función mail(): ' . (function_exists('mail') ? 'disponible' : 'NO disponible') . "\n";
