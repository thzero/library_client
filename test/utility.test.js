import { describe, expect, it } from 'vitest';

import UtilityService from '../service/utility.js';

describe('UtilityService.logger', () => {
	it('marks its request so a failure is not logged remotely again', async () => {
		const calls = [];
		const service = new UtilityService();
		service._serviceCommunicationRest = { post: async (...args) => { calls.push(args); return { success: false }; } };

		await service.logger('cid', { type: 'ERROR' });

		expect(calls).toHaveLength(1);
		expect(calls[0][2]).toBe('utility/logger');
		expect(calls[0][4]).toEqual({ noRemoteLog: true });
	});

	it('never throws to the caller', async () => {
		const service = new UtilityService();
		service._serviceCommunicationRest = { post: async () => { throw new Error('down'); } };

		await expect(service.logger('cid', {})).resolves.toBeUndefined();
	});
});
