$ErrorActionPreference = 'Stop'

$install = Join-Path $env:LOCALAPPDATA 'Programs/Paseo-Session-Link'
$programs = [Environment]::GetFolderPath('Programs')
$shortcutPath = Join-Path $programs 'Open Paseo Session Link.lnk'
$executable = Join-Path $install 'PaseoLink.exe'
$protocol = 'Registry::HKEY_CLASSES_ROOT\paseo\shell\open\command'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'

if (!(Test-Path -LiteralPath $protocol)) {
    throw 'The Paseo URL protocol is not registered.'
}

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
if ((Test-Path -LiteralPath $shortcutPath) -and $shortcut.TargetPath -ne $executable) {
    throw 'A different shortcut already exists at the Paseo shortcut path.'
}

New-Item -ItemType Directory -Path $install -Force | Out-Null
$build = Join-Path $install ("build-" + [guid]::NewGuid() + ".exe")
try {
    & $compiler /nologo /codepage:65001 /optimize+ /target:winexe /reference:System.Windows.Forms.dll /reference:System.Web.dll "/out:$build" (Join-Path $PSScriptRoot 'PaseoLink.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Paseo session link launcher build failed.' }
    Move-Item -LiteralPath $build -Destination $executable -Force
} finally {
    if (Test-Path -LiteralPath $build) { Remove-Item -LiteralPath $build }
}

$shortcut.TargetPath = $executable
$shortcut.Arguments = ''
$shortcut.Hotkey = 'CTRL+ALT+P'
$shortcut.Description = 'Open the Paseo session link copied to the clipboard'
$shortcut.WorkingDirectory = $install
$shortcut.Save()

$installed = $shell.CreateShortcut($shortcutPath)
$hotkeyKeys = ($installed.Hotkey -split '\+' | Sort-Object) -join '+'
if ($installed.TargetPath -ne $executable -or $hotkeyKeys -ne 'Alt+Ctrl+P') {
    throw 'Paseo session link shortcut could not be verified.'
}
[pscustomobject]@{ Executable = $executable; Shortcut = $shortcutPath; Hotkey = $installed.Hotkey }
