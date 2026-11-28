import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// The Laravel renderer build already uses this installed compiler; no theme dependencies are installed.
const root = fileURLToPath(new URL('../../../../../', import.meta.url));
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript');
const modules = path.dirname(runtime.resolve('react/package.json')) + '/..';
const source = fileURLToPath(new URL('./src/', import.meta.url));
const options = {
  target: ts.ScriptTarget.ES2022, lib: ['lib.dom.d.ts', 'lib.dom.iterable.d.ts', 'lib.es2022.d.ts'],
  allowJs: true, skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true,
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, resolveJsonModule: true,
  jsx: ts.JsxEmit.ReactJSX, types: ['node', 'react'], typeRoots: [path.join(modules, '@types')],
  baseUrl: modules, paths: { react: ['@types/react'], 'react/*': ['@types/react/*'] },
};
const files = ts.sys.readDirectory(source, ['.ts', '.tsx']);
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(files, options));
const report = ts.formatDiagnosticsWithColorAndContext(diagnostics, { getCurrentDirectory: ts.sys.getCurrentDirectory, getCanonicalFileName: file => file, getNewLine: () => '\n' });
if (report) process.stderr.write(report);
console.log(`Minimalis Burgundy: ${files.length} TypeScript source files, ${diagnostics.length} errors.`);
process.exitCode = diagnostics.length ? 1 : 0;
