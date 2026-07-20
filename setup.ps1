# setup.ps1 - سكريبت الإعداد الأوتوماتيكي لمنصة Way Makers على الأجهزة الأخرى
# هذا السكريبت يفحص ويثبت Node.js و Git تلقائياً (باستخدام winget) ويقوم بتثبيت حزم المشروع.

# تشغيل بصلاحيات مسؤول إذا لزم الأمر لتثبيت البرامج
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "⚠️ يرجى العلم أنه قد يُطلب منك الموافقة على صلاحيات المسؤول لتثبيت البرامج." -ForegroundColor Yellow
}

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "   أداة الإعداد التلقائي لمنصة Way Makers 1.0" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# 1. فحص وتثبيت Git
Write-Host "🔍 فحص تثبيت Git..." -ForegroundColor Yellow
$gitInstalled = $false
if (Get-Command "git" -ErrorAction SilentlyContinue) {
    $gitInstalled = $true
} elseif (Test-Path "C:\Program Files\Git\cmd\git.exe") {
    $gitInstalled = $true
}

if ($gitInstalled) {
    Write-Host "✅ Git مثبت بالفعل على هذا الجهاز." -ForegroundColor Green
} else {
    Write-Host "⚠️ Git غير مثبت. جاري التثبيت تلقائياً عبر winget..." -ForegroundColor Yellow
    & winget install --id Git.Git --silent --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ تم تثبيت Git بنجاح! قد تحتاج لإعادة تشغيل منفذ الأوامر لاحقاً." -ForegroundColor Green
    } else {
        Write-Host "❌ فشل التثبيت التلقائي لـ Git. يرجى تثبيته يدوياً من: https://git-scm.com" -ForegroundColor Red
    }
}

# 2. فحص وتثبيت Node.js
Write-Host "`n🔍 فحص تثبيت Node.js..." -ForegroundColor Yellow
if (Get-Command "node" -ErrorAction SilentlyContinue) {
    $nodeVersion = & node -v
    Write-Host "✅ Node.js مثبت بالفعل (الإصدار: $nodeVersion)." -ForegroundColor Green
} else {
    Write-Host "⚠️ Node.js غير مثبت. جاري التثبيت تلقائياً عبر winget..." -ForegroundColor Yellow
    & winget install --id OpenJS.NodeJS.LTS --silent --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ تم تثبيت Node.js بنجاح! يرجى التأكد من إعادة تشغيل منفذ الأوامر." -ForegroundColor Green
    } else {
        Write-Host "❌ فشل التثبيت التلقائي لـ Node.js. يرجى تثبيته يدوياً من: https://nodejs.org" -ForegroundColor Red
    }
}

# 3. تثبيت حزم المشروع (npm install)
Write-Host "`n📦 جاري تثبيت حزم المشروع (node_modules)..." -ForegroundColor Yellow
if (Get-Command "npm" -ErrorAction SilentlyContinue) {
    & npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ تم تثبيت حزم المشروع بنجاح!" -ForegroundColor Green
    } else {
        Write-Host "❌ فشل تثبيت الحزم. يرجى تشغيل 'npm install' يدوياً لاحقاً." -ForegroundColor Red
    }
} else {
    Write-Host "⚠️ لم يتم العثور على npm في بيئة العمل الحالية بعد تثبيت Node.js." -ForegroundColor Yellow
    Write-Host "💡 يرجى إغلاق منفذ الأوامر هذا وفتحه مجدداً، ثم تشغيل 'npm install' في مجلد المشروع." -ForegroundColor Cyan
}

Write-Host "`n=============================================" -ForegroundColor Cyan
Write-Host "🎉 انتهى سكريبت الإعداد!" -ForegroundColor Green
Write-Host "💡 لتشغيل المشروع محلياً للتطوير: npm run dev" -ForegroundColor Cyan
Write-Host "💡 لرفع أي تعديلات إلى GitHub تلقائياً: تشغيل سكريبت push.ps1" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

Read-Host "اضغط Enter للإغلاق..."
