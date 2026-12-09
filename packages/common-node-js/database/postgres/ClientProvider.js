import * as assert from '@barchart/common-js/lang/assert.js';

import Disposable from '@barchart/common-js/lang/Disposable.js';

/**
 * @typedef {import('./Client.js').default} Client
 */

/**
 * An abstract contract for generating Postgres {@link Client} instances.
 *
 * @public
 * @abstract
 */
export default class ClientProvider extends Disposable {
	#configuration;

	/**
	 * @param {string} host - The host.
	 * @param {string} database - The database.
	 * @param {string} username - The username.
	 * @param {string} password - The password.
	 * @param {number=} port - The port.
	 * @param {string=} applicationName - The application name.
	 * @param {*=} ssl - The ssl.
	 */
	constructor(host, database, username, password, port, applicationName, ssl) {
		super();

		assert.argumentIsRequired(host, 'host', String);
		assert.argumentIsRequired(database, 'database', String);
		assert.argumentIsRequired(username, 'username', String);
		assert.argumentIsRequired(password, 'password', String);
		assert.argumentIsOptional(port, 'port', Number);
		assert.argumentIsOptional(applicationName, 'applicationName', String);
		assert.argumentIsOptional(ssl, 'ssl');

		this.#configuration = {
			host: host,
			port: port || 5432,
			database: database,
			user: username,
			password: password,
			application_name: applicationName || 'pg-javascript-client'
		};

		if (ssl) {
			this.#configuration.ssl = ssl;
		}
	}

	/**
	 * Creates a new Postgres {@link Client} instance.
	 *
	 * @public
	 * @async
	 * @returns {Promise<Client>}
	 */
	async getClient() {
		if (this.disposed) {
			throw `Unable to get Postgres client, the ${this.toString()} has been disposed`;
		}

		return this._getClient();
	}

	/**
	 * @protected
	 * @returns {Client|Promise<Client>}
	 */
	_getClient() {
		return null;
	}

	/**
	 * Disposes the provider and waits on any cleanup work to complete.
	 *
	 * @public
	 * @async
	 * @returns {Promise<void>}
	 */
	async disposeAsync() {
		this.dispose();

		return this._onDisposeAsync();
	}

	/**
	 * @protected
	 * @async
	 * @returns {Promise<void>}
	 */
	async _onDisposeAsync() {

	}

	/**
	 * Returns the database configuration (e.g. host, port, etc.).
	 *
	 * @public
	 * @returns {object}
	 */
	getConfiguration() {
		return Object.assign({ }, this.#configuration);
	}

	/**
	 * Returns a string representation.
	 *
	 * @public
	 * @returns {string}
	 */
	toString() {
		return '[ClientProvider]';
	}
}
