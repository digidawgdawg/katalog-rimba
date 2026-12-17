<?php

use Symfony\Component\HttpFoundation\IpUtils;

return [
    'proxies' => array_values(array_filter(
        array_map(trim(...), explode(',', (string) env('RIMBA_TRUSTED_PROXIES', ''))),
        static function (string $proxy): bool {
            [$address, $prefix] = array_pad(explode('/', $proxy, 2), 2, null);

            return filter_var($address, FILTER_VALIDATE_IP) !== false
                && ($prefix === null || (ctype_digit($prefix) && (int) $prefix > 0 && IpUtils::checkIp($address, $proxy)));
        },
    )),
];
