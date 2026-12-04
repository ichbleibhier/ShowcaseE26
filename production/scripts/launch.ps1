$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
$localSettings='local.json'
$saved=@{}
if(Test-Path $localSettings) {
    $raw=Get-Content -Raw $localSettings | ConvertFrom-Json
    $saved=@{ blender=$raw.blender; ffmpeg=$raw.ffmpeg; backend=$raw.backend }
}
if(!$saved.blender){$saved.blender=(Get-Command blender.exe -ErrorAction SilentlyContinue).Source}
if(!$saved.blender){
    $saved.blender=Get-ChildItem "$env:ProgramFiles\Blender Foundation\Blender*\blender.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if(!$saved.ffmpeg){$saved.ffmpeg=(Get-Command ffmpeg.exe -ErrorAction SilentlyContinue).Source}
if(!$saved.backend){$saved.backend='AUTO'}
New-Item -ItemType Directory -Force logs | Out-Null

function Run-Blender([string]$script,[string[]]$opts){
    if(!$saved.blender){throw 'Set a Blender 4.5 LTS executable under Settings.'}
    $log=Join-Path logs ("{0:yyyyMMdd-HHmmss-fff}-{1}.log" -f (Get-Date),$script)
    $ErrorActionPreference='Continue'
    & $saved.blender -b --python-exit-code 4 --python "scripts/$script" -- @opts 2>&1 | ForEach-Object {"$_"} | Tee-Object -FilePath $log
    if($LASTEXITCODE -ne 0){throw "Job failed. Log $log"}
}
function Render-Job([string]$mode,[string]$fmt,[string]$preset,[string[]]$extra=@()){
    Run-Blender 'render.py' (@($mode,'--format',$fmt,'--preset',$preset,'--backend',$saved.backend)+$extra)
}
function Need-FFmpeg {
    if(!$saved.ffmpeg){throw 'Set the FFmpeg path under Settings.'}
}
function Confirm-Job([string]$question){return (Read-Host "$question [type YES]") -ceq 'YES'}
while($true){
    Write-Host @'
ELEMENT 26 / V7 RECONSTRUCTION
1  Check assets             2  Build and verify Blender master
3  Open editable master     4  Render changed stills
5  Assemble review ZIP      6  Approved draft animatics
7  Approved volume test     8  Approved native benchmark
9  Approved final render   10  Encode or replace audio
11 Settings                12  Full still review with Grade B alternatives
13 Open exports             0  Exit
'@
    try {
        $fmt='both'
        switch(Read-Host 'Action'){
            '0' { exit }
            '1' { Run-Blender 'render.py' @('stills','--check') }
            '2' { Run-Blender 'audio.py' @(); Run-Blender 'build.py' @(); Run-Blender 'verify.py' @() }
            '3' { Start-Process -FilePath $saved.blender -ArgumentList ('"{0}"' -f (Join-Path (Get-Location) 'blender/element26_master.blend')) }
            '4' { Render-Job 'stills' 'both' 'review' }
            '5' { Need-FFmpeg; Run-Blender 'output.py' @('review','--preset','review','--ffmpeg',$saved.ffmpeg) }
            '6' { if(Confirm-Job 'Volume test approved?'){Render-Job 'animatic' 'both' 'draft' @('--approved')} }
            '7' { if(Confirm-Job 'Stills approved?'){Render-Job 'motion' 'horizontal' 'review' @('--approved')} }
            '8' { if(Confirm-Job 'Animatics approved?'){Render-Job 'benchmark' 'both' 'final' @('--approved')} }
            '9' {
                if(Confirm-Job 'Benchmark checked and final rendering expressly approved?'){
                    $fmt=Read-Host 'horizontal, vertical, or both'
                    $range=Read-Host 'Optional inclusive frame range, e.g. 241-264'
                    $extra=@('--approved')
                    if($range){$extra+=@('--frames',$range)}
                    Render-Job 'final' $fmt 'final' $extra
                }
            }
            '10' {
                Need-FFmpeg
                $source=Read-Host 'Source final, motion, or animatic'
                $fmt=Read-Host 'horizontal or vertical'
                $preset=Read-Host 'Render preset'
                $extra=@()
                $audio=Read-Host 'Optional replacement WAV'
                if($audio){$extra+=@('--audio',$audio.Trim('"'),'--mux-only')}
                Run-Blender 'output.py' (@('encode','--source',$source,'--format',$fmt,'--preset',$preset,'--ffmpeg',$saved.ffmpeg)+$extra)
            }
            '11' {
                foreach($key in @('blender','ffmpeg','backend')){
                    $value=Read-Host "$key [$($saved[$key])]"
                    if($value){$saved[$key]=$value.Trim('"')}
                }
                $saved | ConvertTo-Json | Set-Content -Encoding UTF8 $localSettings
            }
            '12' {
                Need-FFmpeg
                Render-Job 'stills' 'both' 'review' @('--all-stills')
                foreach($alt in @('A','B','C')){Render-Job 'stills' 'both' 'review' @('--grade-alternative',$alt)}
                Render-Job 'stills' 'both' 'critical' @('--shot','grade-b')
                Run-Blender 'output.py' @('review','--preset','review','--ffmpeg',$saved.ffmpeg)
            }
            '13' { New-Item -ItemType Directory -Force exports | Out-Null; Invoke-Item exports }
        }
    } catch { Write-Host $_.Exception.Message -ForegroundColor Red }
}
