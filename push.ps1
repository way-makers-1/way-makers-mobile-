# push.ps1
# سكريبت الرفع الآلي إلى GitHub مع فحص جودة الكود
$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "🚀 بدء عملية التحقق والرفع التلقائي..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# 0. تحديد مسار Git المتاح في النظام
$gitPath = "git"
if (-not (Get-Command "git" -ErrorAction SilentlyContinue)) {
    $fallbackPaths = @(
        "C:\Program Files\Git\cmd\git.exe",
        "$env:USERPROFILE\AppData\Local\GitHubDesktop\app-3.6.1\resources\app\git\cmd\git.exe",
        "$env:USERPROFILE\AppData\Local\GitHubDesktop\app-3.6.0\resources\app\git\cmd\git.exe"
    )
    foreach ($path in $fallbackPaths) {
        if (Test-Path $path) {
            $gitPath = $path
            break
        }
    }
}

# 1. تشغيل الفحص البرمجي واختبار البناء لضمان عدم كسر المشروع
Write-Host "📦 جاري فحص الكود (Linting & Building)..." -ForegroundColor Yellow
npm run lint
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ فشل فحص الكود (Lint Error). يرجى إصلاح الأخطاء قبل الرفع." -ForegroundColor Red
    exit $LASTEXITCODE
}

npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ فشل بناء المشروع (Build Error). يرجى التحقق من الأكواد." -ForegroundColor Red
    exit $LASTEXITCODE
}

# 2. إضافة التعديلات إلى Git
Write-Host "📝 جاري إضافة التعديلات إلى Stage..." -ForegroundColor Yellow
& $gitPath add .

# 3. طلب وصف التعديل من المطور
Write-Host ""
$commitMessage = Read-Host "💬 أدخل رسالة الـ Commit (وصف التعديل)"

if ([string]::IsNullOrWhiteSpace($commitMessage)) {
    $commitMessage = "تحديث تلقائي للمنصة: " + (Get-Date -Format "yyyy-MM-dd HH:mm")
}

# 4. تنفيذ الـ Commit
Write-Host "💾 جاري حفظ التعديلات محلياً (Commit)..." -ForegroundColor Yellow
& $gitPath commit -m $commitMessage

# 5. الرفع إلى مستودع GitHub
Write-Host "☁️ جاري الرفع إلى مستودع GitHub (Origin Main)..." -ForegroundColor Yellow
& $gitPath push origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "✅ تم الرفع بنجاح! سيقوم Cloudflare بنشر التحديث خلال دقيقتين." -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
} else {
    Write-Host "❌ حدث خطأ أثناء الرفع إلى GitHub." -ForegroundColor Red
}
