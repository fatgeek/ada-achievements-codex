[CmdletBinding()]
param(
    [string]$SshHost,
    [string]$RemotePath,
    [string]$Database,
    [ValidateSet('aura', 'ring')][string]$BadgeStyle = 'aura',
    [string]$BadgeDir,
    [switch]$Mute,
    [switch]$Preview
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new()
$root = Split-Path -Parent $PSScriptRoot
$launcher = Join-Path $root 'bin\ada.cmd'
if ([bool]$SshHost -ne [bool]$RemotePath) { throw 'Use -SshHost and -RemotePath together, or omit both for local progress.' }
Add-Type -AssemblyName PresentationFramework

function Read-Trophies {
    $arguments = @('trophies', '--json')
    if ($Database) { $arguments += $Database }
    if ($SshHost) {
        $command = "'" + $RemotePath.Replace("'", "'\''") + "' trophies --json"
        if ($Database) {
            $command += " '" + $Database.Replace("'", "'\''") + "'"
        }
        $json = & ssh.exe -T -o BatchMode=yes -o ConnectTimeout=4 -o ServerAliveInterval=4 -o ServerAliveCountMax=1 -- $SshHost $command
    } else {
        $json = & $launcher @arguments
    }
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the Ada trophy case.' }
    $snapshot = ($json -join "`n") | ConvertFrom-Json
    if (!$snapshot.achievements) { throw 'The Ada trophy case returned no achievement catalog.' }
    return $snapshot
}

function Show-Achievement($award, $snapshot) {
    $markup = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        Title="Ada's Achievements" SizeToContent="WidthAndHeight" Topmost="True"
        ShowInTaskbar="False" ShowActivated="False" WindowStyle="None"
        ResizeMode="NoResize" AllowsTransparency="True" Background="Transparent"
        FontFamily="Segoe UI" Foreground="#E8E4DC" UseLayoutRounding="True">
  <Border Width="420" Padding="14" CornerRadius="12" Background="#2C2A27" BorderBrush="#4F6BFF" BorderThickness="2">
    <Grid>
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="76"/>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="Auto"/>
      </Grid.ColumnDefinitions>
      <Grid Width="68" Height="68" HorizontalAlignment="Left">
        <TextBlock Name="Fallback" Text="&#9733;" FontSize="48" HorizontalAlignment="Center" VerticalAlignment="Center"/>
        <Image Name="Badge"/>
      </Grid>
      <StackPanel Grid.Column="1" Margin="8,0,12,0" VerticalAlignment="Center">
        <StackPanel Orientation="Horizontal">
          <TextBlock Name="Tier" FontSize="11" FontWeight="Bold" Margin="0,0,6,0"/>
          <TextBlock Text="ACHIEVEMENT UNLOCKED" Foreground="#4F6BFF" FontSize="11" FontWeight="Bold"/>
        </StackPanel>
        <TextBlock Name="AwardTitle" FontSize="21" FontWeight="Bold" TextWrapping="Wrap"/>
        <TextBlock Name="Blurb" Foreground="#C6BFB4" TextWrapping="Wrap"/>
      </StackPanel>
      <StackPanel Grid.Column="2" VerticalAlignment="Center">
        <TextBlock Name="Points" Foreground="#4F6BFF" FontSize="18" FontWeight="Bold" TextAlignment="Right"/>
        <TextBlock Name="Progress" Foreground="#C6BFB4" TextAlignment="Right"/>
      </StackPanel>
    </Grid>
  </Border>
</Window>
'@
    $xml = [Xml.XmlNodeReader]::new([xml]$markup)
    try { $window = [Windows.Markup.XamlReader]::Load($xml) } finally { $xml.Dispose() }
    $window.FindName('Tier').Text = $award.tier.ToUpperInvariant()
    $tierBrush = [Windows.Media.BrushConverter]::new().ConvertFromString($award.tierColor)
    $window.FindName('Tier').Foreground = $tierBrush
    $window.FindName('Fallback').Foreground = $tierBrush
    $window.FindName('AwardTitle').Text = $award.title
    $window.FindName('Blurb').Text = $award.blurb
    $window.FindName('Points').Text = "+$($award.points)"
    $window.FindName('Progress').Text = "$($snapshot.unlocked)/$($snapshot.total)"

    $relativeBadge = "$BadgeStyle\$($award.id).png"
    $candidates = @()
    if ($BadgeDir) { $candidates += Join-Path $BadgeDir $relativeBadge }
    $candidates += Join-Path $root ("art\paper-automata\badges\" + $relativeBadge)
    foreach ($path in $candidates) {
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) { continue }
        try {
            $bitmap = [Windows.Media.Imaging.BitmapImage]::new()
            $bitmap.BeginInit()
            $bitmap.CacheOption = 'OnLoad'
            $bitmap.UriSource = [uri]$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($path)
            $bitmap.EndInit()
            $window.FindName('Badge').Source = $bitmap
            $window.FindName('Fallback').Visibility = 'Collapsed'
            break
        } catch {
            # Try the approved art or leave the fallback star visible.
        }
    }

    $area = [Windows.SystemParameters]::WorkArea
    $window.Left = $area.Right - 442
    $window.Top = $area.Top + 22
    $window.Show()
    if (!$Mute) {
        try {
            $sound = [Media.SoundPlayer]::new((Join-Path $root 'assets\sounds\unlock.wav'))
            $sound.Play()
        } catch { Write-Warning 'Could not play the Ada unlock chime.' }
    }
    $frame = [Windows.Threading.DispatcherFrame]::new()
    $timer = [Windows.Threading.DispatcherTimer]::new()
    $timer.Interval = [TimeSpan]::FromSeconds(8)
    $timer.Add_Tick({ $frame.Continue = $false })
    try {
        $timer.Start()
        [Windows.Threading.Dispatcher]::PushFrame($frame)
    } finally {
        $timer.Stop()
        $window.Close()
        if ($sound) { $sound.Dispose() }
    }
}

$snapshot = Read-Trophies
if ($Preview) {
    Show-Achievement ($snapshot.achievements | Where-Object id -eq 'code') $snapshot
    return
}

$seen = [Collections.Generic.HashSet[string]]::new()
foreach ($award in $snapshot.achievements) {
    if ($award.unlockedAt) { [void]$seen.Add($award.id) }
}
Write-Host "Watching $($snapshot.database). Press Ctrl+C to stop."
while ($true) {
    Start-Sleep -Seconds 10
    try { $snapshot = Read-Trophies } catch {
        Write-Warning $_.Exception.Message
        continue
    }
    foreach ($award in ($snapshot.achievements | Where-Object unlockedAt | Sort-Object unlockedAt)) {
        if ($seen.Add($award.id)) { Show-Achievement $award $snapshot }
    }
}
