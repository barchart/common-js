import * as promise from '@barchart/common-js/lang/promise.js';

import Client from './Client.js';
import ClientProvider from './ClientProvider.js';

import log4js from 'log4js';
import pg from 'pg';

const logger = log4js.getLogger('common-node/database/postgres/PooledClientProvider');

/**
 * A Postgres {@link ClientProvider} which uses a a connection pool.
 *
 * @public
 * @extends {ClientProvider}
 */
export default class PooledClientProvider extends ClientProvider {
	#pool;
	#preparedStatementMap;
	#disposePromise;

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
		super(host, database, username, password, port, applicationName, ssl);

		this.#pool = new pg.Pool(this.getConfiguration());
		this.#preparedStatementMap = {};
		this.#disposePromise = null;

		this.#pool.on('error', (e, client) => {
			logger.error('Postgres connection pool experienced an error', e);
		});
	}

	/**
	 * Returns the client.
	 *
	 * @protected
	 * @returns {*}
	 */
	_getClient() {
		return promise.build((resolveCallback, rejectCallback) => {
			const configuration = this.getConfiguration();

			logger.debug('Creating new [PooledClient] for [', configuration.host, '] [', configuration.database, ']');

			this.#pool.connect((e, pgClient, releaseCallback) => {
				if (e) {
					logger.error('Failed to connect [PooledClient] to [', configuration.host, '] [', configuration.database, ']', e);

					rejectCallback(e);
				} else {
					const client = new PooledClient(pgClient, this.#preparedStatementMap, releaseCallback);

					logger.info('Created new [PooledClient] [', client.id, '] for [', configuration.host, '] [', configuration.database, ']');

					resolveCallback(client);
				}
			});
		});
	}

	/**
	 * Waits for the connection pool to end. The pool does not end until every
	 * {@link Client} it has provided is disposed (i.e. returned to the pool); so
	 * any client which is never disposed will prevent the promise from resolving.
	 * Idle connections may still be closing when the promise resolves.
	 *
	 * @protected
	 * @override
	 * @async
	 * @returns {Promise<void>}
	 */
	async _onDisposeAsync() {
		return this.#disposePromise;
	}

	/**
	 * Runs disposal logic.
	 *
	 * @protected
	 * @returns {*}
	 */
	_onDispose() {
		this.#disposePromise = this.#pool.end();
		this.#pool = null;
	}

	/**
	 * Returns a string representation.
	 *
	 * @public
	 * @returns {string}
	 */
	toString() {
		return '[PooledClientProvider]';
	}
}

/**
 * Provides pooled client behavior.
 */
class PooledClient extends Client {
	#releaseCallback;

	/**
	 * @param {*} pgClient - The pg client.
	 * @param {Object} preparedStatementMap - The prepared statement map.
	 * @param {Function} releaseCallback - The release callback.
	 */
	constructor(pgClient, preparedStatementMap, releaseCallback) {
		super(pgClient, preparedStatementMap);

		const observer = (e) => {
			logger.error('Postgres client [', this.id, '] experienced an error', e);
		};

		pgClient.on('error', observer);

		this.#releaseCallback = () => {
			pgClient.removeListener('error', observer);

			releaseCallback();
		};
	}

	/**
	 * @protected
	 * @override
	 */
	_onDispose() {
		this.#releaseCallback();
		this.#releaseCallback = null;

		super._onDispose();

		logger.info('Disposed [PooledClient] [', this.id, ']');
	}

	/**
	 * Returns a string representation.
	 *
	 * @public
	 * @returns {string}
	 */
	toString() {
		return '[PooledClient]';
	}
}
