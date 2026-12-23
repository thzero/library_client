import LibraryClientConstants from '@thzero/library_client/constants.js';

import LibraryCommonUtility from '@thzero/library_common/utility/index.js';

import injector from '@thzero/library_common/utility/injector.js';

import adminNewsService from '@thzero/library_client/service/admin/news.js';
import adminUsersService from '@thzero/library_client/service/admin/users.js';

import ServicesBaseBoot from '@thzero/library_client/boot/baseServices.js';

class AdminServicesBaseBoot extends ServicesBaseBoot {
	constructor() {
		super();
	}

	async execute(framework) {
		await this._initialize();

		for (const [key, value] of this._services) {
			if (LibraryCommonUtility.isDev) {
				console.log(`services.init - ${key}`);
				console.dir(value);
			}
			await value.init(injector);
		}
	}

	async _initialize() {
		this._injectService(LibraryClientConstants.InjectorKeys.SERVICE_ADMIN_NEWS, this._initializeAdminNews());
		this._injectService(LibraryClientConstants.InjectorKeys.SERVICE_ADMIN_USERS, this._initializeAdminUsers());
	}

	_initializeAdminNews() {
		return new adminNewsService();
	}

	_initializeAdminUsers() {
		return new adminUsersService();
	}

	_injectService(key, service) {
		if (LibraryCommonUtility.isDev)
			console.log(`services.inject - ${key}`);
		this._services.set(key, service);
		injector.addSingleton(key, service);
	}
}

export default AdminServicesBaseBoot;
