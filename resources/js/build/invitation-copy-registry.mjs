import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const copyId = text => 't' + createHash('sha256').update(text).digest('hex').slice(0, 16);
const labelSection = name => {
    if (/^(open|opening|start|cover|hero|guest|guestDefault|invitation|datePending)$/.test(name)) return 'cover';
    if (/^(greeting|couple|gallery|dresscode|gift|rsvp|video|closing|rundown|inviting)$/.test(name)) return name;
    if (/^(countdown|days|hours|minutes|seconds|elapsed|calendar|maps|location|akad|resepsi)$/.test(name)) return 'event';
    if (/^(photo|enlarge|close|previousPhoto|nextPhoto)|^gallery/.test(name)) return 'gallery';
    if (/^(chooseColor|colorSelected)/.test(name)) return 'dresscode';
    if (/^(gift|shipping|copyAccount|copyAddress|copied|copyFailed|demoGift)/.test(name)) return 'gift';
    if (/^(name|attendance|yes|no|guests|message|send|sending|saved|failed|invalid|demoForm|demoSaved|privateForm)$/.test(name)) return 'rsvp';
    if (/^music/.test(name)) return 'sound';
    if (/^share/.test(name)) return 'closing';
    if (/^(film|video)/.test(name)) return 'video';
    if (name === 'lovestory') return 'story';
    return null;
};
const sectionOf = file => {
    const name = path.basename(file).toLowerCase();
    for (const [pattern, section] of [[/cover|opening/, 'cover'], [/hero/, 'hero'], [/greeting|welcome/, 'greeting'], [/couple|bride|groom/, 'couple'], [/story/, 'story'], [/dress/, 'dresscode'], [/gallery|photo/, 'gallery'], [/video/, 'video'], [/gift|bank/, 'gift'], [/rsvp|wish/, 'rsvp'], [/closing|footer/, 'closing'], [/extras/, 'extras'], [/rundown|agenda/, 'rundown'], [/turut|inviting/, 'inviting'], [/event|akad|resepsi|location|reception|ceremony/, 'event']]) if (pattern.test(name)) return section;
    return 'copy';
};
const filesIn = directory => fs.existsSync(directory) ? fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => entry.isDirectory() ? filesIn(path.join(directory, entry.name)) : /\.(tsx|ts)$/.test(entry.name) ? [path.join(directory, entry.name)] : []) : [];
function withSharedImports(files, sharedRoot) {
    const collected = new Set(files);
    for (const file of collected) {
        const source = fs.readFileSync(file, 'utf8');
        for (const match of source.matchAll(/\bfrom\s*["'](\.[^"']+)["']/g)) {
            const target = path.resolve(path.dirname(file), match[1]);
            if (!target.startsWith(sharedRoot + path.sep)) continue;
            const resolved = [target, target + '.tsx', target + '.ts'].find(candidate => /\.(tsx|ts)$/.test(candidate) && fs.existsSync(candidate));
            if (resolved) collected.add(resolved);
        }
    }
    return [...collected];
}

/** Collect rendered JSX copy, not class names, URLs, code, or customer sample data. */
export function collectInvitationCopy(ts, source, filename) {
    const compiled = ts.transpileModule(source, {fileName: filename, compilerOptions: {jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext}}).outputText;
    const tree = ts.createSourceFile(filename + '.js', compiled, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    const texts = new Map();
    const dictionaryValue = node => {
        for (let parent = node.parent; parent; parent = parent.parent) {
            if (ts.isPropertyAssignment(parent) && /^(id|en)$/.test(parent.name.getText(tree).replace(/^['"]|['"]$/g, ''))) return true;
            if (ts.isVariableDeclaration(parent) && /translations|copy|strings|english|indonesian|^(ID|EN)$/.test(parent.name.getText(tree))) return true;
        }
        return false;
    };
    const add = (text, node) => {
        if (!/\p{L}/u.test(text) || text.trim().length < 2 || text.length > 1500) return;
        let locale = null;
        for (let parent = node?.parent; parent; parent = parent.parent) if (ts.isPropertyAssignment(parent)) {
            const key = parent.name.getText(tree).replace(/^['"]|['"]$/g, '');
            if (['id', 'en'].includes(key)) locale = key;
        }
        const name = (node?.parent?.name?.getText(tree) || '').replace(/^['"]|['"]$/g, '');
        const field = {original: text, section: labelSection(name) || sectionOf(filename), ...(locale ? {locale} : {})};
        if (texts.has(text) && texts.get(text).locale !== field.locale) delete field.locale;
        texts.set(text, field);
    };
    const values = node => {
        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) add(node.text, node);
        else if (ts.isConditionalExpression(node)) { values(node.whenTrue); values(node.whenFalse); }
        else if (ts.isArrayLiteralExpression(node)) node.elements.forEach(values);
        else if (ts.isBinaryExpression(node) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) values(node.right);
    };
    const visit = node => {
        if (/i18n|translations/i.test(filename) && ts.isPropertyAssignment(node) && ts.isStringLiteral(node.initializer) && dictionaryValue(node)) add(node.initializer.text, node.initializer);
        if ((ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) && node.initializer
            && /(?:title|text|label|copy|message|description|quote|heading|tagline|caption|verse|salutation|placeholder|fallback)/i.test(node.name.getText(tree))
            && !/class|style|color|font|variant|size|type|url|path/i.test(node.name.getText(tree))) values(node.initializer);
        if (ts.isCallExpression(node) && /(?:jsx|jsxs)(?:_\d+)?$/.test(node.expression.getText(tree))) {
            const props = node.arguments[1];
            if (props && ts.isObjectLiteralExpression(props)) for (const property of props.properties) {
                if (ts.isPropertyAssignment(property) && ['children', 'placeholder', 'title', 'aria-label', 'alt'].includes(property.name.getText(tree).replace(/^['"]|['"]$/g, ''))) values(property.initializer);
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(tree);
    return [...texts.values()];
}

export function writeInvitationCopyRegistry(ts, source, extraFiles = []) {
    const entries = {};
    const sharedRoot = path.resolve(source, '../../..', '_shared');
    for (const file of withSharedImports([...filesIn(path.join(source, 'src')), ...extraFiles], sharedRoot)) {
        for (const field of collectInvitationCopy(ts, fs.readFileSync(file, 'utf8'), file)) {
            const {original} = field;
            if (/preview|menyiapkan undangan|memuat undangan|Rimba/i.test(original)) continue;
            const id = copyId(original), previous = entries[id];
            if (!previous || previous.section === 'copy') entries[id] = field;
            if (previous && previous.locale !== field.locale) delete entries[id].locale;
        }
    }
    fs.writeFileSync(path.join(source, 'editor-copy.json'), JSON.stringify(entries, null, 2) + '\n');
    return entries;
}
