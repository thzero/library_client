import { describe, expect, it, vi } from 'vitest';

import CryptoService from '../service/crypto.js';
import Service from '../service/index.js';

describe('Service._validate', () => {
	it('passes the enforcer key through to validateEx', async () => {
		const service = new Service();
		service._serviceSecurity = { validate: vi.fn(), validateEx: vi.fn(async () => true) };

		expect(await service._validate('cid', 'key', 'sub', 'dom', 'obj', 'act')).toBe(true);
		expect(service._serviceSecurity.validateEx).toHaveBeenCalledWith('cid', 'key', 'sub', 'dom', 'obj', 'act');
		expect(service._serviceSecurity.validate).not.toHaveBeenCalled();
	});
});

describe('CryptoService.checksum', () => {
	const service = new CryptoService();

	it('hashes distinct objects to distinct values', async () => {
		const one = await service.checksum({ name: 'one', params: { a: 1 } });
		const two = await service.checksum({ name: 'two', params: { b: 2 } });
		expect(one).not.toBe(two);
		expect(one).toBe(await service.checksum({ name: 'one', params: { a: 1 } }));
	});

	it('hashes a string as itself', async () => {
		expect(await service.checksum('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
	});
});
