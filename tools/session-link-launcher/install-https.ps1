$ErrorActionPreference = 'Stop'

$appName = 'Paseo Session Links'
$progId = 'PaseoSuite.SessionLink.Https'
$settings = 'Software\PaseoSuite\SessionLinks'
$capabilities = "$settings\Capabilities"
$program = Join-Path $env:LOCALAPPDATA 'Programs/Paseo-Session-Link'
$executable = Join-Path $program 'HttpsLinkRouter.exe'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$choicePath = 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice'
$chosen = Get-ItemPropertyValue -LiteralPath $choicePath -Name 'ProgId'
$user = [Microsoft.Win32.Registry]::CurrentUser

$browserId = $chosen
if ($chosen -eq $progId) {
    $oldSettings = $user.OpenSubKey($settings)
    try {
        $browserId = if ($oldSettings) { $oldSettings.GetValue('BrowserProgId', 'ChromeHTML') } else { 'ChromeHTML' }
    } finally {
        if ($oldSettings) { $oldSettings.Dispose() }
    }
}

$browserNames = @{ ChromeHTML = 'chrome.exe'; MSEdgeHTM = 'msedge.exe' }
if (!$browserId -or !$browserNames.ContainsKey($browserId)) {
    throw 'Installation requires Google Chrome or Microsoft Edge as the current HTTPS browser.'
}
$browserKey = Get-Item -LiteralPath "Registry::HKEY_CLASSES_ROOT\$browserId\shell\open\command"
$browserCommand = $browserKey.GetValue('')
$browser = [regex]::Match($browserCommand, '^"([^"]+)"').Groups[1].Value
if (!$browser -or (Split-Path -Leaf $browser) -ne $browserNames[$browserId] -or
    !(Test-Path -LiteralPath $browser -PathType Leaf) -or $browserCommand -notmatch '--single-argument') {
    throw 'The HTTPS browser command could not be verified.'
}

$protocol = 'Registry::HKEY_CLASSES_ROOT\paseo\shell\open\command'
if (!(Test-Path -LiteralPath $protocol)) {
    throw 'The Paseo URL protocol is not registered.'
}

$openCommand = '"' + $executable + '" --open-https %1'
$commandKey = "Software\Classes\$progId\shell\open\command"
$existing = $user.OpenSubKey($commandKey)
if ($existing) {
    try {
        if ($existing.GetValue('') -ne $openCommand) {
            throw 'A different Paseo HTTPS link handler is registered.'
        }
    } finally { $existing.Dispose() }
}

New-Item -ItemType Directory -Path $program -Force | Out-Null
$build = Join-Path $program ("https-build-" + [guid]::NewGuid() + ".exe")
try {
    & $compiler /nologo /codepage:65001 /optimize+ /target:winexe /main:HttpsLinkRouter /reference:System.Windows.Forms.dll /reference:System.Web.dll "/out:$build" (Join-Path $PSScriptRoot 'PaseoLink.cs') (Join-Path $PSScriptRoot 'HttpsLinkRouter.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Paseo HTTPS link handler build failed.' }
    Move-Item -LiteralPath $build -Destination $executable -Force
} finally {
    if (Test-Path -LiteralPath $build) { Remove-Item -LiteralPath $build }
}

function Set-RegistrationValue($path, $name, $value) {
    $key = $user.CreateSubKey($path)
    try { $key.SetValue($name, $value, [Microsoft.Win32.RegistryValueKind]::String) }
    finally { $key.Dispose() }
}

Set-RegistrationValue "Software\Classes\$progId" '' $appName
Set-RegistrationValue "Software\Classes\$progId" 'URL Protocol' ''
Set-RegistrationValue $commandKey '' $openCommand
Set-RegistrationValue $settings 'BrowserProgId' $browserId
Set-RegistrationValue $capabilities 'ApplicationName' $appName
Set-RegistrationValue $capabilities 'ApplicationDescription' 'Open Paseo session links in Paseo and other HTTPS links in the browser.'
Set-RegistrationValue "$capabilities\URLAssociations" 'https' $progId
Set-RegistrationValue 'Software\RegisteredApplications' $appName $capabilities

$settingsUri = 'ms-settings:defaultapps?registeredAppUser=' + [uri]::EscapeDataString($appName)
[pscustomobject]@{
    Executable = $executable
    Name = $appName
    Settings = $settingsUri
    BrowserProgId = $browserId
    CurrentHttps = Get-ItemPropertyValue -LiteralPath $choicePath -Name 'ProgId'
}
