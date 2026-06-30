const fs = require('fs');

const routePath = 'src/app/api/debug/env/route.ts';
let routeContent = fs.readFileSync(routePath, 'utf8');
routeContent = routeContent.replace(/\\\`/g, '`').replace(/\\\$/g, '$');
fs.writeFileSync(routePath, routeContent);

const pagePath = 'src/app/admin/system-diagnostics/page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');
pageContent = pageContent.replace(/\\\`/g, '`').replace(/\\\$/g, '$');
fs.writeFileSync(pagePath, pageContent);

console.log("Fixed backslash escaping errors.");
