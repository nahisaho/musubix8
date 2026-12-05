export function tableCells(line) {
  const cells = line.trim().replace(/^\|/, '').split(/(?<!\\)\|/);
  if (cells.at(-1) === '') cells.pop();
  return cells.map((cell) => cell.trim());
}
