import { describe, expect, it } from 'vitest';

import MarkupParserService from '../service/markupParser.js';

describe('MarkupParserService.render without a DOM', () => {
	it('escapes the output instead of returning unsanitized html', () => {
		const html = new MarkupParserService().render('cid', '<img src=x onerror=alert(1)>');
		expect(html).not.toContain('<img');
		expect(html).toContain('&lt;img');
	});
});
