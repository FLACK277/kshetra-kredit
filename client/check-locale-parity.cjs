const fs = require('fs');
const path = require('path');

const en = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/locales/en.json'), 'utf8'));
const hi = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/locales/hi.json'), 'utf8'));

function flatten(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flatten(v, key));
    } else {
      out.push([key, String(v).replace(/\s+/g, ' ')]);
    }
  }
  return out;
}

const enFlat = new Map(flatten(en));
const hiFlat = new Map(flatten(hi));

const missing = [];
const placeholderMismatch = [];
const untranslated = [];

for (const [key, enValS] of enFlat) {
  if (!hiFlat.has(key)) {
    missing.push(key);
    continue;
  }
  const hiValS = hiFlat.get(key);

  // Placeholder parity: ₹ amounts and ranges should match
  const enCurrencies = enValS.match(/₹[\d,]+/g) || [];
  const hiCurrencies = hiValS.match(/₹[\d,]+/g) || [];
  if (JSON.stringify(enCurrencies) !== JSON.stringify(hiCurrencies)) {
    placeholderMismatch.push({ key, enCurrencies, hiCurrencies });
  }

  // Untranslated: Hindi value contains latin letters (excluding ₹, digits, punctuation)
  const latinAlpha = /[a-zA-Z]/;
  if (latinAlpha.test(hiValS)) {
    untranslated.push({ key, enVal: enValS, hiVal: hiValS });
  }
}

const extraInHi = [];
for (const key of hiFlat.keys()) {
  if (!enFlat.has(key)) extraInHi.push(key);
}

console.log(`EN keys: ${enFlat.size} | HI keys: ${hiFlat.size}`);
console.log(`\nMissing in hi: ${missing.length} ${JSON.stringify(missing)}`);
console.log(`Extra in hi: ${extraInHi.length} ${JSON.stringify(extraInHi)}`);
console.log(`\nPlaceholder (₹ amount) mismatches: ${placeholderMismatch.length}`);
console.log(JSON.stringify(placeholderMismatch, null, 2));
console.log(`\nPotentially untranslated (latin letters in hi): ${untranslated.length}`);
console.log(JSON.stringify(untranslated.slice(0, 20), null, 2));
console.log('\nDone.');