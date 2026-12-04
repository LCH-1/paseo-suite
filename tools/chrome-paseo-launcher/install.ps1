$ErrorActionPreference = 'Stop'

$install = Join-Path $env:LOCALAPPDATA 'Programs\Paseo-Chrome-Launcher'
$extension = Join-Path $install 'extension'
$hostName = 'ee.ade.hnd.paseo_launcher'
$extensionId = 'dbjofclabbehjkkpnichmcpmohnngcio'
$hostFile = Join-Path $install 'host.json'
$hostExe = Join-Path $install 'PaseoLauncher.exe'
$registry = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$hostName"
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$compiler = Join-Path $framework 'csc.exe'

if (Test-Path -LiteralPath $registry) {
    $existing = (Get-Item -LiteralPath $registry).GetValue('')
    if ($existing -ne $hostFile) {
        throw 'Chrome already has a different Paseo launcher registration.'
    }
}

New-Item -ItemType Directory -Force -Path $install, $extension | Out-Null
$build = Join-Path $install "$([guid]::NewGuid()).exe"
try {
    & $compiler /nologo /optimize+ /target:winexe "/reference:$framework\System.Web.Extensions.dll" "/out:$build" "$PSScriptRoot\PaseoLauncher.cs"
    if ($LASTEXITCODE -ne 0) { throw 'Paseo launcher build failed.' }
    Move-Item -LiteralPath $build -Destination $hostExe -Force
} finally {
    if (Test-Path -LiteralPath $build) { Remove-Item -LiteralPath $build -Force }
}

foreach ($file in 'manifest.json', 'background.js', 'rules.json', 'launcher.js') {
    Copy-Item -LiteralPath (Join-Path "$PSScriptRoot\extension" $file) -Destination $extension -Force
}

$manifest = @{
    name = $hostName
    description = 'Paseo launcher for Chrome'
    path = $hostExe
    type = 'stdio'
    allowed_origins = @("chrome-extension://$extensionId/")
} | ConvertTo-Json
[IO.File]::WriteAllText($hostFile, $manifest, [Text.UTF8Encoding]::new($false))
New-Item -Path $registry -Force | Out-Null
Set-Item -LiteralPath $registry -Value $hostFile
[pscustomobject]@{ Extension = $extension; HostManifest = $hostFile; ExtensionId = $extensionId }
