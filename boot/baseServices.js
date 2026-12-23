import LibraryCommonUtility from '@thzero/library_common/utility/index.js';

import injector from '@thzero/library_common/utility/injector.js';

import BaseBoot from '@thzero/library_client/boot/base.js';

class ServicesBaseBoot extends BaseBoot {
	constructor() {
		super();

		this._services = new Map();
	}

	_injectService(key, service) {
		if (LibraryCommonUtility.isDev)
			console.log(`services.inject - ${key}`);
		this._services.set(key, service);
		injector.addSingleton(key, service);
	}
}

export default ServicesBaseBoot;
