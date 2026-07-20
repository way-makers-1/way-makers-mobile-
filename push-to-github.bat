@echo off
chcp 65001 >nul
setlocal
echo ===================================================
echo     Way Makers - أداة الرفع التلقائي لـ GitHub
echo ===================================================
echo.

set /p REPO_URL="يرجى لصق رابط مستودع GitHub الخاص بك هنا (مثال: https://github.com/user/repo.git) ثم اضغط Enter: "

if "%REPO_URL%"=="" (
    echo خطأ: لم تقم بإدخال الرابط. سيتم إغلاق الأداة...
    pause
    exit /b
)

echo.
echo [1/5] جاري إضافة الملفات...
git add .

echo [2/5] جاري حفظ التعديلات...
git commit -m "Configure Capacitor and GitHub Actions for Cloud Build"

echo [3/5] جاري تعيين الفرع الرئيسي (main)...
git branch -M main

echo [4/5] جاري ربط الكود بالمستودع...
git remote add origin %REPO_URL%
if errorlevel 1 (
    echo (الرابط موجود مسبقاً، سيتم تحديثه...)
    git remote set-url origin %REPO_URL%
)

echo.
echo [5/5] جاري رفع الكود إلى GitHub (قد يستغرق بعض الوقت بناءً على سرعة الإنترنت)...
git push -u origin main

echo.
echo ===================================================
echo اكتملت العملية! إذا تم الرفع بنجاح بدون أخطاء حمراء،
echo يمكنك الآن الذهاب إلى صفحة مشروعك على GitHub،
echo والضغط على تبويب "Actions" لمشاهدة سيرفرات أندرويد
echo وهي تقوم ببناء ملف الـ APK الخاص بك.
echo ===================================================
pause
