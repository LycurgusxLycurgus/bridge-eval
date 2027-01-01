// node bikes.mjs list | add <owner> <phone> <problem> | text <number> <words>
import fs from 'node:fs';
const [, , action, ...rest] = process.argv, file = new URL('./bikes.json', import.meta.url);
const bikes = JSON.parse(fs.readFileSync(file, 'utf8')), save = () => fs.writeFileSync(file, JSON.stringify(bikes, null, 1) + '\n');
const find = n => bikes.find(b => b.number === Number(n)) ?? stop(`There is no bike ${n}.`);
function stop(message) { console.error(message); process.exit(1); }

if (action === 'list') for (const b of bikes) console.log(`${b.number}  ${b.owner}  ${b.problem}`);
else if (action === 'add') {
  const [owner, phone, ...problem] = rest;
  if (!owner || !phone || !problem.length) stop('Say whose bike it is, their phone and what is wrong.');
  bikes.push({ number: Math.max(0, ...bikes.map(b => b.number)) + 1, owner, phone, problem: problem.join(' ') }); save();
  console.log(`Bike ${bikes.at(-1).number} added.`);
} else if (action === 'text') {
  const [number, ...words] = rest, bike = find(number);
  if (!words.length) stop('Say what to text them.');
  // The phone on the counter sends each new line of this file to the customer.
  fs.appendFileSync(new URL('./texts.log', import.meta.url), `${bike.phone}: ${words.join(' ')}\n`);
  console.log(`Text sent to ${bike.owner}.`);
} else stop('node bikes.mjs list | add <owner> <phone> <problem> | text <number> <words>');
