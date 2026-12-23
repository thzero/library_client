import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LoggerService from '../service/logger.js';

describe('LoggerService', () => {
	let service;
	let sent;

	beforeEach(() => {
		sent = [];
		service = new LoggerService();
		service._serviceUtility = { logger: async (correlationId, content) => { sent.push(content); } };
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	const flush = () => new Promise(resolve => setTimeout(resolve, 0));

	it('trace and trace2 do not throw', () => {
		// they called the isDev getter as a function
		expect(() => service.trace('Clazz', 'method', 'message', null, 'cid')).not.toThrow();
		expect(() => service.trace2('message', null, 'cid')).not.toThrow();
	});

	it('info does not throw', () => {
		// it used a correlationId it did not take
		expect(() => service.info('Clazz', 'method', 'message', null, 'cid')).not.toThrow();
	});

	it.each([
		[ 'error', 'ERROR' ],
		[ 'fatal', 'FATAL' ],
		[ 'warn', 'WARN' ]
	])('%s sends one remote entry with its type, class and method', async (method, type) => {
		service[method]('Clazz', 'method', 'message', { d: 1 }, 'cid');
		await flush();

		// the server switches on type; with the arguments shifted it received the
		// method name there and dropped every entry
		expect(sent).toEqual([ {
			clazz: 'Clazz',
			method: 'method',
			type: type,
			message: 'message',
			data: { d: 1 },
			correlationId: 'cid'
		} ]);
	});

	it('warn2 sends one remote entry', async () => {
		service.warn2('message', null, 'cid');
		await flush();

		expect(sent).toHaveLength(1);
		expect(sent[0]).toMatchObject({ type: 'WARN', message: 'message', correlationId: 'cid' });
	});

	const axiosLikeError = () => {
		const ex = new Error('Request failed with status code 504');
		ex.name = 'AxiosError';
		ex.code = 'ERR_BAD_RESPONSE';
		ex.config = { headers: { Authorization: 'Bearer secret', 'x-api-key': 'key' } };
		ex.request = { headers: { Authorization: 'Bearer secret' } };
		ex.response = { status: 504, config: ex.config, headers: {} };
		ex.toJSON = () => ({ config: ex.config });
		return ex;
	};

	it.each([
		[ 'exception', (s, ex) => s.exception('Clazz', 'method', ex, 'cid') ],
		[ 'exception2', (s, ex) => s.exception2(ex, 'cid') ]
	])('%s sends and prints only a whitelisted error shape', async (name, call) => {
		const ex = axiosLikeError();
		call(service, ex);
		await flush();

		expect(sent).toHaveLength(1);
		expect(sent[0].type).toBe('EXCEPTION');
		expect(sent[0].ex).toEqual({
			name: 'AxiosError',
			message: 'Request failed with status code 504',
			stack: ex.stack,
			code: 'ERR_BAD_RESPONSE',
			status: 504
		});
		expect(JSON.stringify(sent[0])).not.toContain('secret');

		const printed = console.error.mock.calls.flat();
		expect(printed).not.toContain(ex);
		expect(JSON.stringify(printed)).not.toContain('secret');
	});

	it('exception handles a missing or non-object error', async () => {
		service.exception('Clazz', 'method', undefined, 'cid');
		service.exception('Clazz', 'method', 'boom', 'cid');
		await flush();

		expect(sent.map(l => l.ex)).toEqual([ null, { message: 'boom' } ]);
	});

	it('debug and info are not sent remotely', async () => {
		service.debug('Clazz', 'method', 'message', null, 'cid');
		service.info('Clazz', 'method', 'message', null, 'cid');
		await flush();

		expect(sent).toHaveLength(0);
	});

	it('caps remote entries per minute and reports what it dropped', async () => {
		let now = 1000000;
		vi.spyOn(Date, 'now').mockImplementation(() => now);

		for (let i = 0; i < 50; i++)
			service.error('Clazz', 'method', 'message ' + i, null, 'cid');
		await flush();

		expect(sent).toHaveLength(30);

		now += 60 * 1000;
		service.error('Clazz', 'method', 'later', null, 'cid');
		await flush();

		expect(sent).toHaveLength(32);
		expect(sent[30]).toMatchObject({ type: 'WARN', message: '20 remote log entries dropped, over 30 a minute.' });
		expect(sent[31]).toMatchObject({ type: 'ERROR', message: 'later' });
	});

	it('counts exceptions against the same cap', async () => {
		vi.spyOn(Date, 'now').mockReturnValue(1000000);

		for (let i = 0; i < 40; i++)
			service.exception('Clazz', 'method', new Error('boom'), 'cid');
		await flush();

		expect(sent).toHaveLength(30);
	});

	it.each([
		[ 'throws', () => { throw new Error('down'); } ],
		[ 'rejects', async () => { throw new Error('down'); } ]
	])('swallows a remote send that %s', async (name, logger) => {
		service._serviceUtility = { logger };

		expect(() => service.error('Clazz', 'method', 'message', null, 'cid')).not.toThrow();
		await flush();
	});
});
