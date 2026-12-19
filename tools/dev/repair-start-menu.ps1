# Check the standard per-user Start menu entry after an installer has verified a
# side-by-side Windows Suite build. Never create a shortcut, launch the program,
# or change a pinned, profile-specific or non-Suite entry. The default is a plan.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+-[a-z0-9][a-z0-9.-]*[a-z0-9]$')]
    [string]$VersionDirectory,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ExecutableHash,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ArchiveHash,
    [switch]$Apply
)

$ErrorActionPreference = 'Stop'
$programs = Join-Path $env:LOCALAPPDATA 'Programs\Paseo'
$root = Join-Path $programs $VersionDirectory
$target = Join-Path $root 'Paseo.exe'
$link = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Paseo.lnk'

function Assert-SuiteFile([string]$Path) {
    $item = Get-Item -LiteralPath $Path -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw 'A Suite file or folder is redirected'
    }
}
function Get-SuiteDigest([string]$Path) {
    # Windows PowerShell launched by Node may inherit only PowerShell 7's module paths.
    $stream = [IO.File]::OpenRead($Path)
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '')
    } finally {
        $stream.Dispose()
        $sha.Dispose()
    }
}
function Assert-ConfirmedInstall {
    foreach ($item in @($programs, $root, $target, "$root\resources", "$root\resources\app.asar", "$root\resources\bundled-setup.json")) {
        Assert-SuiteFile $item
    }
    if ((Get-SuiteDigest $target) -ne $ExecutableHash -or (Get-SuiteDigest "$root\resources\app.asar") -ne $ArchiveHash) {
        throw 'Paseo install no longer matches the verified build'
    }
}

Assert-ConfirmedInstall
if (!(Test-Path -LiteralPath $link -PathType Leaf)) {
    return (@{ status = 'absent' } | ConvertTo-Json -Compress)
}
Assert-SuiteFile $link
$before = Get-SuiteDigest $link
$shell = New-Object -ComObject WScript.Shell
$entry = $shell.CreateShortcut($link)
$old = $entry.TargetPath
if (!$old -or $entry.Arguments -or [IO.Path]::GetFileName($old) -ne 'Paseo.exe') {
    return (@{ status = 'custom' } | ConvertTo-Json -Compress)
}
$previous = [IO.Path]::GetDirectoryName($old)
if ([IO.Path]::GetDirectoryName($previous) -ne $programs -or
    [IO.Path]::GetFileName($previous) -notmatch '^\d+\.\d+\.\d+-[a-z0-9][a-z0-9.-]*$' -or
    !(Test-Path -LiteralPath "$previous\resources\bundled-setup.json" -PathType Leaf)) {
    return (@{ status = 'custom' } | ConvertTo-Json -Compress)
}
if ($old -eq $target) {
    return (@{ status = 'current'; current = $before } | ConvertTo-Json -Compress)
}
if (!$Apply) {
    return (@{ status = 'planned'; previous = $before } | ConvertTo-Json -Compress)
}

# Keep the original bytes for a guarded rollback. Only a copy of the link is edited.
$id = [Guid]::NewGuid().ToString('N')
$backups = Join-Path $env:LOCALAPPDATA 'PaseoSuite\start-menu-backups'
[void][IO.Directory]::CreateDirectory($backups)
Assert-SuiteFile $backups
$backup = Join-Path $backups "$id.original"
$temp = Join-Path ([IO.Path]::GetDirectoryName($link)) "Paseo-$id.lnk"
$dir = $entry.WorkingDirectory
$icon = $entry.IconLocation
if ($dir -eq $previous) { $dir = $root }
if ($icon -match ('^' + [regex]::Escape($old) + '(,-?\d+)$')) { $icon = $target + $Matches[1] }
[IO.File]::Copy($link, $temp, $false)
try {
    if ((Get-SuiteDigest $temp) -ne $before) { throw 'Shortcut changed before copy' }
    $copy = $shell.CreateShortcut($temp)
    $copy.TargetPath = $target
    if ($dir) { $copy.WorkingDirectory = $dir }
    if ($icon -and $icon -ne ',0') { $copy.IconLocation = $icon }
    $copy.Save()
    $check = $shell.CreateShortcut($temp)
    if ($check.TargetPath -ne $target -or $check.WorkingDirectory -ne $dir -or
        $check.IconLocation -ne $icon -or $check.Arguments -or
        $check.Description -cne $entry.Description -or $check.Hotkey -ne $entry.Hotkey -or
        $check.WindowStyle -ne $entry.WindowStyle) { throw 'Shortcut did not round trip' }
    $wanted = Get-SuiteDigest $temp
    Assert-ConfirmedInstall
    if ((Get-SuiteDigest $link) -ne $before) { throw 'Shortcut changed before replacement' }
    [IO.File]::Replace($temp, $link, $backup)
    if ((Get-SuiteDigest $backup) -ne $before -or (Get-SuiteDigest $link) -ne $wanted) {
        if ((Get-SuiteDigest $link) -eq $wanted) { [IO.File]::Replace($backup, $link, "$backup.failed") }
        throw 'Concurrent shortcut update'
    }
    @{ status = 'updated'; previous = $before; current = $wanted; backupId = $id } | ConvertTo-Json -Compress
} finally {
    if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
}
