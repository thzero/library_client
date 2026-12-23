// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import MarkupParserService from '../service/markupParser.js';

describe('MarkupParserService.render', () => {
	const service = new MarkupParserService();

	it('still renders markdown', () => {
		const html = service.render('cid', '# Title\n\nSome **bold** text and a [link](https://example.com).');
		expect(html).toContain('<h1>Title</h1>');
		expect(html).toContain('<strong>bold</strong>');
		expect(html).toContain('<a href="https://example.com">link</a>');
	});

	it('removes event handler attributes from raw html', () => {
		const html = service.render('cid', '<img src=x onerror=alert(1)>');
		expect(html).toContain('<img');
		expect(html).not.toMatch(/onerror/i);
	});

	it('removes script, iframe and svg onload', () => {
		const html = service.render('cid', '<script>alert(1)</script><iframe src="https://example.com"></iframe><svg onload=alert(1)></svg>');
		expect(html).not.toMatch(/<script|<iframe|onload/i);
	});

	it('drops javascript: urls from links', () => {
		const html = service.render('cid', '[x](javascript:alert(1))');
		expect(html).not.toMatch(/javascript:/i);
	});

	it('adds rel="noopener noreferrer" to links with a target', () => {
		const html = service.render('cid', '<a href="https://example.com" target="_blank">x</a>');
		expect(html).toContain('target="_blank"');
		expect(html).toContain('rel="noopener noreferrer"');
	});
});
