$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Stop'
$sdkDir = "C:\AndroidSDK"
$cmdlineDir = "$sdkDir\cmdline-tools\latest"
$zipPath = "$sdkDir\cmdline-tools.zip"

if (!(Test-Path $cmdlineDir)) {
    Write-Host "Creating SDK directories..."
    New-Item -ItemType Directory -Force -Path "$sdkDir\cmdline-tools" | Out-Null
    
    Write-Host "Downloading Command Line Tools (150MB)..."
    Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $zipPath
    
    Write-Host "Extracting..."
    Expand-Archive -Path $zipPath -DestinationPath "$sdkDir\cmdline-tools\temp" -Force
    
    New-Item -ItemType Directory -Force -Path $cmdlineDir | Out-Null
    Copy-Item -Path "$sdkDir\cmdline-tools\temp\cmdline-tools\*" -Destination $cmdlineDir -Recurse -Force
    
    Remove-Item -Path "$sdkDir\cmdline-tools\temp" -Recurse -Force
    Remove-Item -Path $zipPath -Force
}

$sdkmanager = "$cmdlineDir\bin\sdkmanager.bat"
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"

Write-Host "Accepting licenses..."
cmd.exe /c "echo y | `"$sdkmanager`" --licenses"

Write-Host "Installing Android Platforms and Build Tools..."
& $sdkmanager "platforms;android-34" "build-tools;34.0.0"

$projectDir = "D:\way makers\broject\mobile app\project\android"
$localProps = "$projectDir\local.properties"
Set-Content -Path $localProps -Value "sdk.dir=C\:\\AndroidSDK"

Write-Host "Building APK..."
Set-Location -Path $projectDir
.\gradlew assembleDebug

Write-Host "Done! Opening the output folder..."
Invoke-Item "app\build\outputs\apk\debug"
