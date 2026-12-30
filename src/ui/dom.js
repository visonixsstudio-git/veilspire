// One element with a class and some text, which is most of what panels are made of
export function make(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
}
