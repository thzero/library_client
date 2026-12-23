// import MarkdownIt from 'markdown-it'
// import hljs from 'highlight.js'
// import hljs from 'highlight.js/lib/highlight'
// import hljsJavascript from 'highlight.js/lib/languages/javascript'

// hljs.registerLanguage('javascript', hljsJavascript)

// import { Remarkable } from 'remarkable'
import DOMPurify from 'dompurify';
import { marked } from 'marked';

import Service from '@thzero/library_client/service/index.js';

// ['javascript'].forEach((langName) => {
// 	// Using require() here because import() support hasn't landed in Webpack yet
// 	const langModule = require(`highlight.js/lib/languages/${langName}`);
// 	hljs.registerLanguage(langName, langModule);
// });

const regExpNewLine = new RegExp(/\n*$/g);
const regExpPrefix = new RegExp(/^<p>/g);
const regExpSuffix = new RegExp(/<\/p>$/g);

const sanitizeOptions = {
	USE_PROFILES: { html: true },
	ADD_ATTR: [ 'target' ]
};

const htmlEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };

let purifier = null;

const getPurifier = () => {
	if (purifier)
		return purifier;

	if (typeof window === 'undefined')
		return null;

	const instance = DOMPurify(window);
	if (!instance.isSupported)
		return null;

	instance.addHook('afterSanitizeAttributes', (node) => {
		if (node.hasAttribute && node.hasAttribute('target'))
			node.setAttribute('rel', 'noopener noreferrer');
	});
	purifier = instance;
	return purifier;
};

class MarkupParserService extends Service {
	constructor() {
		super();

		// this._parser = new MarkdownIt({
		// 	html: false,
		// 	breaks: true,
		// 	linkify: true,
		// 	typographer: true,
		// 	highlight: function(str, lang) {
		// 		if (!(lang && hljs.getLanguage(lang)))
		// 			return '' // use external default escaping

		// 		try {
		// 			return hljs.highlight(lang, str).value
		// 		}
		// 		catch (__) {
		// 			// eslint-disable-next-line
		// 		}
		// 	}
		// })

		// this._parser = new Remarkable()
		// this._parser = new Remarkable({
		// 	html:         false,        // Enable HTML tags in source
		// 	xhtmlOut:     false,        // Use '/' to close single tags (<br />)
		// 	breaks:       false,        // Convert '\n' in paragraphs into <br>
		// 	langPrefix:   'language-',  // CSS language prefix for fenced blocks

		// 	// Enable some language-neutral replacement + quotes beautification
		// 	typographer:  false,

		// 	// Double + single quotes replacement pairs, when typographer enabled,
		// 	// and smartquotes on. Set doubles to '«»' for Russian, '„“' for German.
		// 	quotes: '“”‘’',

		// 	// Highlighter function. Should return escaped HTML,
		// 	// or '' if the source string is not changed
		// 	highlight: function (/*str, lang*/) { return ''; }
		// })

		const markedOptions = {
			breaks: false
		};

		// if (hljs) {
		// 	markedOptions.highlight = function (code) {
		// 		return hljs.highlightAuto(code).value;
		// 	}
		// }

		marked.setOptions(markedOptions);
	}

	render(correlationId, value) {
		// return this._parser.render(value)
		const html = marked.parse(value);
		const instance = getPurifier();
		if (!instance)
			return String(html).replace(/[&<>"']/g, c => htmlEscapes[c]);
		return instance.sanitize(html, sanitizeOptions);
	}

	trimResults(correlationId, value) {
		if (!value)
			return value;

		value = value.trim();
		
		const result0 = value.replace(regExpNewLine, '');
		if (!result0)
			return result0;
		
		const result1 = result0.replace(regExpPrefix, '');
		if (!result1)
			return result1;

		const result2 = result1.replace(regExpSuffix, '');
		return result2;
	}
}

export default MarkupParserService;
