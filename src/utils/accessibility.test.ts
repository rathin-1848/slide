import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPresentationAccessibility } from './accessibility';
import { createBlankPresentation } from '../templates/templates';

test('checkPresentationAccessibility flags missing image alt text and low contrast', () => {
  const project = createBlankPresentation('Accessibility Test');
  project.slides[0].elements.push({
    id: 'img-1',
    name: 'Hero Photo',
    type: 'image',
    src: 'data:image/png;base64,iVBORw0KGgo=',
    alt: '',
    x: 50,
    y: 50,
    width: 200,
    height: 150,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    borderColor: 'transparent',
    borderWidth: 0,
    cornerRadius: 0,
  });

  project.slides[0].elements.push({
    id: 'txt-low',
    name: 'Faint Caption',
    type: 'text',
    text: 'Hard to read text',
    x: 60,
    y: 400,
    width: 300,
    height: 40,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    fontFamily: 'DM Sans',
    fontSize: 14,
    fontWeight: 'normal',
    fontStyle: 'normal',
    underline: false,
    linethrough: false,
    color: '#CBD5E1', // Low contrast on #FFFFFF
    textAlign: 'left',
    lineHeight: 1.3,
    charSpacing: 0,
    listType: 'none',
    scriptMode: 'normal',
    padding: 8,
  });

  const issues = checkPresentationAccessibility(project);
  assert.ok(issues.some((i) => i.category === 'alt-text'));
  assert.ok(issues.some((i) => i.category === 'contrast'));
});
