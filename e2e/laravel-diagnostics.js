export function laravelDiagnostics(log, projectDirectory) {
  const framePrefix = ` ${projectDirectory}/`;
  const diagnostics = [];

  for (const line of log.split('\n')) {
    const error = line.match(/\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\] testing\.(ERROR|CRITICAL|ALERT|EMERGENCY): /);
    if (error) {
      const exception = line.match(/[\{,]"exception":"\[object\] \(([A-Za-z_\\][A-Za-z0-9_\\]*)(?:\(code:|\))/);
      diagnostics.push(`[${error[1]}] ${error[2]} ${exception?.[1].replaceAll('\\\\', '\\') ?? 'Laravel'}`);
    }

    if (diagnostics.length && /^#\d+ /.test(line) && line.includes(framePrefix)) {
      const frame = line.slice(line.indexOf(framePrefix) + framePrefix.length)
        .match(/^((?:app|bootstrap|config|routes|vendor)\/[\w/.-]+\.php)\((\d+)\):/);
      if (frame) {
        diagnostics.push(`  ${frame[1]}:${frame[2]}`);
      }
    }
  }

  return diagnostics.slice(-80).join('\n');
}
