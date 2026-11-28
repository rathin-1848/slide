import test from 'node:test';
import assert from 'node:assert/strict';
import { packPslideBlob, unpackPslideFile } from './pslidePackage';
import { TEMPLATES, createPresentationFromTemplate } from '../templates/templates';

test('packPslideBlob and unpackPslideFile round-trip a presentation with embedded image assets', async () => {
  const project = createPresentationFromTemplate(TEMPLATES[0], 'Roundtrip Deck');
  // Add an image element with a tiny valid PNG data URL
  const samplePng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  project.slides[0].elements.push({
    id: 'img-roundtrip',
    name: 'Test Pixel',
    type: 'image',
    src: samplePng,
    alt: 'Pixel',
    x: 20,
    y: 20,
    width: 50,
    height: 50,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    borderColor: 'transparent',
    borderWidth: 0,
    cornerRadius: 0,
  });

  const blob = await packPslideBlob(project);
  const buffer = await blob.arrayBuffer();
  const unpacked = await unpackPslideFile(buffer);

  assert.equal(unpacked.title, 'Roundtrip Deck');
  assert.equal(unpacked.slides.length, project.slides.length);
  const restoredImg = unpacked.slides[0].elements.find((e) => e.id === 'img-roundtrip');
  assert.ok(restoredImg && restoredImg.type === 'image');
  assert.equal(restoredImg.src, samplePng);
});
