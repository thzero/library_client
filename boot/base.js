import NotImplementedError from '@thzero/library_common/errors/notImplemented.js';

class BaseBoot {
	async execute(framework, router, store) {
		throw new NotImplementedError();
	}
}

export default BaseBoot;
