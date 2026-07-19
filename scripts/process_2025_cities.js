const fs = require('fs');
const content = fs.readFileSync('C:\\\\Users\\\\user0\\\\.gemini\\\\antigravity\\\\brain\\\\8fd8aba3-3580-44ab-887d-2e22f96664b8\\\\.system_generated\\\\steps\\\\844\\\\content.md', 'utf8');
const start = content.indexOf('{');
const data = JSON.parse(content.substring(start));

let output = `export interface Location {
  name_ar: string;
  name_fr: string;
}

export interface Wilaya extends Location {
  id: number;
}

export const WILAYAS: Wilaya[] = [\n`;

data.wilayas.forEach(w => {
    output += `  { id: ${w.wilaya_id}, name_ar: "${w.wilaya_name_arabic}", name_fr: "${w.wilaya_name_latin}" },\n`;
});

output += `];\n\nexport const MUNICIPALITIES: Record<number, Location[]> = {\n`;

const mByW = {};
data.communes.forEach(c => {
    if (!mByW[c.wilaya_id]) mByW[c.wilaya_id] = [];
    mByW[c.wilaya_id].push({ ar: c.commune_name_arabic, fr: c.commune_name_latin });
});

Object.keys(mByW).sort((a, b) => Number(a) - Number(b)).forEach(wId => {
    output += `  ${wId}: [\n`;
    mByW[wId].forEach(m => {
        output += `    { name_ar: "${m.ar}", name_fr: "${m.fr}" },\n`;
    });
    output += `  ],\n`;
});

output += `};\n`;

fs.writeFileSync('c:\\\\Users\\\\user0\\\\Desktop\\\\NawbaTak-Platform (1)\\\\NawbaTak-Platform\\\\artifacts\\\\nawbatak-web\\\\src\\\\lib\\\\municipalities.ts', output, 'utf8');
console.log('Processed 2025 dataset.');
