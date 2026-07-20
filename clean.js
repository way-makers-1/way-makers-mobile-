const fs = require('fs');

const filesToClean = [
  'Important settings.md',
  'PROJECT_CONFIG.md',
  'PROJECT_CONFIG_BACKUP.md',
  'src/app/api/admin/ai-assistant/route.ts',
  'src/app/api/learning/report/route.ts',
  'src/lib/services/ai-reviewer.ts'
];

filesToClean.forEach(f => {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    // Replace Groq keys
    content = content.replace(/gsk_[a-zA-Z0-9]+/g, 'process.env.GROQ_API_KEY || \"***\"');
    // Replace Supabase keys
    content = content.replace(/eyJh[a-zA-Z0-9\-\._]+/g, '***');
    // Replace Cloudflare tokens (assuming 40 char length or similar format)
    content = content.replace(/[a-zA-Z0-9\-\_]{40}/g, '***');
    
    fs.writeFileSync(f, content);
    console.log('Cleaned ' + f);
  }
});
