const fs = require('fs');
const content = fs.readFileSync('C:\\\\Users\\\\user0\\\\.gemini\\\\antigravity\\\\brain\\\\3ad60ff4-f5ce-441a-9e52-004c424d679e\\\\.system_generated\\\\steps\\\\851\\\\content.md', 'utf8');
const start = content.indexOf('{');
const data = JSON.parse(content.substring(start));

const wilayaMap = {};
data.wilayas.forEach(w => {
    wilayaMap[w.wilaya_id] = w.wilaya_name_arabic;
});

const municipalities = {};
data.communes.forEach(c => {
    const wName = wilayaMap[c.wilaya_id];
    if (!municipalities[wName]) {
        municipalities[wName] = [];
    }
    municipalities[wName].push(c.commune_name_arabic);
});

let output = `// Total Communes: ${data.communes.length}\n`;
output += `export const MUNICIPALITIES: Record<string, string[]> = {`;

data.wilayas.sort((a, b) => a.wilaya_id - b.wilaya_id).forEach(w => {
    const wName = w.wilaya_name_arabic;
    const communes = municipalities[wName] || [];
    const uniqueCommunes = [...new Set(communes)];
    output += `\n  "${wName}": ["${uniqueCommunes.join('", "')}"],`;
});

output += `\n};\n`;

fs.writeFileSync('c:\\\\Users\\\\user0\\\\Desktop\\\\NawbaTak-Platform (1)\\\\NawbaTak-Platform\\\\artifacts\\\\nawbatak-web\\\\src\\\\lib\\\\municipalities.ts', output, 'utf8');
console.log('Processed ' + data.communes.length + ' communes.');
