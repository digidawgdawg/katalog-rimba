import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {buildCatalogThumbnail} from '../resources/js/build/build-catalog-thumbnail.mjs';

const require = createRequire(path.resolve('resources/js/build/package.json'));
const sharp = require('sharp');
const temporary = () => fs.mkdtempSync(path.resolve('storage/framework/testing/thumbnail-'));
const clean = directory => {for (const file of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, file)); fs.rmdirSync(directory);};

test('portrait thumbnail fills its 4:5 frame without stretching artwork or overwriting the source', async () => {
    const output = temporary();
    try {
        const square = await sharp({create:{width:270,height:270,channels:3,background:'#FF0000'}}).png().toBuffer();
        await sharp({create:{width:390,height:844,channels:3,background:'#0000FF'}}).composite([{input:square,top:287,left:60}]).jpeg().toFile(path.join(output,'catalog-preview.jpg'));
        const hash = () => createHash('sha256').update(fs.readFileSync(path.join(output,'catalog-preview.jpg'))).digest('hex');
        const original = hash();
        await buildCatalogThumbnail({output,config:{theme:{colors:{bg:'#FAF9F6',text:'#26332A'}}}},require);
        const filename = path.join(output,'catalog-thumbnail.jpg');
        const metadata = await sharp(filename).metadata();
        assert.equal(metadata.width,1080);
        assert.equal(metadata.height,1350);
        assert.equal(metadata.format,'jpeg');
        const pixel = async (x,y) => [...await sharp(filename).extract({left:x,top:y,width:1,height:1}).removeAlpha().raw().toBuffer()];
        for(const [x,y] of [[540,30],[30,675]]) {
            const blue = await pixel(x,y);
            assert.ok(blue[2]>240&&blue[0]<15&&blue[1]<15,'Source artwork reaches both edges without letterboxing');
        }
        for(const [x,y] of [[540,350],[200,675]]) {
            const red = await pixel(x,y);
            assert.ok(red[0]>240&&red[1]<15&&red[2]<15,'A square in the source retains equal horizontal and vertical proportions');
        }
        assert.equal(hash(),original);
        assert.equal(await buildCatalogThumbnail({output,config:{}},require),true);
        assert.equal(fs.readdirSync(output).some(file=>file.endsWith('.tmp')),false);
    } finally {clean(output);}
});

test('a template with no portrait source leaves the existing fallback untouched', async () => {
    const output = temporary();
    try {
        assert.equal(await buildCatalogThumbnail({output,config:{}},require),false);
        assert.deepEqual(fs.readdirSync(output),[]);
    } finally {clean(output);}
});
