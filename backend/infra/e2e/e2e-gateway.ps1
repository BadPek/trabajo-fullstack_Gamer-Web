#Requires -Version 5.1
<#
.SYNOPSIS
    Prueba E2E de punta a punta de GamerZone a traves de http://localhost:8080 (api-gateway).
.DESCRIPTION
    Solo usa HTTP contra el gateway (cero SQL). Envia Origin: http://localhost:5173.
    Lee BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD desde .env en la raiz (en memoria)
    y nunca imprime claves, tokens ni cookies.
    Sale con codigo 0 si hay 0 FALLAS; codigo 1 si existe al menos una FALLA.
#>

param(
    [string]$BaseUrl = 'http://localhost:8080',
    [string]$Origin  = 'http://localhost:5173'
)

$ErrorActionPreference = 'Stop'

# Ubicar raiz del repositorio (dos niveles arriba de infra/e2e)
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$EnvFile  = Join-Path $RepoRoot '.env'
$ClientSecretFile = Join-Path $env:USERPROFILE 'gamerzone-e2e-cliente.txt'

if (-not (Test-Path $EnvFile)) {
    Write-Error "No se encontro .env en $RepoRoot. Copia .env.example a .env antes de ejecutar."
    exit 1
}

# Cargar .env en memoria (nunca imprimir valores)
$EnvMap = @{}
foreach ($line in Get-Content -Path $EnvFile -Encoding UTF8) {
    if ($line -match '^\s*([^#=]+?)\s*=\s*(.*)\s*$') {
        $EnvMap[$matches[1]] = $matches[2]
    }
}

$AdminEmail    = $EnvMap['BOOTSTRAP_ADMIN_EMAIL']
$AdminPassword = $EnvMap['BOOTSTRAP_ADMIN_PASSWORD']
if ([string]::IsNullOrWhiteSpace($AdminEmail) -or [string]::IsNullOrWhiteSpace($AdminPassword)) {
    Write-Error "Faltan BOOTSTRAP_ADMIN_EMAIL o BOOTSTRAP_ADMIN_PASSWORD en .env."
    exit 1
}

# Resultados acumulados
$Results = New-Object System.Collections.Generic.List[object]
function Add-Result {
    param(
        [ValidateSet('OK', 'FALLA', 'AVISO')]
        [string]$Estado,
        [string]$Paso,
        [string]$Detalle
    )
    $Results.Add([PSCustomObject]@{
        Estado  = $Estado
        Paso    = $Paso
        Detalle = $Detalle
    })
}

function New-RandomPassword {
    param([int]$Length = 20)
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    $bytes = New-Object byte[] $Length
    $rng.GetBytes($bytes)
    $rng.Dispose()
    return 'E2e' + (-join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] }))
}

function New-ValidChileanRut {
    $num = Get-Random -Minimum 10000000 -Maximum 25999999
    $s = $num.ToString()
    $sum = 0
    $mult = 2
    for ($i = $s.Length - 1; $i -ge 0; $i--) {
        $sum += ([int]::Parse($s[$i].ToString())) * $mult
        $mult = if ($mult -eq 7) { 2 } else { $mult + 1 }
    }
    $rem = 11 - ($sum % 11)
    $dv = if ($rem -eq 11) { '0' } elseif ($rem -eq 10) { 'K' } else { $rem.ToString() }
    return "$s$dv"
}

$TempDir = Join-Path $env:TEMP ("gz-e2e-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

function Invoke-Api {
    param(
        [string]$Method = 'GET',
        [string]$Path,
        [object]$BodyObj = $null,
        [string]$BearerToken = $null,
        [string]$RequestOrigin = $Origin,
        [string]$CsrfToken = $null,
        [string]$CookieJar = $null,
        [string]$MultipartFilePath = $null,
        [string]$MultipartContentType = 'image/png'
    )

    $url = "$BaseUrl$Path"
    $respBodyFile = Join-Path $TempDir ("resp-" + [guid]::NewGuid().ToString('N') + ".bin")
    $reqBodyFile  = $null

    $curlArgs = New-Object System.Collections.Generic.List[string]
    $curlArgs.Add('-sS')
    $curlArgs.Add('-X')
    $curlArgs.Add($Method)
    $curlArgs.Add('-o')
    $curlArgs.Add($respBodyFile)
    $curlArgs.Add('-w')
    $curlArgs.Add('%{http_code}|%{content_type}')

    if ($RequestOrigin) {
        $curlArgs.Add('-H')
        $curlArgs.Add("Origin: $RequestOrigin")
    }
    if ($BearerToken) {
        $curlArgs.Add('-H')
        $curlArgs.Add("Authorization: Bearer $BearerToken")
    }
    if ($CsrfToken) {
        $curlArgs.Add('-H')
        $curlArgs.Add("X-CSRF-TOKEN: $CsrfToken")
    }
    if ($CookieJar) {
        $curlArgs.Add('-b')
        $curlArgs.Add($CookieJar)
        $curlArgs.Add('-c')
        $curlArgs.Add($CookieJar)
    }

    if ($MultipartFilePath) {
        $curlArgs.Add('-F')
        $curlArgs.Add("file=@$MultipartFilePath;type=$MultipartContentType")
    } elseif ($null -ne $BodyObj) {
        $reqBodyFile = Join-Path $TempDir ("req-" + [guid]::NewGuid().ToString('N') + ".json")
        $jsonText = if ($BodyObj -is [string]) { $BodyObj } else { $BodyObj | ConvertTo-Json -Depth 10 -Compress }
        [System.IO.File]::WriteAllText($reqBodyFile, $jsonText, [System.Text.UTF8Encoding]::new($false))
        $curlArgs.Add('-H')
        $curlArgs.Add('Content-Type: application/json')
        $curlArgs.Add('--data-binary')
        $curlArgs.Add("@$reqBodyFile")
    }

    $curlArgs.Add($url)

    $meta = & curl.exe @curlArgs
    $rawBytes = if (Test-Path $respBodyFile) { [System.IO.File]::ReadAllBytes($respBodyFile) } else { [byte[]]@() }
    $rawText  = if ($rawBytes.Length -gt 0) { [System.Text.Encoding]::UTF8.GetString($rawBytes) } else { '' }

    Remove-Item $respBodyFile -Force -ErrorAction SilentlyContinue
    if ($reqBodyFile) { Remove-Item $reqBodyFile -Force -ErrorAction SilentlyContinue }

    $parts = ($meta -split '\|', 2)
    $status = [int]$parts[0]
    $ct = if ($parts.Length -gt 1) { $parts[1] } else { '' }
    $parsed = $null
    if ($rawText -and ($rawText.TrimStart().StartsWith('{') -or $rawText.TrimStart().StartsWith('['))) {
        try { $parsed = $rawText | ConvertFrom-Json } catch { $parsed = $null }
    }

    return [PSCustomObject]@{
        Status      = $status
        ContentType = $ct
        Text        = $rawText
        Bytes       = $rawBytes
        Json        = $parsed
    }
}

function Invoke-ApiWithHeaders {
    param(
        [string]$Method = 'POST',
        [string]$Path,
        [object]$BodyObj = $null,
        [string]$BearerToken = $null,
        [hashtable]$ExtraHeaders = @{},
        [string]$RequestOrigin = $Origin
    )

    $url = "$BaseUrl$Path"
    $respBodyFile = Join-Path $TempDir ("resp-" + [guid]::NewGuid().ToString('N') + ".bin")
    $reqBodyFile  = $null

    $curlArgs = New-Object System.Collections.Generic.List[string]
    $curlArgs.Add('-sS')
    $curlArgs.Add('-X')
    $curlArgs.Add($Method)
    $curlArgs.Add('-o')
    $curlArgs.Add($respBodyFile)
    $curlArgs.Add('-w')
    $curlArgs.Add('%{http_code}|%{content_type}')

    if ($RequestOrigin) {
        $curlArgs.Add('-H')
        $curlArgs.Add("Origin: $RequestOrigin")
    }
    if ($BearerToken) {
        $curlArgs.Add('-H')
        $curlArgs.Add("Authorization: Bearer $BearerToken")
    }
    foreach ($k in $ExtraHeaders.Keys) {
        $curlArgs.Add('-H')
        $curlArgs.Add("${k}: $($ExtraHeaders[$k])")
    }

    if ($null -ne $BodyObj) {
        $reqBodyFile = Join-Path $TempDir ("req-" + [guid]::NewGuid().ToString('N') + ".json")
        $jsonText = if ($BodyObj -is [string]) { $BodyObj } else { $BodyObj | ConvertTo-Json -Depth 10 -Compress }
        [System.IO.File]::WriteAllText($reqBodyFile, $jsonText, [System.Text.UTF8Encoding]::new($false))
        $curlArgs.Add('-H')
        $curlArgs.Add('Content-Type: application/json')
        $curlArgs.Add('--data-binary')
        $curlArgs.Add("@$reqBodyFile")
    }

    $curlArgs.Add($url)

    $meta = & curl.exe @curlArgs
    $rawBytes = if (Test-Path $respBodyFile) { [System.IO.File]::ReadAllBytes($respBodyFile) } else { [byte[]]@() }
    $rawText  = if ($rawBytes.Length -gt 0) { [System.Text.Encoding]::UTF8.GetString($rawBytes) } else { '' }

    Remove-Item $respBodyFile -Force -ErrorAction SilentlyContinue
    if ($reqBodyFile) { Remove-Item $reqBodyFile -Force -ErrorAction SilentlyContinue }

    $parts = ($meta -split '\|', 2)
    $status = [int]$parts[0]
    $ct = if ($parts.Length -gt 1) { $parts[1] } else { '' }
    $parsed = $null
    if ($rawText -and ($rawText.TrimStart().StartsWith('{') -or $rawText.TrimStart().StartsWith('['))) {
        try { $parsed = $rawText | ConvertFrom-Json } catch { $parsed = $null }
    }

    return [PSCustomObject]@{
        Status      = $status
        ContentType = $ct
        Text        = $rawText
        Bytes       = $rawBytes
        Json        = $parsed
    }
}

function Get-CsrfToken {
    param([string]$CookieJar)
    $r = Invoke-Api -Method 'GET' -Path '/api/v1/auth/csrf' -CookieJar $CookieJar
    if ($r.Status -ne 200 -or -not $r.Json -or -not $r.Json.token) {
        return $null
    }
    return $r.Json.token
}

$ClientCookies = Join-Path $TempDir 'client-cookies.txt'
$AdminCookies  = Join-Path $TempDir 'admin-cookies.txt'

try {
    # =========================================================================
    # 1. PUBLICO (ms-catalogo)
    # =========================================================================
    $firstProductId = $null
    $rProdList = Invoke-Api -Method 'GET' -Path '/api/v1/products'
    if ($rProdList.Status -eq 200 -and $rProdList.Json -and $rProdList.Json.totalElements -ge 6) {
        $firstProductId = $rProdList.Json.content[0].id
        Add-Result 'OK' '1.1 GET /api/v1/products' "HTTP 200, totalElements=$($rProdList.Json.totalElements) (>= 6)"
    } else {
        Add-Result 'FALLA' '1.1 GET /api/v1/products' "Esperado 200 y >= 6 productos; obtenido HTTP $($rProdList.Status)"
    }

    if ($firstProductId) {
        $rProdDetail = Invoke-Api -Method 'GET' -Path "/api/v1/products/$firstProductId"
        if ($rProdDetail.Status -eq 200 -and $rProdDetail.Json.id -eq $firstProductId) {
            Add-Result 'OK' '1.2 GET /api/v1/products/{id}' "HTTP 200, titulo=$($rProdDetail.Json.titulo)"
        } else {
            Add-Result 'FALLA' '1.2 GET /api/v1/products/{id}' "Esperado 200; obtenido HTTP $($rProdDetail.Status)"
        }
    } else {
        Add-Result 'FALLA' '1.2 GET /api/v1/products/{id}' 'No hubo productId disponible desde 1.1'
    }

    $rProd404 = Invoke-Api -Method 'GET' -Path '/api/v1/products/00000000-0000-4000-8000-000000000000'
    if ($rProd404.Status -eq 404) {
        Add-Result 'OK' '1.3 GET /api/v1/products/{inexistente}' 'HTTP 404'
    } else {
        Add-Result 'FALLA' '1.3 GET /api/v1/products/{inexistente}' "Esperado 404; obtenido HTTP $($rProd404.Status)"
    }

    # =========================================================================
    # 2. CLIENTE (ms-auth: CSRF -> register o login 409 -> me -> refresh -> logout -> login)
    # =========================================================================
    $clientEmail = 'e2e.cliente@duoc.cl'
    $clientPassword = $null
    if (Test-Path $ClientSecretFile) {
        $saved = (Get-Content -Path $ClientSecretFile -Raw -Encoding UTF8).Trim()
        if ($saved.Length -ge 12) { $clientPassword = $saved }
    }
    if (-not $clientPassword) {
        $clientPassword = New-RandomPassword -Length 20
    }

    $clientToken = $null
    $csrf1 = Get-CsrfToken -CookieJar $ClientCookies
    if (-not $csrf1) {
        Add-Result 'FALLA' '2.1 Cliente CSRF + register/login' 'No se pudo obtener token CSRF'
    } else {
        $regBody = @{
            rut       = New-ValidChileanRut
            nombre    = 'Cliente'
            apellidos = 'E2E Prueba'
            correo    = $clientEmail
            password  = $clientPassword
            region    = 'metropolitana'
            comuna    = 'Santiago Centro'
            direccion = 'Av. Prueba E2E 123'
        }
        $rReg = Invoke-Api -Method 'POST' -Path '/api/v1/auth/register' -BodyObj $regBody -CsrfToken $csrf1 -CookieJar $ClientCookies
        if ($rReg.Status -eq 201 -and $rReg.Json.accessToken) {
            [System.IO.File]::WriteAllText($ClientSecretFile, $clientPassword, [System.Text.UTF8Encoding]::new($false))
            $clientToken = $rReg.Json.accessToken
            Add-Result 'OK' '2.1 Cliente register' 'HTTP 201 (usuario creado y clave guardada fuera del repo)'
        } elseif ($rReg.Status -eq 409) {
            $csrfLogin = Get-CsrfToken -CookieJar $ClientCookies
            $rCliLogin = Invoke-Api -Method 'POST' -Path '/api/v1/auth/login' -BodyObj @{ correo = $clientEmail; password = $clientPassword } -CsrfToken $csrfLogin -CookieJar $ClientCookies
            if ($rCliLogin.Status -eq 200 -and $rCliLogin.Json.accessToken) {
                $clientToken = $rCliLogin.Json.accessToken
                Add-Result 'OK' '2.1 Cliente register(409) -> login' 'Usuario ya existia (409); login HTTP 200 OK'
            } elseif ($rCliLogin.Status -eq 429) {
                Add-Result 'AVISO' '2.1 Cliente login tras 409' 'HTTP 429 por limite de 10/min en POST /api/v1/auth/login'
            } else {
                Add-Result 'FALLA' '2.1 Cliente login tras 409' "Esperado 200; obtenido HTTP $($rCliLogin.Status)"
            }
        } elseif ($rReg.Status -eq 429) {
            Add-Result 'AVISO' '2.1 Cliente register' 'HTTP 429 por limite de 5/hora en POST /api/v1/auth/register; se intenta login'
            $csrfLogin = Get-CsrfToken -CookieJar $ClientCookies
            $rCliLogin = Invoke-Api -Method 'POST' -Path '/api/v1/auth/login' -BodyObj @{ correo = $clientEmail; password = $clientPassword } -CsrfToken $csrfLogin -CookieJar $ClientCookies
            if ($rCliLogin.Status -eq 200 -and $rCliLogin.Json.accessToken) {
                $clientToken = $rCliLogin.Json.accessToken
                Add-Result 'OK' '2.1b Cliente login fallback' 'HTTP 200'
            } elseif ($rCliLogin.Status -eq 429) {
                Add-Result 'AVISO' '2.1b Cliente login fallback' 'HTTP 429 por limite de 10/min en login'
            } else {
                Add-Result 'FALLA' '2.1b Cliente login fallback' "Esperado 200; obtenido HTTP $($rCliLogin.Status)"
            }
        } else {
            Add-Result 'FALLA' '2.1 Cliente register' "Esperado 201 o 409; obtenido HTTP $($rReg.Status)"
        }
    }

    if ($clientToken) {
        $rMe = Invoke-Api -Method 'GET' -Path '/api/v1/auth/me' -BearerToken $clientToken
        if ($rMe.Status -eq 200 -and $rMe.Json.correo -eq $clientEmail) {
            Add-Result 'OK' '2.2 GET /api/v1/auth/me' "HTTP 200, correo=$($rMe.Json.correo)"
        } else {
            Add-Result 'FALLA' '2.2 GET /api/v1/auth/me' "Esperado 200; obtenido HTTP $($rMe.Status)"
        }

        $csrfRef = Get-CsrfToken -CookieJar $ClientCookies
        $rRef = Invoke-Api -Method 'POST' -Path '/api/v1/auth/refresh' -CsrfToken $csrfRef -CookieJar $ClientCookies
        if ($rRef.Status -eq 200 -and $rRef.Json.accessToken) {
            $clientToken = $rRef.Json.accessToken
            Add-Result 'OK' '2.3 POST /api/v1/auth/refresh' 'HTTP 200 (sesion rotada)'
        } elseif ($rRef.Status -eq 429) {
            Add-Result 'AVISO' '2.3 POST /api/v1/auth/refresh' 'HTTP 429 por limite de 10/min en refresh'
        } else {
            Add-Result 'FALLA' '2.3 POST /api/v1/auth/refresh' "Esperado 200; obtenido HTTP $($rRef.Status)"
        }

        $csrfOut = Get-CsrfToken -CookieJar $ClientCookies
        $rOut = Invoke-Api -Method 'POST' -Path '/api/v1/auth/logout' -CsrfToken $csrfOut -CookieJar $ClientCookies
        if ($rOut.Status -eq 204) {
            Add-Result 'OK' '2.4 POST /api/v1/auth/logout' 'HTTP 204'
        } else {
            Add-Result 'FALLA' '2.4 POST /api/v1/auth/logout' "Esperado 204; obtenido HTTP $($rOut.Status)"
        }

        $csrfIn2 = Get-CsrfToken -CookieJar $ClientCookies
        $rIn2 = Invoke-Api -Method 'POST' -Path '/api/v1/auth/login' -BodyObj @{ correo = $clientEmail; password = $clientPassword } -CsrfToken $csrfIn2 -CookieJar $ClientCookies
        if ($rIn2.Status -eq 200 -and $rIn2.Json.accessToken) {
            $clientToken = $rIn2.Json.accessToken
            Add-Result 'OK' '2.5 POST /api/v1/auth/login (re-ingreso)' 'HTTP 200'
        } elseif ($rIn2.Status -eq 429) {
            Add-Result 'AVISO' '2.5 POST /api/v1/auth/login (re-ingreso)' 'HTTP 429 por limite de 10/min en login'
        } else {
            Add-Result 'FALLA' '2.5 POST /api/v1/auth/login (re-ingreso)' "Esperado 200; obtenido HTTP $($rIn2.Status)"
        }
    } else {
        Add-Result 'AVISO' '2.2-2.5 Flujo cliente' 'Omitido porque no se obtuvo token de cliente'
    }

    # =========================================================================
    # 3. CARRITO (ms-carrito)
    # =========================================================================
    $quoteVersion = $null
    $quoteToken   = $null
    if ($clientToken -and $firstProductId) {
        $rAdd = Invoke-Api -Method 'POST' -Path '/api/v1/cart/items' -BearerToken $clientToken -BodyObj @{
            productId = $firstProductId
            quantity  = 1
        }
        if ($rAdd.Status -eq 201 -and $rAdd.Json.productId -eq $firstProductId) {
            Add-Result 'OK' '3.1 POST /api/v1/cart/items' "HTTP 201, productId=$($rAdd.Json.productId)"
        } else {
            Add-Result 'FALLA' '3.1 POST /api/v1/cart/items' "Esperado 201; obtenido HTTP $($rAdd.Status)"
        }

        $rPatch = Invoke-Api -Method 'PATCH' -Path "/api/v1/cart/items/$firstProductId" -BearerToken $clientToken -BodyObj @{
            quantity = 2
        }
        if ($rPatch.Status -eq 200 -and $rPatch.Json.cantidad -eq 2) {
            Add-Result 'OK' '3.2 PATCH /api/v1/cart/items/{productId}' 'HTTP 200, cantidad=2'
        } else {
            Add-Result 'FALLA' '3.2 PATCH /api/v1/cart/items/{productId}' "Esperado 200 cantidad=2; obtenido HTTP $($rPatch.Status)"
        }

        $rCoupon = Invoke-Api -Method 'PUT' -Path '/api/v1/cart/coupon' -BearerToken $clientToken -BodyObj @{
            code = 'GAMER10'
        }
        if ($rCoupon.Status -eq 200 -and $rCoupon.Json.code -eq 'GAMER10') {
            Add-Result 'OK' '3.3 PUT /api/v1/cart/coupon (GAMER10)' "HTTP 200, discount=$($rCoupon.Json.discount)"
        } else {
            Add-Result 'FALLA' '3.3 PUT /api/v1/cart/coupon (GAMER10)' "Esperado 200; obtenido HTTP $($rCoupon.Status)"
        }

        $rCartGet = Invoke-Api -Method 'GET' -Path '/api/v1/cart' -BearerToken $clientToken
        if ($rCartGet.Status -eq 200 -and $rCartGet.Json.discountAmount -gt 0 -and $rCartGet.Json.items[0].productId -eq $firstProductId) {
            Add-Result 'OK' '3.4 GET /api/v1/cart' "HTTP 200, discountAmount=$($rCartGet.Json.discountAmount), total=$($rCartGet.Json.total)"
        } else {
            Add-Result 'FALLA' '3.4 GET /api/v1/cart' "Esperado 200 con discountAmount>0 y productId; obtenido HTTP $($rCartGet.Status)"
        }

        $rQuote = Invoke-Api -Method 'POST' -Path '/api/v1/cart/quotes' -BearerToken $clientToken
        if ($rQuote.Status -eq 200 -and $rQuote.Json.priceQuoteToken) {
            $quoteVersion = $rQuote.Json.cartVersion
            $quoteToken   = $rQuote.Json.priceQuoteToken
            Add-Result 'OK' '3.5 POST /api/v1/cart/quotes' "HTTP 200, cartVersion=$quoteVersion"
        } else {
            Add-Result 'FALLA' '3.5 POST /api/v1/cart/quotes' "Esperado 200; obtenido HTTP $($rQuote.Status)"
        }
    } else {
        Add-Result 'AVISO' '3.x Flujo carrito' 'Omitido por falta de token de cliente o producto'
    }

    # =========================================================================
    # 4. PEDIDO (ms-pedido: POST /orders + reintento idempotente + GET /orders/me)
    # =========================================================================
    if ($clientToken -and $quoteToken) {
        $idempKey = [guid]::NewGuid().ToString().ToLowerInvariant()
        $orderBody = @{
            cartVersion     = $quoteVersion
            priceQuoteToken = $quoteToken
        }
        $rOrder1 = Invoke-ApiWithHeaders -Method 'POST' -Path '/api/v1/orders' -BearerToken $clientToken -BodyObj $orderBody -ExtraHeaders @{ 'Idempotency-Key' = $idempKey }
        $orderId1 = $null
        if ($rOrder1.Status -eq 201 -and $rOrder1.Json.id) {
            $orderId1 = $rOrder1.Json.id
            Add-Result 'OK' '4.1 POST /api/v1/orders' "HTTP 201, id=$orderId1, total=$($rOrder1.Json.total)"
        } else {
            Add-Result 'FALLA' '4.1 POST /api/v1/orders' "Esperado 201; obtenido HTTP $($rOrder1.Status) $($rOrder1.Text)"
        }

        if ($orderId1) {
            # Segun PedidoController.create + PedidoService.replay + CartReservationService.complete,
            # repetir con misma Idempotency-Key, cartVersion y priceQuoteToken devuelve 201 con el mismo id.
            $rOrder2 = Invoke-ApiWithHeaders -Method 'POST' -Path '/api/v1/orders' -BearerToken $clientToken -BodyObj $orderBody -ExtraHeaders @{ 'Idempotency-Key' = $idempKey }
            if ($rOrder2.Status -eq 201 -and $rOrder2.Json.id -eq $orderId1) {
                Add-Result 'OK' '4.2 POST /api/v1/orders (replay misma key)' "HTTP 201, mismo id=$orderId1 (idempotente)"
            } else {
                Add-Result 'FALLA' '4.2 POST /api/v1/orders (replay misma key)' "Esperado 201 con id=$orderId1; obtenido HTTP $($rOrder2.Status) id=$($rOrder2.Json.id)"
            }

            $rOrdersMe = Invoke-Api -Method 'GET' -Path '/api/v1/orders/me' -BearerToken $clientToken
            $found = $false
            if ($rOrdersMe.Status -eq 200 -and $rOrdersMe.Json.content) {
                $found = @($rOrdersMe.Json.content | Where-Object { $_.id -eq $orderId1 }).Count -gt 0
            }
            if ($found) {
                Add-Result 'OK' '4.3 GET /api/v1/orders/me' "HTTP 200, contiene pedido $orderId1"
            } else {
                Add-Result 'FALLA' '4.3 GET /api/v1/orders/me' "Esperado 200 con pedido $orderId1; obtenido HTTP $($rOrdersMe.Status)"
            }
        }
    } else {
        Add-Result 'AVISO' '4.x Flujo pedido' 'Omitido por falta de cotizacion previa'
    }

    # =========================================================================
    # 5. CONTACTO (ms-contacto)
    # =========================================================================
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $rContact = Invoke-Api -Method 'POST' -Path '/api/v1/contact-messages' -BodyObj @{
        nombre  = 'Cliente E2E'
        correo  = $clientEmail
        asunto  = "Consulta E2E $stamp"
        mensaje = "Mensaje automatico de prueba E2E generado el $stamp."
    }
    if ($rContact.Status -eq 201 -and $rContact.Json.id) {
        Add-Result 'OK' '5.1 POST /api/v1/contact-messages' "HTTP 201, id=$($rContact.Json.id)"
    } elseif ($rContact.Status -eq 429) {
        Add-Result 'AVISO' '5.1 POST /api/v1/contact-messages' 'HTTP 429 por limite de 5/hora en gateway o duplicado reciente'
    } else {
        Add-Result 'FALLA' '5.1 POST /api/v1/contact-messages' "Esperado 201 (o 429); obtenido HTTP $($rContact.Status)"
    }

    # =========================================================================
    # 6. ADMIN (login, users, media PNG, crear/ver/editar/archivar producto, orders, contact)
    # =========================================================================
    $adminToken = $null
    $csrfAdm = Get-CsrfToken -CookieJar $AdminCookies
    if ($csrfAdm) {
        $rAdmLogin = Invoke-Api -Method 'POST' -Path '/api/v1/auth/login' -BodyObj @{
            correo   = $AdminEmail
            password = $AdminPassword
        } -CsrfToken $csrfAdm -CookieJar $AdminCookies
        if ($rAdmLogin.Status -eq 200 -and $rAdmLogin.Json.accessToken) {
            $adminToken = $rAdmLogin.Json.accessToken
            Add-Result 'OK' '6.1 Admin login' 'HTTP 200'
        } elseif ($rAdmLogin.Status -eq 429) {
            Add-Result 'AVISO' '6.1 Admin login' 'HTTP 429 por limite de 10/min en POST /api/v1/auth/login'
        } else {
            Add-Result 'FALLA' '6.1 Admin login' "Esperado 200; obtenido HTTP $($rAdmLogin.Status)"
        }
    } else {
        Add-Result 'FALLA' '6.1 Admin login' 'No se pudo obtener token CSRF para admin'
    }

    if ($adminToken) {
        $rAdmUsers = Invoke-Api -Method 'GET' -Path '/api/v1/admin/users' -BearerToken $adminToken
        if ($rAdmUsers.Status -eq 200) {
            Add-Result 'OK' '6.2 GET /api/v1/admin/users' "HTTP 200, totalElements=$($rAdmUsers.Json.totalElements)"
        } else {
            Add-Result 'FALLA' '6.2 GET /api/v1/admin/users' "Esperado 200; obtenido HTTP $($rAdmUsers.Status)"
        }

        # Subir PNG real de 1x1 generado en memoria
        $pngBytes = [byte[]]@(
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
            0x42, 0x60, 0x82
        )
        $pngFile = Join-Path $TempDir 'e2e-cover.png'
        [System.IO.File]::WriteAllBytes($pngFile, $pngBytes)

        $uploadedRuta = $null
        $rMedia = Invoke-Api -Method 'POST' -Path '/api/v1/admin/products/media' -BearerToken $adminToken -MultipartFilePath $pngFile -MultipartContentType 'image/png'
        if ($rMedia.Status -eq 201 -and $rMedia.Json.ruta -match '^media/[0-9a-f-]+\.png$') {
            $uploadedRuta = $rMedia.Json.ruta
            Add-Result 'OK' '6.3 POST /api/v1/admin/products/media' "HTTP 201, ruta=$uploadedRuta"
        } else {
            Add-Result 'FALLA' '6.3 POST /api/v1/admin/products/media' "Esperado 201; obtenido HTTP $($rMedia.Status)"
        }

        if ($uploadedRuta) {
            $rGetMedia = Invoke-Api -Method 'GET' -Path "/api/v1/products/$uploadedRuta"
            if ($rGetMedia.Status -eq 200 -and $rGetMedia.ContentType -like 'image/png*') {
                Add-Result 'OK' '6.4 GET /api/v1/products/media/{archivo}' "HTTP 200, Content-Type=$($rGetMedia.ContentType)"
            } else {
                Add-Result 'FALLA' '6.4 GET /api/v1/products/media/{archivo}' "Esperado 200 image/png; obtenido HTTP $($rGetMedia.Status)"
            }

            $e2eTitle = "E2E $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
            $prodPayload = @{
                titulo           = $e2eTitle
                precio           = 19990
                categoria        = 'Accion E2E'
                imagen           = $uploadedRuta
                descripcionCorta = 'Producto temporal creado por prueba E2E.'
                descripcion      = '<p>Descripcion de prueba E2E.</p>'
                video            = $null
                galeria          = @($uploadedRuta)
                detalles         = @{
                    desarrollador    = 'GamerZone E2E Studio'
                    editor           = 'GamerZone E2E Publisher'
                    fechaLanzamiento = (Get-Date -Format 'yyyy-MM-dd')
                    modos            = @('Un jugador')
                    idiomas          = @('Espanol')
                }
                requisitos       = @{
                    minimos      = @{
                        so             = 'Windows 10'
                        procesador     = 'Intel i5'
                        memoria        = '8 GB RAM'
                        graficos       = 'GTX 1060'
                        directx        = 'Version 12'
                        almacenamiento = '10 GB'
                    }
                    recomendados = @{
                        so             = 'Windows 11'
                        procesador     = 'Intel i7'
                        memoria        = '16 GB RAM'
                        graficos       = 'RTX 2060'
                        directx        = 'Version 12'
                        almacenamiento = '10 GB SSD'
                    }
                }
            }

            $rCreateProd = Invoke-Api -Method 'POST' -Path '/api/v1/admin/products' -BearerToken $adminToken -BodyObj $prodPayload
            $e2eProdId = $null
            if ($rCreateProd.Status -eq 201 -and $rCreateProd.Json.id) {
                $e2eProdId = $rCreateProd.Json.id
                Add-Result 'OK' '6.5 POST /api/v1/admin/products' "HTTP 201, id=$e2eProdId"
            } else {
                Add-Result 'FALLA' '6.5 POST /api/v1/admin/products' "Esperado 201; obtenido HTTP $($rCreateProd.Status) $($rCreateProd.Text)"
            }

            if ($e2eProdId) {
                $rPubGet = Invoke-Api -Method 'GET' -Path "/api/v1/products/$e2eProdId"
                if ($rPubGet.Status -eq 200 -and $rPubGet.Json.titulo -eq $e2eTitle) {
                    Add-Result 'OK' '6.6 GET publico del juego E2E' "HTTP 200, imagen=$($rPubGet.Json.imagen)"
                } else {
                    Add-Result 'FALLA' '6.6 GET publico del juego E2E' "Esperado 200; obtenido HTTP $($rPubGet.Status)"
                }

                $prodPayload.titulo = "$e2eTitle (Editado)"
                $prodPayload.precio = 24990
                $rEditProd = Invoke-Api -Method 'PUT' -Path "/api/v1/admin/products/$e2eProdId" -BearerToken $adminToken -BodyObj $prodPayload
                if ($rEditProd.Status -eq 200 -and $rEditProd.Json.precio -eq 24990) {
                    Add-Result 'OK' '6.7 PUT /api/v1/admin/products/{id}' 'HTTP 200, precio actualizado a 24990'
                } else {
                    Add-Result 'FALLA' '6.7 PUT /api/v1/admin/products/{id}' "Esperado 200; obtenido HTTP $($rEditProd.Status)"
                }

                $rArchive = Invoke-Api -Method 'DELETE' -Path "/api/v1/admin/products/$e2eProdId" -BearerToken $adminToken
                if ($rArchive.Status -eq 204) {
                    Add-Result 'OK' '6.8 DELETE /api/v1/admin/products/{id} (archivar)' 'HTTP 204'
                } else {
                    Add-Result 'FALLA' '6.8 DELETE /api/v1/admin/products/{id} (archivar)' "Esperado 204; obtenido HTTP $($rArchive.Status)"
                }

                $rAfterArchive = Invoke-Api -Method 'GET' -Path "/api/v1/products/$e2eProdId"
                if ($rAfterArchive.Status -eq 404) {
                    Add-Result 'OK' '6.9 GET publico tras archivar' 'HTTP 404 (archivado no visible)'
                } else {
                    Add-Result 'FALLA' '6.9 GET publico tras archivar' "Esperado 404; obtenido HTTP $($rAfterArchive.Status)"
                }
            }
        }

        $rAdmOrders = Invoke-Api -Method 'GET' -Path '/api/v1/admin/orders' -BearerToken $adminToken
        if ($rAdmOrders.Status -eq 200) {
            Add-Result 'OK' '6.10 GET /api/v1/admin/orders' "HTTP 200, totalElements=$($rAdmOrders.Json.totalElements)"
        } else {
            Add-Result 'FALLA' '6.10 GET /api/v1/admin/orders' "Esperado 200; obtenido HTTP $($rAdmOrders.Status)"
        }

        $rAdmContact = Invoke-Api -Method 'GET' -Path '/api/v1/admin/contact-messages' -BearerToken $adminToken
        if ($rAdmContact.Status -eq 200) {
            Add-Result 'OK' '6.11 GET /api/v1/admin/contact-messages' "HTTP 200, totalElements=$($rAdmContact.Json.totalElements)"
        } else {
            Add-Result 'FALLA' '6.11 GET /api/v1/admin/contact-messages' "Esperado 200; obtenido HTTP $($rAdmContact.Status)"
        }
    } else {
        Add-Result 'AVISO' '6.2-6.11 Flujo admin' 'Omitido porque no se obtuvo token admin'
    }

    # =========================================================================
    # 7. SEGURIDAD
    # =========================================================================
    $rCart401 = Invoke-Api -Method 'GET' -Path '/api/v1/cart'
    if ($rCart401.Status -eq 401) {
        Add-Result 'OK' '7.1 GET /api/v1/cart sin token' 'HTTP 401'
    } else {
        Add-Result 'FALLA' '7.1 GET /api/v1/cart sin token' "Esperado 401; obtenido HTTP $($rCart401.Status)"
    }

    if ($clientToken) {
        $rAdm403 = Invoke-Api -Method 'GET' -Path '/api/v1/admin/products' -BearerToken $clientToken
        if ($rAdm403.Status -eq 403) {
            Add-Result 'OK' '7.2 GET /api/v1/admin/products con token cliente' 'HTTP 403'
        } else {
            Add-Result 'FALLA' '7.2 GET /api/v1/admin/products con token cliente' "Esperado 403; obtenido HTTP $($rAdm403.Status)"
        }
    } else {
        Add-Result 'AVISO' '7.2 GET /api/v1/admin/products con token cliente' 'Omitido porque no hubo token de cliente'
    }

    $evilCookies = Join-Path $TempDir 'evil-cookies.txt'
    $csrfEvil = Get-CsrfToken -CookieJar $evilCookies
    $rEvil = Invoke-Api -Method 'POST' -Path '/api/v1/auth/login' -BodyObj @{
        correo   = $AdminEmail
        password = $AdminPassword
    } -RequestOrigin 'http://evil.example' -CsrfToken $csrfEvil -CookieJar $evilCookies
    if ($rEvil.Status -eq 403) {
        Add-Result 'OK' '7.3 POST /api/v1/auth/login Origin evil.example' 'HTTP 403'
    } elseif ($rEvil.Status -eq 429) {
        Add-Result 'AVISO' '7.3 POST /api/v1/auth/login Origin evil.example' 'HTTP 429 por limite de 10/min en login'
    } else {
        Add-Result 'FALLA' '7.3 POST /api/v1/auth/login Origin evil.example' "Esperado 403; obtenido HTTP $($rEvil.Status)"
    }
}
finally {
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
}

# =========================================================================
# RESUMEN FINAL
# =========================================================================
Write-Output ''
Write-Output '=== RESULTADO E2E GAMERZONE (GATEWAY http://localhost:8080) ==='
$Results | Format-Table -AutoSize | Out-String | Write-Output

$okCount    = @($Results | Where-Object { $_.Estado -eq 'OK' }).Count
$avisoCount = @($Results | Where-Object { $_.Estado -eq 'AVISO' }).Count
$fallaCount = @($Results | Where-Object { $_.Estado -eq 'FALLA' }).Count

Write-Output "== Resumen: $okCount OK, $avisoCount AVISO, $fallaCount FALLA =="
if ($fallaCount -gt 0) {
    exit 1
}
exit 0
