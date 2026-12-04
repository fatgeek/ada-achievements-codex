$ErrorActionPreference = 'Stop'
$tokens = $null
$parseErrors = $null
$source = Join-Path $PSScriptRoot '../bin/ada-popup.ps1'
$ast = [Management.Automation.Language.Parser]::ParseFile($source, [ref]$tokens, [ref]$parseErrors)
if ($parseErrors.Count) { throw ($parseErrors -join "`n") }
foreach ($parameters in @(@{SshHost = 'example-host'}, @{RemotePath = '/home/me/bin/ada'})) {
    try { & $source @parameters; throw 'Incomplete remote configuration was accepted.' } catch {
        if ($_.Exception.Message -notlike 'Use -SshHost and -RemotePath together*') { throw }
    }
}
$reader = $ast.Find({ param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Read-Trophies' }, $true)
Invoke-Expression $reader.Extent.Text

$script:fixtureExit = 0
function ssh.exe {
    $script:sshArgs = $args
    $global:LASTEXITCODE = $script:fixtureExit
    '{"achievements":[{"id":"code"}]}'
}
$SshHost = 'example-host'
$RemotePath = "/home/me/ada's/bin/ada"
$Database = "/home/me/progress's.sqlite"
$result = Read-Trophies
if ($result.achievements[0].id -ne 'code') { throw 'Remote JSON was not read.' }
if ($script:sshArgs[-2] -ne $SshHost) { throw 'SSH host argument was not preserved.' }
$expected = @'
'/home/me/ada'\''s/bin/ada' trophies --json '/home/me/progress'\''s.sqlite'
'@
if ($script:sshArgs[-1] -cne $expected) { throw 'Remote paths were not quoted safely.' }
$script:fixtureExit = 7
try { Read-Trophies; throw 'SSH failure was accepted.' } catch {
    if ($_.Exception.Message -ne 'Could not read the Ada trophy case.') { throw }
}

function local-trophies {
    $script:localArgs = $args
    $global:LASTEXITCODE = 0
    '{"achievements":[{"id":"code"}]}'
}
$SshHost = ''
$launcher = 'local-trophies'
$Database = 'C:/space folder/progress.sqlite'
$result = Read-Trophies
if ($result.achievements[0].id -ne 'code' -or $script:localArgs[-1] -ne $Database) { throw 'Local arguments were not preserved.' }
Write-Output 'Popup syntax, local/SSH arguments, quoting and failure handling passed. No UI or live connection used.'
