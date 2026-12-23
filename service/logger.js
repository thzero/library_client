import LibraryClientConstants from '@thzero/library_client/constants.js';

import LibraryCommonUtility from '@thzero/library_common/utility/index.js';

import Service from '@thzero/library_client/service/index.js';

class LoggerService extends Service {
	constructor() {
		super();

		this._serviceUtility = null;

		this._remoteLimit = 30;
		this._remoteWindow = 60 * 1000;
		this._remoteWindowStart = 0;
		this._remoteCount = 0;
		this._remoteDropped = 0;
	}

	async init(injector) {
		await super.init(injector);

		this._serviceUtility = this._injector.getService(LibraryClientConstants.InjectorKeys.SERVICE_UTILITY);
	}

	debug(clazz, method, message, data, correlationId) {
		if (!LibraryCommonUtility.isDev)
			return;

		console.log('DEBUG', this._format(clazz, method, message, correlationId), data);
		// this._remoteLogger('DEBUG', clazz, method, message, data, correlationId);
	}

	debug2(message, data, correlationId) {
		if (!LibraryCommonUtility.isDev)
			return;

		console.log('DEBUG', this._format(null, null, message, correlationId), data);
		// this._remoteLogger('DEBUG', null, null, message, data, correlationId);
	}

	error(clazz, method, message, data, correlationId) {
		console.error('ERROR', this._format(clazz, method, message, correlationId), data);
		this._remoteLogger('ERROR', clazz, method, message, data, correlationId);
	}

	error2(message, data, correlationId) {
		console.error('ERROR', this._format(null, null, message, correlationId), data);
		this._remoteLogger('ERROR', null, null, message, data, correlationId);
	}

	exception(clazz, method, ex, correlationId) {
		ex = this._exceptionShape(ex);
		console.error('ERROR', this._format(clazz, method, null, correlationId), ex);
		this._remoteLoggerException(clazz, method, ex, correlationId);
	}

	exception2(ex, correlationId) {
		ex = this._exceptionShape(ex);
		console.error('ERROR', this._format(null, null, null, correlationId), ex);
		this._remoteLoggerException(null, null, ex, correlationId);
	}

	fatal(clazz, method, message, data, correlationId) {
		console.error('FATAL', this._format(clazz, method, message, correlationId), data);
		this._remoteLogger('FATAL', clazz, method, message, data, correlationId);
	}

	fatal2(message, data, correlationId) {
		console.error('FATAL', this._format(null, null, message, correlationId), data);
		this._remoteLogger('FATAL', null, null, message, data, correlationId);
	}

	info(clazz, method, message, data, correlationId) {
		console.log('INFO', this._format(clazz, method, message, correlationId), data);
		// this._remoteLogger('INFO', clazz, method, message, data, correlationId);
	}

	info2(message, data, correlationId) {
		console.log('INFO', this._format(null, null, message, correlationId), data);
		// this._remoteLogger('INFO', null, null, message, data, correlationId);
	}

	raw(message, data, correlationId) {
		console.log(message, data);
		// this._remoteLogger('INFO', null, null, message, data, correlationId);
	}

	trace(clazz, method, message, data, correlationId) {
		if (!LibraryCommonUtility.isDev)
			return;

		console.log('TRACE', this._format(clazz, method, message, correlationId), data);
		// this._remoteLogger('TRACE', clazz, method, message, data, correlationId);
	}

	trace2(message, data, correlationId) {
		if (!LibraryCommonUtility.isDev)
			return;

		console.log('TRACE', this._format(null, null, message, correlationId), data);
		// this._remoteLogger('TRACE', null, null, message, data, correlationId);
	}

	warn(clazz, method, message, data, correlationId) {
		console.log('WARN', this._format(clazz, method, message, correlationId), data);
		this._remoteLogger('WARN', clazz, method, message, data, correlationId);
	}

	warn2(message, data, correlationId) {
		console.log('WARN', this._format(null, null, message, correlationId), data);
		this._remoteLogger('WARN', null, null, message, data, correlationId);
	}

	_exceptionShape(ex) {
		if ((ex === undefined) || (ex === null))
			return null;
		if (typeof ex !== 'object')
			return { message: String(ex) };

		return {
			name: ex.name,
			message: ex.message,
			stack: ex.stack,
			code: ex.code,
			status: ex.response?.status
		};
	}

	_format(clazz, method, message, correlationId) {
		let output = '';
		if (!String.isNullOrEmpty(correlationId))
			output += `(${correlationId}) `;
		if (!String.isNullOrEmpty(clazz))
			output += clazz;
		if (!String.isNullOrEmpty(output))
			output += '.';
		if (!String.isNullOrEmpty(method))
			output += method;
		if (!String.isNullOrEmpty(output))
			output += ': ';
		if (!String.isNullOrEmpty(message))
			output += message;
		return output;
	}

	// type first, as every caller passes it. It was declared (clazz, method, type,
	// ...), so each entry reached the server with the caller's method name as its
	// type; the server switches on type, matched nothing, and dropped the entry.
	_remoteAllowed() {
		const now = Date.now();
		if ((now - this._remoteWindowStart) >= this._remoteWindow) {
			const dropped = this._remoteDropped;
			this._remoteWindowStart = now;
			this._remoteCount = 0;
			this._remoteDropped = 0;
			if (dropped > 0) {
				this._remoteCount++;
				this._remoteSend(null, {
					clazz: 'LoggerService',
					method: '_remoteAllowed',
					type: 'WARN',
					message: `${dropped} remote log entries dropped, over ${this._remoteLimit} a minute.`,
					data: null,
					correlationId: null
				});
			}
		}

		if (this._remoteCount >= this._remoteLimit) {
			this._remoteDropped++;
			return false;
		}

		this._remoteCount++;
		return true;
	}

	_remoteLogger(type, clazz, method, message, data, correlationId) {
		if (!this._remoteAllowed())
			return;

		this._remoteSend(correlationId, {
			clazz: clazz,
			method: method,
			type: type,
			message: message,
			data: data,
			correlationId: correlationId
		});
	}

	_remoteLoggerException(clazz, method, ex, correlationId) {
		if (!this._remoteAllowed())
			return;

		this._remoteSend(correlationId, {
			clazz: clazz,
			method: method,
			type: 'EXCEPTION',
			ex: ex,
			correlationId: correlationId
		});
	}

	_remoteSend(correlationId, content) {
		if (!this._serviceUtility)
			return;

		const serviceUtility = this._serviceUtility;
		Promise.resolve()
			.then(() => serviceUtility.logger(correlationId, content))
			.catch(() => {});
	}
}

export default LoggerService;
