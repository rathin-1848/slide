import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { importPptxFile } from './pptxImporter';

test('importPptxFile parses OpenXML slide text, shapes, and flags unsupported graphicFrame', async () => {
  const zip = new JSZip();
  zip.file(
    'ppt/presentation.xml',
    `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldSz cx="9144000" cy="5143500"/></p:presentation>`
  );
  zip.file(
    'ppt/slides/slide1.xml',
    `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <p:cSld>
        <p:bg><p:bgPr><a:solidFill><a:srgbClr val="F8FAFC"/></a:solidFill></p:bgPr></p:bg>
        <p:spTree>
          <p:sp>
            <p:spPr>
              <a:xfrm><a:off x="914400" y="914400"/><a:ext cx="4572000" cy="914400"/></a:xfrm>
            </p:spPr>
            <p:txBody>
              <a:p><a:r><a:rPr sz="3200" b="1"><a:srgbClr val="7C3AED"/></a:rPr><a:t>Hello Paradox</a:t></a:r></a:p>
            </p:txBody>
          </p:sp>
          <p:graphicFrame/>
        </p:spTree>
      </p:cSld>
    </p:sld>`
  );

  const bytes = await zip.generateAsync({ type: 'uint8array' });
  const report = await importPptxFile(bytes, 'Sample.pptx');

  assert.equal(report.importedSlides, 1);
  assert.equal(report.importedTextBoxes, 1);
  assert.equal(report.project.title, 'Sample');
  const txt = report.project.slides[0].elements[0];
  assert.equal(txt.type, 'text');
  if (txt.type === 'text') {
    assert.equal(txt.text, 'Hello Paradox');
    assert.equal(txt.fontWeight, 'bold');
    assert.equal(txt.color, '#7C3AED');
  }
  assert.ok(report.unsupportedWarnings.length > 0);
});
