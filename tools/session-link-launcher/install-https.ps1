$ErrorActionPreference = 'Stop'

$appName = 'Paseo Session Links'
$progId = 'PaseoSuite.SessionLink.Https'
$capabilities = 'Software\PaseoSuite\SessionLinks\Capabilities'
$program = Join-Path $env:LOCALAPPDATA 'Programs/Paseo-Session-Link'
$executable = Join-Path $program 'HttpsLinkRouter.exe'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$choicePath = 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice'
$chosen = Get-ItemPropertyValue -LiteralPath $choicePath -Name 'ProgId'
$user = [Microsoft.Win32.Registry]::CurrentUser

if ($chosen -notin @('ChromeHTML', $progId)) {
    throw 'Installation requires Google Chrome as the current HTTPS browser.'
}

$chromeKey = Get-Item -LiteralPath 'Registry::HKEY_CLASSES_ROOT\ChromeHTML\shell\open\command'
$chrome = [regex]::Match($chromeKey.GetValue(''), '^"([^"]+)"').Groups[1].Value
if ((Split-Path -Leaf $chrome) -ne 'chrome.exe' -or !(Test-Path -LiteralPath $chrome -PathType Leaf)) {
    throw 'The Google Chrome HTTPS executable could not be verified.'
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
Set-RegistrationValue $capabilities 'ApplicationName' $appName
Set-RegistrationValue $capabilities 'ApplicationDescription' 'Open Paseo session links in Paseo and other HTTPS links in Google Chrome.'
Set-RegistrationValue "$capabilities\URLAssociations" 'https' $progId
Set-RegistrationValue 'Software\RegisteredApplications' $appName $capabilities

$settingsUri = 'ms-settings:defaultapps?registeredAppUser=' + [uri]::EscapeDataString($appName)
[pscustomobject]@{
    Executable = $executable
    Name = $appName
    Settings = $settingsUri
    CurrentHttps = Get-ItemPropertyValue -LiteralPath $choicePath -Name 'ProgId'
}
