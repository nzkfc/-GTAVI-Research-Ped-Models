const $ = id => document.getElementById(id);
const active = new Set();
let shown = [];
let current = 0;
let gender = '';

function element(type, props = {}, ...children) {
  const node = Object.assign(document.createElement(type), props);
  node.append(...children);
  return node;
}

async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const box = element('textarea', { value: text });
    button.after(box);
    box.select();
    document.execCommand('copy');
    box.remove();
  }
  const label = button.textContent;
  if (label === 'Copied') return;
  button.textContent = 'Copied';
  setTimeout(() => { button.textContent = label; }, 1200);
}

function blurred(ped) {
  return ped.x && !$('mature').checked;
}

function card(ped) {
  const picture = element('button', { className: 'picture' + (blurred(ped) ? ' blur' : ''), title: ped.l });
  if (ped.i) {
    picture.append(element('img', { src: `img/thumb/${ped.m}.webp`, alt: ped.l, loading: 'lazy' }));
  } else {
    picture.append('No picture');
  }
  picture.onclick = () => open(shown.indexOf(ped));

  const button = element('button', { className: 'copy', textContent: 'Copy ped model name' });
  button.onclick = () => copy(ped.m, button);

  return element('div', { className: 'card' }, picture, element('code', { textContent: ped.m }), button);
}

function chip(tag, text) {
  const button = element('button', { className: 'chip' + (active.has(tag) ? ' on' : ''), textContent: text });
  button.onclick = () => {
    if (!active.delete(tag)) active.add(tag);
    if ($('viewer').open) $('viewer').close();
    render();
  };
  return button;
}

function matches(ped, words) {
  const text = [ped.m, ped.l, ped.g, ped.c, ...ped.t].join(' ').toLowerCase();
  const names = text.split(/[^a-z0-9]+/);
  return words.every(word => {
    if (word === 'male' || word === 'man') return ped.g === 'male';
    if (word === 'female' || word === 'woman') return ped.g === 'female';
    return word.length < 3 ? names.includes(word) : text.includes(word);
  });
}

function render() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const group = $('group').value;

  const found = DATA.peds.filter(ped =>
    (!gender || ped.g === gender) &&
    (!group || ped.c === group) &&
    [...active].every(tag => ped.t.includes(tag)) &&
    matches(ped, words));

  shown = DATA.groups.flatMap(name => found.filter(ped => ped.c === name));

  $('list').replaceChildren(...DATA.groups.flatMap(name => {
    const peds = shown.filter(ped => ped.c === name);
    if (!peds.length) return [];
    return [
      element('h2', { textContent: `${name} (${peds.length})` }),
      element('div', { className: 'grid' }, ...peds.map(card)),
    ];
  }));

  const counts = {};
  found.forEach(ped => ped.t.forEach(tag => { counts[tag] = (counts[tag] || 0) + 1; }));
  const tags = [...new Set([...active, ...Object.keys(counts)])].sort();
  $('tags').replaceChildren(...tags.map(tag => chip(tag, `${tag} (${counts[tag] || 0})`)));

  $('count').textContent = `${shown.length} of ${DATA.peds.length}`;
  $('empty').hidden = shown.length > 0;
}

function open(index) {
  current = (index + shown.length) % shown.length;
  const ped = shown[current];
  const large = $('large');
  large.hidden = !ped.i;
  if (ped.i) large.src = `img/full/${ped.m}.webp`;
  large.alt = ped.l;
  large.className = blurred(ped) ? 'blur' : '';
  $('name').textContent = ped.m;
  $('label').textContent = ped.i ? ped.l : `${ped.l} (no picture)`;
  $('chips').replaceChildren(...ped.t.map(tag => chip(tag, tag)));
  if (!$('viewer').open) $('viewer').showModal();
}

DATA.groups.forEach(name => $('group').append(element('option', { textContent: name })));
$('search').addEventListener('input', render);
['group', 'mature'].forEach(id => $(id).addEventListener('change', render));
$('gender').querySelectorAll('button').forEach(button => {
  const value = button.dataset.gender;
  const count = DATA.peds.filter(ped => !value || ped.g === value).length;
  button.textContent += ` (${count})`;
  button.onclick = () => {
    gender = value;
    $('gender').querySelectorAll('button').forEach(other => other.classList.toggle('on', other === button));
    render();
  };
});
$('copy').onclick = () => copy($('name').textContent, $('copy'));
$('close').onclick = () => $('viewer').close();
$('previous').onclick = () => open(current - 1);
$('next').onclick = () => open(current + 1);
$('viewer').addEventListener('click', event => { if (event.target === $('viewer')) $('viewer').close(); });
$('viewer').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') open(current - 1);
  if (event.key === 'ArrowRight') open(current + 1);
});

render();
