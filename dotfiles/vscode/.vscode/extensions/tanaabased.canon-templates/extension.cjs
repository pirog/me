const vscode = require('vscode');

function highlight(editor, styles) {
  const { document } = editor;
  const text = document.getText();
  const ranges = { delimiter: [], operator: [], control: [], instruction: [] };
  const range = (start, end) =>
    new vscode.Range(document.positionAt(start), document.positionAt(end));

  // Restart at the next opener so an unfinished directive can't swallow a later one.
  let start;
  for (const marker of text.matchAll(/\{%|%\}/g)) {
    if (marker[0] === '{%') {
      start = marker.index;
      continue;
    }
    if (start === undefined) continue;
    const open = start;
    start = undefined;
    const close = marker.index;
    const body = text.slice(open + 2, close);
    const keyword = /^\s*(fill|include|if|endif)(?=\s|$)/.exec(body);
    if (!keyword) continue;
    const word = keyword[1];
    const hasInstruction = body.slice(keyword[0].length).trim().length > 0;
    if (word === 'endif' ? hasInstruction : !hasInstruction) continue;

    const end = open + 2 + keyword[0].length;
    ranges.delimiter.push(range(open, open + 2), range(close, close + 2));
    const key = word === 'if' || word === 'endif' ? 'control' : 'operator';
    ranges[key].push(range(end - word.length, end));
    if (hasInstruction) ranges.instruction.push(range(end, close));
  }
  for (const [key, style] of Object.entries(styles)) editor.setDecorations(style, ranges[key]);
}

exports.activate = (context) => {
  const { window, workspace } = vscode;
  const style = (dark, light, fontStyle = 'normal') =>
    window.createTextEditorDecorationType({
      dark: { color: dark },
      light: { color: light },
      fontStyle,
      fontWeight: 'normal',
    });
  const styles = {
    delimiter: style('#ddebe8', '#273238'),
    operator: style('#00c88a', '#008f64'),
    control: style('#e25292', '#9c1c55'),
    // Match the comment tokens in both Tanaab syntax themes.
    instruction: style('#8f9fa4', '#597788', 'italic'),
  };

  const pending = new Map();
  function refresh(editors) {
    for (const timer of pending.values()) clearTimeout(timer);
    pending.clear();
    for (const editor of editors) highlight(editor, styles);
  }

  context.subscriptions.push(
    ...Object.values(styles),
    window.onDidChangeVisibleTextEditors(refresh),
    workspace.onDidChangeTextDocument(({ document, contentChanges }) => {
      if (!contentChanges.length || !window.visibleTextEditors.some((e) => e.document === document))
        return;
      clearTimeout(pending.get(document));
      pending.set(
        document,
        setTimeout(() => {
          pending.delete(document);
          for (const editor of window.visibleTextEditors) {
            if (editor.document === document) highlight(editor, styles);
          }
        }, 150),
      );
    }),
    { dispose: () => refresh([]) },
  );
  refresh(window.visibleTextEditors);
};
