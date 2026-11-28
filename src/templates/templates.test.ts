import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, createBlankPresentation, createPresentationFromTemplate } from './templates';

test('TEMPLATES ships at least 20 distinct templates with valid slides', () => {
  assert.ok(TEMPLATES.length >= 20, `Expected >=20 templates, got ${TEMPLATES.length}`);
  const ids = new Set(TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, TEMPLATES.length);

  for (const tpl of TEMPLATES) {
    assert.ok(tpl.slides.length >= 3, `Template ${tpl.id} should have >=3 slides`);
    const pres = createPresentationFromTemplate(tpl);
    assert.equal(pres.slides.length, tpl.slides.length);
    assert.ok(pres.slides[0].elements.length > 0);
  }
});

test('createBlankPresentation creates valid 16:9 and 4:3 dimensions', () => {
  const p169 = createBlankPresentation('Wide', '16:9');
  assert.equal(p169.dimensions.width, 960);
  assert.equal(p169.dimensions.height, 540);

  const p43 = createBlankPresentation('Standard', '4:3');
  assert.equal(p43.dimensions.width, 960);
  assert.equal(p43.dimensions.height, 720);
});
