# 작성: 2026-12-10 15:15 KST
# 보고서 증거용 화면 캡처. 클로드 데스크톱 창 영역만 PNG로 저장함(다른 창의 개인 정보가 찍히지 않게)
# 사용: powershell -NoProfile -File capture.ps1 -Name "01_응시잠금_재현" [-Full]
param(
  [Parameter(Mandatory = $true)][string]$Name,
  [switch]$Full  # 화면 전체가 필요할 때만
)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class Win32Rect {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
# 화면 배율(예: 150%) 때문에 창 좌표와 캡처 좌표가 어긋나지 않게 실제 픽셀 기준으로 맞춤
[void][Win32Rect]::SetProcessDPIAware()

$root = Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
$dir = Join-Path $root "docs\evidence\img"
New-Item -ItemType Directory -Force $dir | Out-Null
$kst = [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, 'Korea Standard Time')
$file = Join-Path $dir ("{0}_{1}.png" -f $kst.ToString('yyyyMMdd-HHmm'), $Name)

if ($Full) {
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $x = $b.Left; $y = $b.Top; $w = $b.Width; $h = $b.Height
} else {
  $p = Get-Process -Name Claude -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
  if (-not $p) { throw "클로드 창을 찾지 못함" }
  if ([Win32Rect]::IsIconic($p.MainWindowHandle)) { throw "클로드 창이 최소화되어 있음" }
  $r = New-Object Win32Rect+RECT
  [void][Win32Rect]::GetWindowRect($p.MainWindowHandle, [ref]$r)
  $x = $r.L; $y = $r.T; $w = $r.R - $r.L; $h = $r.B - $r.T
}

$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($x, $y, 0, 0, $bmp.Size)
$bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
$file
